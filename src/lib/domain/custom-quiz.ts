import { type AnswerControlId } from './answer-controls';
import {
	DIFFICULTIES,
	PERCEPTIONS,
	PRODUCTIONS,
	QUESTION_FORMATS,
	getTopic,
	isDictationTiming,
	isQuestionDifficulty,
	isPerception,
	isProduction,
	isQuestionFormat,
	validateRepresentationList,
	type ContentCatalog,
	type Perception,
	type Production,
	type Question,
	type QuestionDifficulty,
	type QuestionFormat,
	type Topic
} from './catalog';
import { contentCatalog } from './content';
import { clone } from './shared';
import { filterQuestionsByTypes, listQuestionTypes } from './questions';
import {
	isRepresentation,
	normalizeRepresentation,
	normalizeRepresentationList
} from './representations';
import { validateGenerator, type GeneratorSpec } from './object-generators';
import { getSelectorAnswerControls } from './object-properties';
import {
	generateQuestions,
	validateQuestionTemplate,
	type QuestionTemplate
} from './question-generation';
import {
	buildQuizSession,
	countAvailableQuestions,
	drawQuizQuestions,
	getActivityQuizSettings,
	getQuizSessionScore,
	orderQuestionsBySrs,
	toQuizResultInput,
	type QuizDifficultyOption,
	type QuizSession
} from './quiz';
import { applyQuestionResults } from './quiz';
import type { UserData } from './types';
import type { CanonicalRepresentation, ValidationIssue } from './types';

export type CustomQuizClassification = {
	perception?: Perception[];
	production?: Production[];
	format?: QuestionFormat[];
};

export type CustomQuizConfig = {
	/** Optional explicit title; empty or missing means an auto-generated title. */
	title?: string;
	generators: GeneratorSpec[];
	classification?: CustomQuizClassification;
	representations: CanonicalRepresentation[];
	length: number;
	difficulty: QuizDifficultyOption;
	/** Set when a Topic Quiz start screen switches to a Custom quiz with edited settings. */
	sourceTopicId?: string;
	/** Question type keys kept from a Topic pool; omitted means every type. */
	questionTypes?: string[];
	/** Prompt representation for dictation Generators: audio, staff or piano roll. */
	promptRepresentation?: CanonicalRepresentation;
	/** Whether a visual dictation prompt is accompanied by audio. */
	promptAudio?: boolean;
	/** Dictation timing: live or memory. */
	timing?: 'live' | 'memory';
};

export type CustomQuizStats = {
	attempts: number;
	bestScore?: number;
	lastSessionAt?: string;
};

export type StarredCustomQuiz = {
	id: string;
	config: CustomQuizConfig;
	stats: CustomQuizStats;
};

export type CustomQuizValidationIssue = ValidationIssue & {
	requested?: number;
	available?: number;
};

export class CustomQuizValidationError extends Error {
	readonly issues: CustomQuizValidationIssue[];

	constructor(message: string, issues: CustomQuizValidationIssue[]) {
		super(message);
		this.name = 'CustomQuizValidationError';
		this.issues = issues;
	}

	get code(): string {
		return this.issues[0]?.code ?? 'custom-quiz-error';
	}
}

const MAX_POOL_ROUNDS = 200;
const MIN_POOL_TARGET = 30;

function issue(
	code: string,
	message: string,
	path?: string,
	extra: Partial<CustomQuizValidationIssue> = {}
): CustomQuizValidationIssue {
	return { code, message, ...(path ? { path } : {}), ...extra };
}

function stableValue(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(stableValue);
	if (value && typeof value === 'object') {
		const record = value as Record<string, unknown>;
		const sorted: Record<string, unknown> = {};
		for (const key of Object.keys(record).sort()) {
			const entry = record[key];
			if (entry !== undefined) sorted[key] = stableValue(entry);
		}
		return sorted;
	}
	return value;
}

function stableStringify(value: unknown): string {
	return JSON.stringify(stableValue(value));
}

function hashString(value: string): string {
	let hash = 2166136261;
	for (let index = 0; index < value.length; index += 1) {
		hash ^= value.charCodeAt(index);
		hash = Math.imul(hash, 16777619);
	}
	return (hash >>> 0).toString(36);
}

function uniqueSorted<T extends string>(values: readonly T[] | undefined): T[] | undefined {
	if (!values) return undefined;
	const unique = [...new Set(values)].sort();
	return unique.length > 0 ? unique : undefined;
}

/** Canonical copy of a Custom quiz configuration used for equality and storage. */
export function normalizeCustomQuizConfig(config: CustomQuizConfig): CustomQuizConfig {
	const title = typeof config.title === 'string' ? config.title.trim() : '';
	const sourceTopicId = typeof config.sourceTopicId === 'string' ? config.sourceTopicId.trim() : '';
	const questionTypes = Array.isArray(config.questionTypes)
		? (uniqueSorted(
				config.questionTypes.filter(
					(entry): entry is string => typeof entry === 'string' && entry.length > 0
				)
			) ?? [])
		: [];
	const classification: CustomQuizClassification = {};
	if (config.classification) {
		const perception = uniqueSorted(config.classification.perception);
		const production = uniqueSorted(config.classification.production);
		const format = uniqueSorted(config.classification.format);
		if (perception) classification.perception = perception;
		if (production) classification.production = production;
		if (format) classification.format = format;
	}
	const promptRepresentation =
		typeof config.promptRepresentation === 'string' && isRepresentation(config.promptRepresentation)
			? normalizeRepresentation(config.promptRepresentation)
			: undefined;
	const normalized: CustomQuizConfig = {
		...(title.length > 0 ? { title } : {}),
		generators: Array.isArray(config.generators)
			? config.generators.map((generator) => clone(generator))
			: [],
		...(Object.keys(classification).length > 0 ? { classification } : {}),
		representations: Array.isArray(config.representations)
			? (uniqueSorted(config.representations) ?? [])
			: [],
		length: config.length,
		difficulty: config.difficulty,
		...(sourceTopicId.length > 0 ? { sourceTopicId } : {}),
		...(questionTypes.length > 0 ? { questionTypes } : {}),
		...(promptRepresentation ? { promptRepresentation } : {}),
		...(typeof config.promptAudio === 'boolean' ? { promptAudio: config.promptAudio } : {}),
		...(isDictationTiming(config.timing) ? { timing: config.timing } : {})
	};
	return normalized;
}

export function customQuizIdFor(config: CustomQuizConfig): string {
	return `custom-quiz-${hashString(stableStringify(normalizeCustomQuizConfig(config)))}`;
}

export function customQuizConfigEquals(left: CustomQuizConfig, right: CustomQuizConfig): boolean {
	return (
		stableStringify(normalizeCustomQuizConfig(left)) ===
		stableStringify(normalizeCustomQuizConfig(right))
	);
}

function answerControlsFor(generator: GeneratorSpec, format: QuestionFormat): AnswerControlId[] {
	if (format === 'discriminate') return ['choice-selector'];
	switch (generator.kind) {
		case 'note':
		case 'interval':
		case 'chord':
			return getSelectorAnswerControls(generator.kind);
		case 'duration':
			return ['choice-selector'];
		case 'frequency':
			return ['number-input'];
		case 'note-dictation':
			return ['note-dictation'];
		case 'written-rhythm-dictation':
			return ['written-rhythm-dictation'];
		case 'tapped-rhythm-dictation':
			return ['tapped-rhythm-dictation'];
		case 'long-rhythm-dictation':
			return ['long-rhythm-dictation'];
	}
}

function templateIdFor(
	config: CustomQuizConfig,
	generatorIndex: number,
	generator: GeneratorSpec,
	perception: Perception,
	production: Production,
	format: QuestionFormat,
	difficulty: QuestionDifficulty
): string {
	const title = config.title?.trim() ? `-${config.title.trim().replace(/\s+/g, '_')}` : '';
	return `custom-${title}-${generatorIndex}-${generator.kind}-${format}-${perception}-${production}-${difficulty}`;
}

function validateClassification(
	classification: CustomQuizClassification | undefined,
	issues: CustomQuizValidationIssue[]
): void {
	if (!classification) return;
	if (classification.perception !== undefined) {
		for (const perception of classification.perception) {
			if (!isPerception(perception)) {
				issues.push(
					issue(
						'invalid-custom-classification',
						`Unknown perception ${String(perception)}`,
						'classification.perception'
					)
				);
			}
		}
	}
	if (classification.production !== undefined) {
		for (const production of classification.production) {
			if (!isProduction(production)) {
				issues.push(
					issue(
						'invalid-custom-classification',
						`Unknown production ${String(production)}`,
						'classification.production'
					)
				);
			}
		}
	}
	if (classification.format !== undefined) {
		for (const format of classification.format) {
			if (!isQuestionFormat(format)) {
				issues.push(
					issue(
						'invalid-custom-classification',
						`Unknown question format ${String(format)}`,
						'classification.format'
					)
				);
			}
		}
	}
}

function customDictationAxes(
	config: CustomQuizConfig,
	kind: GeneratorSpec['kind']
):
	| {
			representations: readonly CanonicalRepresentation[];
			axes: Pick<
				QuestionTemplate,
				'promptRepresentation' | 'promptAudio' | 'answerMode' | 'timing'
			>;
	  }
	| undefined {
	const promptRepresentation = config.promptRepresentation ?? 'audio';
	if (kind === 'note-dictation' || kind === 'written-rhythm-dictation') {
		return {
			representations: ['piano-roll'],
			axes: {
				promptRepresentation,
				...(config.promptAudio !== undefined ? { promptAudio: config.promptAudio } : {}),
				answerMode: 'written',
				timing: config.timing ?? 'live'
			}
		};
	}
	if (kind === 'tapped-rhythm-dictation' || kind === 'long-rhythm-dictation') {
		const visual = promptRepresentation !== 'audio';
		return {
			representations: [promptRepresentation],
			axes: {
				promptRepresentation,
				...(config.promptAudio !== undefined
					? { promptAudio: config.promptAudio }
					: visual
						? { promptAudio: false }
						: {}),
				answerMode: 'tapped',
				timing: config.timing ?? 'live'
			}
		};
	}
	return undefined;
}

function buildCandidateTemplates(
	config: CustomQuizConfig,
	issues: CustomQuizValidationIssue[]
): QuestionTemplate[] {
	const normalized = normalizeCustomQuizConfig(config);
	const perceptions =
		normalized.classification?.perception && normalized.classification.perception.length > 0
			? normalized.classification.perception
			: [...PERCEPTIONS];
	const productions =
		normalized.classification?.production && normalized.classification.production.length > 0
			? normalized.classification.production
			: [...PRODUCTIONS];
	const formats =
		normalized.classification?.format && normalized.classification.format.length > 0
			? normalized.classification.format
			: [...QUESTION_FORMATS];
	const difficulties: QuestionDifficulty[] =
		normalized.difficulty === 'all' ? [...DIFFICULTIES] : [normalized.difficulty];

	const templates: QuestionTemplate[] = [];
	for (const [generatorIndex, generator] of normalized.generators.entries()) {
		for (const perception of perceptions) {
			for (const production of productions) {
				for (const format of formats) {
					const answerControls = answerControlsFor(generator, format);
					// Discriminate is the only format that designates a presented candidate.
					if ((format === 'discriminate') !== (production === 'designate')) continue;
					if (production === 'write' && !normalized.representations.includes('staff')) {
						continue;
					}
					for (const difficulty of difficulties) {
						const dictationAxes = customDictationAxes(normalized, generator.kind);
						const template: QuestionTemplate = {
							id: templateIdFor(
								normalized,
								generatorIndex,
								generator,
								perception,
								production,
								format,
								difficulty
							),
							topicId: 'custom',
							generator: clone(generator),
							format,
							perception,
							production,
							difficulty,
							representations: dictationAxes
								? [...dictationAxes.representations]
								: [...normalized.representations],
							answerControls,
							...dictationAxes?.axes,
							...(format === 'discriminate' ? { discriminate: { candidateCount: 3 } } : {})
						};
						const templateIssues = validateQuestionTemplate(template);
						if (templateIssues.length === 0) {
							templates.push(template);
						} else {
							for (const templateIssue of templateIssues) {
								// Keep generator constraint issues visible; other incompatibilities
								// are summarized once when no coherent template remains.
								if (templateIssue.path?.startsWith('generator')) {
									issues.push({
										...templateIssue,
										path: `generators[${generatorIndex}].${templateIssue.path}`
									});
								}
							}
						}
					}
				}
			}
		}
	}
	return templates;
}

function validateBasicQuizConfig(
	config: CustomQuizConfig,
	issues: CustomQuizValidationIssue[]
): void {
	if (!Number.isInteger(config.length) || config.length <= 0) {
		issues.push(issue('invalid-custom-length', 'Quiz length must be a positive integer', 'length'));
	}
	if (config.difficulty !== 'all' && !isQuestionDifficulty(config.difficulty)) {
		issues.push(
			issue(
				'invalid-custom-difficulty',
				`Unknown difficulty ${String(config.difficulty)}`,
				'difficulty'
			)
		);
	}
	validateRepresentationList(config.representations, 'Custom quiz', 'customQuiz', issues, {
		code: 'invalid-custom-representations'
	});
	if (config.promptRepresentation !== undefined && !isRepresentation(config.promptRepresentation)) {
		issues.push(
			issue(
				'invalid-custom-dictation-axis',
				`Unknown dictation prompt representation ${String(config.promptRepresentation)}`,
				'promptRepresentation'
			)
		);
	}
	if (config.promptAudio !== undefined && typeof config.promptAudio !== 'boolean') {
		issues.push(
			issue(
				'invalid-custom-dictation-axis',
				'Dictation prompt audio must be a boolean',
				'promptAudio'
			)
		);
	}
	if (config.timing !== undefined && !isDictationTiming(config.timing)) {
		issues.push(
			issue(
				'invalid-custom-dictation-axis',
				`Unknown dictation timing ${String(config.timing)}`,
				'timing'
			)
		);
	}
}

function validateTopicSourcedConfig(
	normalized: CustomQuizConfig,
	catalog: ContentCatalog,
	issues: CustomQuizValidationIssue[]
): void {
	validateBasicQuizConfig(normalized, issues);
	const topic = normalized.sourceTopicId ? getTopic(catalog, normalized.sourceTopicId) : undefined;
	if (!topic) {
		issues.push(
			issue(
				'unknown-custom-topic',
				`Unknown Topic ${String(normalized.sourceTopicId)}`,
				'sourceTopicId'
			)
		);
		return;
	}
	if (normalized.questionTypes) {
		const availableKeys = new Set(
			listQuestionTypes(topic.activity.pool.questions).map((type) => type.key)
		);
		for (const key of normalized.questionTypes) {
			if (!availableKeys.has(key)) {
				issues.push(
					issue(
						'invalid-custom-question-type',
						`Unknown Question type ${key} for Topic ${topic.id}`,
						'questionTypes'
					)
				);
			}
		}
	}
	const pool = filterQuestionsByTypes(topic.activity.pool.questions, normalized.questionTypes);
	const available = countAvailableQuestions(pool, normalized.difficulty);
	if (available < normalized.length) {
		issues.push(
			issue(
				'insufficient-custom-pool',
				`Cannot draw ${normalized.length} Questions: only ${available} are available`,
				'length',
				{ requested: normalized.length, available }
			)
		);
	}
}

function isTopicSourcedConfig(config: CustomQuizConfig): config is CustomQuizConfig & {
	sourceTopicId: string;
} {
	return typeof config.sourceTopicId === 'string' && config.sourceTopicId.trim().length > 0;
}

function createCustomSession(
	config: CustomQuizConfig,
	questions: Question[],
	seed: number
): QuizSession {
	return buildQuizSession({
		scope: 'custom',
		topicId: '',
		activityId: 'custom-quiz',
		seed,
		questions,
		settings: { length: questions.length, difficulty: config.difficulty },
		customQuizId: customQuizIdFor(config),
		customConfig: clone(config)
	});
}

function buildTemplatesForValidation(
	config: CustomQuizConfig,
	issues: CustomQuizValidationIssue[]
): QuestionTemplate[] {
	if (!Array.isArray(config.generators) || config.generators.length === 0) {
		issues.push(issue('invalid-custom-generators', 'Select at least one generator', 'generators'));
	} else {
		config.generators.forEach((generator, index) => {
			for (const generatorIssue of validateGenerator(generator)) {
				issues.push({
					...generatorIssue,
					path: `generators[${index}].${generatorIssue.path ?? ''}`.replace(/\.$/, '')
				});
			}
		});
	}
	validateBasicQuizConfig(config, issues);
	validateClassification(config.classification, issues);
	if (Array.isArray(config.questionTypes) && config.questionTypes.length > 0) {
		issues.push(
			issue(
				'invalid-custom-question-type',
				'Question type filters only apply to Topic-derived Custom quizzes',
				'questionTypes'
			)
		);
	}
	const hasGeneratorErrors = issues.some((entry) => entry.path?.startsWith('generators') ?? false);
	if (hasGeneratorErrors) return [];

	const templates = buildCandidateTemplates(config, issues);
	if (templates.length === 0 && issues.length === 0) {
		issues.push(
			issue(
				'incompatible-custom-quiz',
				'No coherent Question template matches these constraints, classification and representations',
				'classification'
			)
		);
	}
	return templates;
}

function poolTargetFor(config: CustomQuizConfig): number {
	return Math.max(config.length, MIN_POOL_TARGET);
}

function collectPool(config: CustomQuizConfig, templates: QuestionTemplate[]): Question[] {
	const target = poolTargetFor(config);
	const pool: Question[] = [];
	const seen = new Set<string>();
	const rounds = Math.min(MAX_POOL_ROUNDS, Math.max(12, target));
	for (let round = 0; round < rounds && pool.length < target; round += 1) {
		for (let templateIndex = 0; templateIndex < templates.length; templateIndex += 1) {
			const template = templates[templateIndex];
			const seed = (templateIndex + 1) * 104729 + round * 7919 + 17;
			try {
				const [question] = generateQuestions(template, {
					seed,
					count: 1,
					topicId: 'custom'
				});
				if (question && !seen.has(question.id)) {
					seen.add(question.id);
					pool.push(question);
				}
			} catch {
				// A template that cannot instantiate a Question is skipped from the pool.
			}
			if (pool.length >= target) break;
		}
	}
	return pool;
}

type PreparedCustomQuiz = {
	issues: CustomQuizValidationIssue[];
	pool: Question[];
};

function prepareCustomQuiz(
	normalized: CustomQuizConfig,
	catalog: ContentCatalog
): PreparedCustomQuiz {
	const issues: CustomQuizValidationIssue[] = [];
	if (isTopicSourcedConfig(normalized)) {
		validateTopicSourcedConfig(normalized, catalog, issues);
		if (issues.length > 0) return { issues, pool: [] };
		const topic = getTopic(catalog, normalized.sourceTopicId);
		const pool = topic
			? filterQuestionsByTypes(topic.activity.pool.questions, normalized.questionTypes)
			: [];
		return { issues, pool: pool.map((question) => clone(question)) };
	}
	const templates = buildTemplatesForValidation(normalized, issues);
	if (issues.length > 0 || templates.length === 0) return { issues, pool: [] };
	const pool = collectPool(normalized, templates);
	if (pool.length < normalized.length) {
		issues.push(
			issue(
				'insufficient-custom-pool',
				`Cannot draw ${normalized.length} Questions: only ${pool.length} are available`,
				'length',
				{ requested: normalized.length, available: pool.length }
			)
		);
	}
	return { issues, pool };
}

export function validateCustomQuizConfig(
	config: CustomQuizConfig,
	catalog: ContentCatalog = contentCatalog
): CustomQuizValidationIssue[] {
	return prepareCustomQuiz(normalizeCustomQuizConfig(config), catalog).issues;
}

export function createCustomQuizSession(
	config: CustomQuizConfig,
	data: UserData,
	options: { seed?: number; now?: string; catalog?: ContentCatalog } = {}
): QuizSession {
	const normalized = normalizeCustomQuizConfig(config);
	const catalog = options.catalog ?? contentCatalog;
	const { issues, pool } = prepareCustomQuiz(normalized, catalog);
	if (issues.length > 0) {
		throw new CustomQuizValidationError('Invalid Custom quiz configuration', issues);
	}
	const now = options.now ?? new Date().toISOString();
	const seed = options.seed ?? 0;
	const ordered = orderQuestionsBySrs(pool, data, now);
	const topicSourced = isTopicSourcedConfig(normalized);
	const questions = drawQuizQuestions(ordered, {
		seed,
		count: normalized.length,
		difficulty: normalized.difficulty,
		...(topicSourced ? { ordered: true } : {})
	});
	return createCustomSession(normalized, questions, seed);
}

/**
 * Configuration of the Custom quiz entered by editing length or difficulty on
 * a Topic Quiz start screen. It keeps a reference to the Topic pool but is
 * never used to validate the Topic.
 */
export function topicCustomQuizConfig(
	topic: Topic,
	settings: {
		length?: number;
		difficulty?: QuizDifficultyOption;
		questionTypes?: readonly string[];
	} = {}
): CustomQuizConfig {
	const authored = getActivityQuizSettings(topic.activity);
	const representations = normalizeRepresentationList(
		topic.activity.pool.questions.flatMap((question) => question.representations)
	);
	const availableTypes = listQuestionTypes(topic.activity.pool.questions).map((type) => type.key);
	const requestedTypes = Array.isArray(settings.questionTypes)
		? uniqueSorted(
				settings.questionTypes.filter((key) => typeof key === 'string' && key.length > 0)
			)
		: undefined;
	const allTypesSelected =
		requestedTypes !== undefined &&
		requestedTypes.length > 0 &&
		requestedTypes.length === availableTypes.length &&
		availableTypes.every((key) => requestedTypes.includes(key));
	const questionTypes =
		requestedTypes && requestedTypes.length > 0 && !allTypesSelected ? requestedTypes : undefined;
	return normalizeCustomQuizConfig({
		generators: [],
		representations: representations.length > 0 ? representations : ['keyboard'],
		length: settings.length ?? authored.length,
		difficulty: settings.difficulty ?? authored.difficulty,
		sourceTopicId: topic.id,
		...(questionTypes ? { questionTypes } : {})
	});
}

/** Creates an isolated Custom quiz session drawn from a Topic pool with edited settings. */
export function createTopicCustomQuizSession(
	topic: Topic,
	data: UserData,
	options: {
		seed?: number;
		length?: number;
		difficulty?: QuizDifficultyOption;
		questionTypes?: readonly string[];
		now?: string;
	} = {}
): QuizSession {
	const config = topicCustomQuizConfig(topic, {
		...(options.length !== undefined ? { length: options.length } : {}),
		...(options.difficulty !== undefined ? { difficulty: options.difficulty } : {}),
		...(options.questionTypes !== undefined ? { questionTypes: options.questionTypes } : {})
	});
	const now = options.now ?? new Date().toISOString();
	const seed = options.seed ?? 0;
	const pool = filterQuestionsByTypes(topic.activity.pool.questions, config.questionTypes);
	const ordered = orderQuestionsBySrs(pool, data, now);
	const questions = drawQuizQuestions(ordered, {
		seed,
		count: config.length,
		difficulty: config.difficulty,
		ordered: true
	});
	return createCustomSession(config, questions, seed);
}

export function getStarredCustomQuiz(data: UserData, id: string): StarredCustomQuiz | undefined {
	const found = data.favorites.customQuizzes.find((quiz) => quiz.id === id);
	return found ? clone(found) : undefined;
}

export function listStarredCustomQuizzes(data: UserData): StarredCustomQuiz[] {
	return clone(data.favorites.customQuizzes);
}

export function isCustomQuizStarred(data: UserData, config: CustomQuizConfig): boolean {
	const id = customQuizIdFor(config);
	return data.favorites.customQuizzes.some((quiz) => quiz.id === id);
}

export function starCustomQuiz(data: UserData, config: CustomQuizConfig): UserData {
	const normalized = normalizeCustomQuizConfig(config);
	const issues = validateCustomQuizConfig(normalized);
	if (issues.length > 0) {
		throw new CustomQuizValidationError('Invalid Custom quiz configuration', issues);
	}
	const id = customQuizIdFor(normalized);
	const existing = data.favorites.customQuizzes.find((quiz) => quiz.id === id);
	const favorite: StarredCustomQuiz = {
		id,
		config: normalized,
		stats: existing ? clone(existing.stats) : { attempts: 0 }
	};
	const others = data.favorites.customQuizzes
		.filter((quiz) => quiz.id !== id)
		.map((quiz) => clone(quiz));
	return {
		...clone(data),
		favorites: {
			topicIds: [...data.favorites.topicIds],
			customQuizzes: [...others, favorite]
		}
	};
}

export function unstarCustomQuiz(data: UserData, id: string): UserData {
	return {
		...clone(data),
		favorites: {
			topicIds: [...data.favorites.topicIds],
			customQuizzes: data.favorites.customQuizzes
				.filter((quiz) => quiz.id !== id)
				.map((quiz) => clone(quiz))
		}
	};
}

export function toggleCustomQuizStar(data: UserData, config: CustomQuizConfig): UserData {
	const id = customQuizIdFor(config);
	return data.favorites.customQuizzes.some((quiz) => quiz.id === id)
		? unstarCustomQuiz(data, id)
		: starCustomQuiz(data, config);
}

/**
 * Applies an edit to a starred Custom quiz. Any parameter change clears the star
 * and deletes the stored configuration: the changed quiz is a new configuration.
 */
export function modifyStarredCustomQuiz(
	data: UserData,
	id: string,
	nextConfig: CustomQuizConfig
): UserData {
	const existing = data.favorites.customQuizzes.find((quiz) => quiz.id === id);
	if (!existing) return clone(data);
	if (customQuizConfigEquals(existing.config, nextConfig)) return clone(data);
	return unstarCustomQuiz(data, id);
}

export function updateCustomQuizStats(
	data: UserData,
	id: string,
	scoreOn10: number,
	at: string
): UserData {
	const existing = data.favorites.customQuizzes.find((quiz) => quiz.id === id);
	if (!existing) return clone(data);
	const stats: CustomQuizStats = {
		attempts: existing.stats.attempts + 1,
		bestScore: Math.max(existing.stats.bestScore ?? 0, scoreOn10),
		lastSessionAt: at
	};
	return {
		...clone(data),
		favorites: {
			topicIds: [...data.favorites.topicIds],
			customQuizzes: data.favorites.customQuizzes.map((quiz) =>
				quiz.id === id ? { id: quiz.id, config: clone(quiz.config), stats } : clone(quiz)
			)
		}
	};
}

/**
 * Records a completed Custom quiz session: updates the shared per-Question SRS
 * state and Review items, and lightweight stats when the configuration is
 * starred. Topic progress, best scores, completion and Awards are untouched.
 */
export function recordCustomQuizSession(
	data: UserData,
	session: QuizSession,
	now?: string
): UserData {
	if (session.scope !== 'custom') {
		throw new Error('Cannot record a non-Custom session as a Custom quiz');
	}
	if (!session.completed) {
		throw new Error('Cannot record a quiz session that is not completed');
	}
	const at = now ?? new Date().toISOString();
	const result = toQuizResultInput(session);
	const next = applyQuestionResults(clone(data), result.questionResults, at);
	const id =
		session.customQuizId ?? (session.customConfig ? customQuizIdFor(session.customConfig) : '');
	const score = getQuizSessionScore(session).score;
	return id ? updateCustomQuizStats(next, id, score, at) : next;
}

const CUSTOM_QUIZ_DEFAULT_LENGTH = 10;
const CUSTOM_QUIZ_DEFAULT_REPRESENTATIONS: readonly CanonicalRepresentation[] = [
	'keyboard',
	'staff',
	'audio'
];

export function defaultCustomQuizConfig(): CustomQuizConfig {
	return {
		generators: [{ kind: 'note' }],
		representations: [...CUSTOM_QUIZ_DEFAULT_REPRESENTATIONS],
		length: CUSTOM_QUIZ_DEFAULT_LENGTH,
		difficulty: 'medium'
	};
}
