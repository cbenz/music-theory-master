import { isAwardTier } from './awards';
import { clone } from './shared';
import {
	isDictationAnswerMode,
	isDictationTiming,
	isLayer,
	isPerception,
	isProduction,
	isQuestionFormat,
	isQuestionDifficulty,
	type Question
} from './catalog';
import { isAnswerControlId } from './answer-controls';
import { isGeneratorKind, validateGenerator } from './object-generators';
import { isRepresentation, normalizeRepresentation } from './representations';
import type { Answer, Favorites, Locale, ProgressStatus, UserData, UserSettings } from './types';
import type { CustomQuizConfig, CustomQuizStats, StarredCustomQuiz } from './custom-quiz';

export const CURRENT_USER_DATA_VERSION = 10;

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLocale(value: unknown): value is Locale {
	return value === 'fr' || value === 'en';
}

function isProgressStatus(value: unknown): value is ProgressStatus {
	return value === 'not-started' || value === 'in-progress' || value === 'done';
}

function normalizeRepresentationArray(value: unknown): Question['representations'] {
	const candidates: unknown[] = [];
	if (Array.isArray(value)) {
		for (const item of value) candidates.push(item);
	} else if (isRecord(value)) {
		if (Array.isArray(value.allowed)) {
			for (const item of value.allowed) candidates.push(item);
		}
		if (typeof value.default === 'string') candidates.push(value.default);
	}
	const result: Question['representations'] = [];
	for (const candidate of candidates) {
		if (!isRepresentation(candidate)) continue;
		const normalized = normalizeRepresentation(candidate);
		if (!result.includes(normalized)) result.push(normalized);
	}
	return result.length > 0 ? result : ['audio'];
}

function legacyAnswer(value: unknown): Answer {
	if (isRecord(value) && typeof value.type === 'string') {
		return { type: value.type, value: clone(value.value) };
	}
	return { type: 'choice', value: clone(value) };
}

function normalizeQuestionSnapshot(value: unknown): Question {
	if (!isRecord(value)) throw new Error('Invalid question snapshot');
	const id = typeof value.id === 'string' ? value.id : '';
	const rawTopicId = typeof value.topicId === 'string' ? value.topicId : '';
	const topicId = rawTopicId;
	if (!id || !topicId) throw new Error('Invalid question snapshot identity');
	const layer = isLayer(value.layer) ? value.layer : 'cultural';
	const statement = isRecord(value.statement)
		? clone(value.statement)
		: { text: typeof value.statement === 'string' ? value.statement : '' };
	const expectedAnswer = legacyAnswer(value.expectedAnswer);
	const representations = normalizeRepresentationArray(value.representations);
	const perception =
		value.perception === 'hear' || value.perception === 'read'
			? value.perception
			: representations.every((representation) => representation === 'audio')
				? 'hear'
				: 'read';
	const production =
		value.production === 'designate' ||
		value.production === 'play' ||
		value.production === 'sing' ||
		value.production === 'write' ||
		value.production === 'name'
			? value.production
			: 'name';
	const format =
		value.format === 'discriminate' ||
		value.format === 'construct' ||
		value.format === 'fix' ||
		value.format === 'identify'
			? value.format
			: 'identify';
	return {
		id,
		topicId,
		layer,
		...(typeof value.tradition === 'string' ? { tradition: value.tradition } : {}),
		perception,
		production,
		format,
		statement: { ...statement },
		expectedAnswer,
		representations,
		...(isRepresentation(value.promptRepresentation)
			? { promptRepresentation: normalizeRepresentation(value.promptRepresentation) }
			: {}),
		...(typeof value.promptAudio === 'boolean' ? { promptAudio: value.promptAudio } : {}),
		...(isDictationAnswerMode(value.answerMode) ? { answerMode: value.answerMode } : {}),
		...(isDictationTiming(value.timing) ? { timing: value.timing } : {}),
		...(isAnswerControlId(value.answerControl) ? { answerControl: value.answerControl } : {}),
		...(value.difficulty === 'easy' || value.difficulty === 'medium' || value.difficulty === 'hard'
			? { difficulty: value.difficulty }
			: {}),
		...(isRecord(value.typeLabel)
			? { typeLabel: clone(value.typeLabel) as Question['typeLabel'] }
			: {}),
		...(isRecord(value.generated)
			? { generated: clone(value.generated) as Question['generated'] }
			: {}),
		...(isRecord(value.hint) ? { hint: clone(value.hint) } : {}),
		...(isRecord(value.parameters) ? { parameters: clone(value.parameters) } : {})
	};
}

function normalizeActiveQuizSession(value: unknown): unknown {
	if (value === null || value === undefined) return null;
	if (!isRecord(value)) return null;
	const rawQuestions = Array.isArray(value.questions) ? value.questions : [];
	const questions = rawQuestions.map((question) => normalizeQuestionSnapshot(question));
	const rawStates = isRecord(value.states) ? value.states : {};
	const states: Record<string, unknown> = {};
	for (const [questionId, state] of Object.entries(rawStates)) {
		if (!isRecord(state)) continue;
		states[questionId] = clone(state);
	}
	return {
		scope: value.scope,
		topicId: typeof value.topicId === 'string' ? value.topicId : '',
		...(typeof value.sectionId === 'string' ? { sectionId: value.sectionId } : {}),
		activityId: typeof value.activityId === 'string' ? value.activityId : '',
		...(Array.isArray(value.topicIds)
			? { topicIds: value.topicIds.filter((id): id is string => typeof id === 'string') }
			: {}),
		seed: typeof value.seed === 'number' && Number.isFinite(value.seed) ? value.seed : 0,
		questions,
		currentIndex:
			typeof value.currentIndex === 'number' && Number.isInteger(value.currentIndex)
				? value.currentIndex
				: 0,
		states,
		completed: value.completed === true,
		...(isRecord(value.settings)
			? {
					settings: {
						length:
							typeof value.settings.length === 'number' && Number.isFinite(value.settings.length)
								? value.settings.length
								: questions.length,
						difficulty:
							typeof value.settings.difficulty === 'string' ? value.settings.difficulty : 'all'
					}
				}
			: {}),
		...(typeof value.customQuizId === 'string' ? { customQuizId: value.customQuizId } : {}),
		...(isRecord(value.customConfig)
			? { customConfig: normalizeCustomQuizConfig(value.customConfig) }
			: {})
	};
}

function validateActiveQuizSession(value: unknown): void {
	if (value === null || value === undefined) return;
	const path = 'activeQuizSession';
	if (!isRecord(value)) invalid(path, 'must be an object or null');
	if (
		value.scope !== 'topic' &&
		value.scope !== 'mixed' &&
		value.scope !== 'section' &&
		value.scope !== 'collection' &&
		value.scope !== 'custom'
	) {
		invalid(`${path}.scope`, 'must be a valid quiz scope');
	}
	if (typeof value.topicId !== 'string') invalid(`${path}.topicId`, 'must be a string');
	if (typeof value.activityId !== 'string') invalid(`${path}.activityId`, 'must be a string');
	if (typeof value.seed !== 'number' || !Number.isFinite(value.seed)) {
		invalid(`${path}.seed`, 'must be a number');
	}
	if (!Array.isArray(value.questions)) invalid(`${path}.questions`, 'must be an array');
	value.questions.forEach((question, index) =>
		validateQuestionSnapshot(question, `${path}.questions[${index}]`)
	);
	if (
		typeof value.currentIndex !== 'number' ||
		!Number.isInteger(value.currentIndex) ||
		value.currentIndex < 0 ||
		(value.questions.length > 0 && value.currentIndex > value.questions.length)
	) {
		invalid(`${path}.currentIndex`, 'must be a valid question index');
	}
	if (!isRecord(value.states)) invalid(`${path}.states`, 'must be an object');
	if (typeof value.completed !== 'boolean') invalid(`${path}.completed`, 'must be a boolean');
	if (value.customQuizId !== undefined && typeof value.customQuizId !== 'string') {
		invalid(`${path}.customQuizId`, 'must be a string');
	}
	if (value.customConfig !== undefined) {
		validateCustomQuizConfigShape(value.customConfig, `${path}.customConfig`);
	}
}

function normalizeCustomQuizConfig(value: unknown): CustomQuizConfig {
	const record = isRecord(value) ? value : {};
	const title = typeof record.title === 'string' ? record.title.trim() : '';
	const classification = isRecord(record.classification) ? record.classification : {};
	const normalizeAxis = (axis: unknown): string[] | undefined =>
		Array.isArray(axis) && axis.length > 0
			? [...new Set(axis.filter((entry): entry is string => typeof entry === 'string'))].sort()
			: undefined;
	const perception = normalizeAxis(classification.perception);
	const production = normalizeAxis(classification.production);
	const format = normalizeAxis(classification.format);
	const sourceTopicId = typeof record.sourceTopicId === 'string' ? record.sourceTopicId.trim() : '';
	const questionTypes = normalizeAxis(record.questionTypes);
	return {
		...(title ? { title } : {}),
		generators: Array.isArray(record.generators)
			? (clone(record.generators) as CustomQuizConfig['generators'])
			: [],
		...(perception || production || format
			? {
					classification: {
						...(perception
							? {
									perception: perception as unknown as NonNullable<
										CustomQuizConfig['classification']
									>['perception']
								}
							: {}),
						...(production
							? {
									production: production as unknown as NonNullable<
										CustomQuizConfig['classification']
									>['production']
								}
							: {}),
						...(format
							? {
									format: format as unknown as NonNullable<
										CustomQuizConfig['classification']
									>['format']
								}
							: {})
					}
				}
			: {}),
		representations: Array.isArray(record.representations)
			? ([...new Set(record.representations)].sort() as CustomQuizConfig['representations'])
			: [],
		length: typeof record.length === 'number' ? record.length : 0,
		difficulty:
			typeof record.difficulty === 'string'
				? (record.difficulty as CustomQuizConfig['difficulty'])
				: 'all',
		...(sourceTopicId ? { sourceTopicId } : {}),
		...(questionTypes ? { questionTypes } : {}),
		...(typeof record.promptRepresentation === 'string' &&
		isRepresentation(record.promptRepresentation)
			? { promptRepresentation: normalizeRepresentation(record.promptRepresentation) }
			: {}),
		...(typeof record.promptAudio === 'boolean' ? { promptAudio: record.promptAudio } : {}),
		...(isDictationTiming(record.timing) ? { timing: record.timing } : {})
	};
}

function normalizeCustomQuizStats(value: unknown): CustomQuizStats {
	if (!isRecord(value)) return { attempts: 0 };
	const attempts =
		typeof value.attempts === 'number' && Number.isFinite(value.attempts) && value.attempts >= 0
			? value.attempts
			: 0;
	return {
		attempts,
		...(typeof value.bestScore === 'number' && Number.isFinite(value.bestScore)
			? { bestScore: value.bestScore }
			: {}),
		...(typeof value.lastSessionAt === 'string' ? { lastSessionAt: value.lastSessionAt } : {})
	};
}

function normalizeStarredCustomQuiz(value: unknown): StarredCustomQuiz | undefined {
	if (!isRecord(value) || typeof value.id !== 'string' || value.id.trim().length === 0) {
		return undefined;
	}
	return {
		id: value.id,
		config: normalizeCustomQuizConfig(value.config),
		stats: normalizeCustomQuizStats(value.stats)
	};
}

function normalizeFavorites(value: unknown): Favorites {
	if (!isRecord(value)) return { topicIds: [], customQuizzes: [] };
	const topicIds: string[] = [];
	const rawTopicIds = Array.isArray(value.topicIds) ? value.topicIds : [];
	for (const topicId of rawTopicIds) {
		if (typeof topicId !== 'string' || topicId.trim().length === 0) continue;
		if (!topicIds.includes(topicId)) topicIds.push(topicId);
	}
	const customQuizzes: StarredCustomQuiz[] = [];
	const rawCustomQuizzes = Array.isArray(value.customQuizzes) ? value.customQuizzes : [];
	for (const rawQuiz of rawCustomQuizzes) {
		const quiz = normalizeStarredCustomQuiz(rawQuiz);
		if (!quiz || customQuizzes.some((entry) => entry.id === quiz.id)) continue;
		customQuizzes.push(quiz);
	}
	return { topicIds, customQuizzes };
}

function validateCustomQuizConfigShape(value: unknown, path: string): void {
	if (!isRecord(value)) invalid(path, 'must be an object');
	if (value.title !== undefined && typeof value.title !== 'string') {
		invalid(`${path}.title`, 'must be a string');
	}
	if (value.sourceTopicId !== undefined) {
		if (typeof value.sourceTopicId !== 'string' || value.sourceTopicId.trim().length === 0) {
			invalid(`${path}.sourceTopicId`, 'must be a non-empty string');
		}
	}
	const hasSourceTopic =
		typeof value.sourceTopicId === 'string' && value.sourceTopicId.trim().length > 0;
	if (value.generators !== undefined && !Array.isArray(value.generators)) {
		invalid(`${path}.generators`, 'must be an array');
	}
	const generators = Array.isArray(value.generators) ? value.generators : [];
	if (!hasSourceTopic && generators.length === 0) {
		invalid(`${path}.generators`, 'must be a non-empty array');
	}
	generators.forEach((generator, index) => {
		if (!isRecord(generator) || !isGeneratorKind(generator.kind)) {
			invalid(`${path}.generators[${index}].kind`, 'must be a valid generator kind');
		}
		if (generator.constraints !== undefined && !isRecord(generator.constraints)) {
			invalid(`${path}.generators[${index}].constraints`, 'must be an object');
		}
		if (validateGenerator(generator as never).length > 0) {
			invalid(`${path}.generators[${index}]`, 'must be a valid generator');
		}
	});
	if (value.classification !== undefined) {
		if (!isRecord(value.classification)) invalid(`${path}.classification`, 'must be an object');
		for (const [axis, validator] of [
			['perception', isPerception],
			['production', isProduction],
			['format', isQuestionFormat]
		] as const) {
			const entries = value.classification[axis];
			if (entries === undefined) continue;
			if (!Array.isArray(entries) || !entries.every((entry) => validator(entry))) {
				invalid(`${path}.classification.${axis}`, `must be an array of valid ${axis} values`);
			}
		}
	}
	if (value.questionTypes !== undefined) {
		if (
			!Array.isArray(value.questionTypes) ||
			value.questionTypes.length === 0 ||
			!value.questionTypes.every((entry) => typeof entry === 'string' && entry.length > 0)
		) {
			invalid(`${path}.questionTypes`, 'must be a non-empty array of question type keys');
		}
	}
	if (
		!Array.isArray(value.representations) ||
		value.representations.length === 0 ||
		!value.representations.every((entry) => typeof entry === 'string' && isRepresentation(entry))
	) {
		invalid(`${path}.representations`, 'must be a non-empty array of representations');
	}
	if (!Number.isInteger(value.length) || (value.length as number) <= 0) {
		invalid(`${path}.length`, 'must be a positive integer');
	}
	if (value.promptRepresentation !== undefined && !isRepresentation(value.promptRepresentation)) {
		invalid(`${path}.promptRepresentation`, 'must be a valid representation');
	}
	if (value.promptAudio !== undefined && typeof value.promptAudio !== 'boolean') {
		invalid(`${path}.promptAudio`, 'must be a boolean');
	}
	if (value.timing !== undefined && !isDictationTiming(value.timing)) {
		invalid(`${path}.timing`, 'must be live or memory');
	}
	if (
		value.difficulty !== 'all' &&
		(value.difficulty === undefined || !isQuestionDifficulty(value.difficulty))
	) {
		invalid(`${path}.difficulty`, 'must be a valid difficulty');
	}
}

function validateFavorites(value: unknown): void {
	if (!isRecord(value)) invalid('favorites', 'must be an object');
	if (!Array.isArray(value.topicIds)) invalid('favorites.topicIds', 'must be an array');
	const seen = new Set<string>();
	value.topicIds.forEach((topicId, index) => {
		const path = `favorites.topicIds[${index}]`;
		if (typeof topicId !== 'string' || topicId.trim().length === 0) {
			invalid(path, 'must be a non-empty string');
		}
		if (seen.has(topicId)) invalid(path, 'must not repeat a Topic id');
		seen.add(topicId);
	});
	if (!Array.isArray(value.customQuizzes)) {
		invalid('favorites.customQuizzes', 'must be an array');
	}
	const seenQuizzes = new Set<string>();
	value.customQuizzes.forEach((quiz, index) => {
		const path = `favorites.customQuizzes[${index}]`;
		if (!isRecord(quiz)) invalid(path, 'must be an object');
		if (typeof quiz.id !== 'string' || quiz.id.trim().length === 0) {
			invalid(`${path}.id`, 'must be a non-empty string');
		}
		if (seenQuizzes.has(quiz.id)) invalid(`${path}.id`, 'must not repeat a Custom quiz id');
		seenQuizzes.add(quiz.id);
		validateCustomQuizConfigShape(quiz.config, `${path}.config`);
		if (!isRecord(quiz.stats)) invalid(`${path}.stats`, 'must be an object');
		if (
			typeof quiz.stats.attempts !== 'number' ||
			!Number.isInteger(quiz.stats.attempts) ||
			quiz.stats.attempts < 0
		) {
			invalid(`${path}.stats.attempts`, 'must be a non-negative integer');
		}
		if (
			quiz.stats.bestScore !== undefined &&
			(typeof quiz.stats.bestScore !== 'number' ||
				!Number.isFinite(quiz.stats.bestScore) ||
				quiz.stats.bestScore < 0 ||
				quiz.stats.bestScore > 10)
		) {
			invalid(`${path}.stats.bestScore`, 'must be a number between 0 and 10');
		}
		if (
			quiz.stats.lastSessionAt !== undefined &&
			(typeof quiz.stats.lastSessionAt !== 'string' ||
				Number.isNaN(Date.parse(quiz.stats.lastSessionAt)))
		) {
			invalid(`${path}.stats.lastSessionAt`, 'must be a valid date string');
		}
	});
}

function invalid(path: string, message: string): never {
	throw new Error(`Invalid user data: ${message} (${path})`);
}

function validateQuestionSnapshot(value: unknown, path: string): void {
	if (!isRecord(value)) invalid(path, 'must be an object');
	if (typeof value.id !== 'string' || value.id.length === 0) {
		invalid(`${path}.id`, 'must be a non-empty string');
	}
	if (typeof value.topicId !== 'string' || value.topicId.length === 0) {
		invalid(`${path}.topicId`, 'must be a non-empty string');
	}
	if (!isLayer(value.layer)) invalid(`${path}.layer`, 'must be a valid layer');
	if (!isRecord(value.statement)) invalid(`${path}.statement`, 'must be an object');
	if (!isRecord(value.expectedAnswer) || typeof value.expectedAnswer.type !== 'string') {
		invalid(`${path}.expectedAnswer`, 'must have a string type');
	}
	if (value.perception !== 'read' && value.perception !== 'hear') {
		invalid(`${path}.perception`, 'must be read or hear');
	}
	if (
		value.production !== 'name' &&
		value.production !== 'designate' &&
		value.production !== 'play' &&
		value.production !== 'sing' &&
		value.production !== 'write'
	) {
		invalid(`${path}.production`, 'must be a valid production');
	}
	if (
		value.format !== 'identify' &&
		value.format !== 'discriminate' &&
		value.format !== 'construct' &&
		value.format !== 'fix'
	) {
		invalid(`${path}.format`, 'must be a valid question format');
	}
	if (
		!Array.isArray(value.representations) ||
		value.representations.length === 0 ||
		!value.representations.every((item) => typeof item === 'string' && isRepresentation(item))
	) {
		invalid(`${path}.representations`, 'must be a non-empty array of representations');
	}
	if (value.promptRepresentation !== undefined && !isRepresentation(value.promptRepresentation)) {
		invalid(`${path}.promptRepresentation`, 'must be a valid representation');
	}
	if (value.promptAudio !== undefined && typeof value.promptAudio !== 'boolean') {
		invalid(`${path}.promptAudio`, 'must be a boolean');
	}
	if (value.answerMode !== undefined && !isDictationAnswerMode(value.answerMode)) {
		invalid(`${path}.answerMode`, 'must be written or tapped');
	}
	if (value.timing !== undefined && !isDictationTiming(value.timing)) {
		invalid(`${path}.timing`, 'must be live or memory');
	}
}

function validateReviewItems(value: unknown): void {
	if (!Array.isArray(value)) invalid('reviewItems', 'must be an array');
	value.forEach((item, index) => {
		const path = `reviewItems[${index}]`;
		if (!isRecord(item)) invalid(path, 'must be an object');
		if (typeof item.id !== 'string' || item.id.length === 0) {
			invalid(`${path}.id`, 'must be a non-empty string');
		}
		validateQuestionSnapshot(item.question, `${path}.question`);
		if (!Number.isInteger(item.intervalIndex) || (item.intervalIndex as number) < 0) {
			invalid(`${path}.intervalIndex`, 'must be a non-negative integer');
		}
		if (typeof item.dueAt !== 'string' || Number.isNaN(Date.parse(item.dueAt))) {
			invalid(`${path}.dueAt`, 'must be a valid date string');
		}
		if (item.lastResult !== undefined && item.lastResult !== 'pass' && item.lastResult !== 'fail') {
			invalid(`${path}.lastResult`, 'must be pass or fail');
		}
	});
}

function validateTutorialProgressState(value: unknown, path: string): void {
	if (!isRecord(value)) invalid(path, 'must be an object');
	if (!isProgressStatus(value.status)) invalid(`${path}.status`, 'must be a valid progress status');
	if (value.currentStepId !== undefined && typeof value.currentStepId !== 'string') {
		invalid(`${path}.currentStepId`, 'must be a string');
	}
	if (!isRecord(value.steps)) invalid(`${path}.steps`, 'must be an object');
	for (const [stepId, state] of Object.entries(value.steps)) {
		if (!isRecord(state)) invalid(`${path}.steps.${stepId}`, 'must be an object');
		if (typeof state.reached !== 'boolean') {
			invalid(`${path}.steps.${stepId}.reached`, 'must be a boolean');
		}
		for (const key of ['passed', 'skipped'] as const) {
			if (state[key] !== undefined && typeof state[key] !== 'boolean') {
				invalid(`${path}.steps.${stepId}.${key}`, 'must be a boolean');
			}
		}
	}
	if (typeof value.completedAtLeastOnce !== 'boolean') {
		invalid(`${path}.completedAtLeastOnce`, 'must be a boolean');
	}
	if (value.completedAt !== undefined && typeof value.completedAt !== 'string') {
		invalid(`${path}.completedAt`, 'must be a string');
	}
	if (value.lastPracticedAt !== undefined && typeof value.lastPracticedAt !== 'string') {
		invalid(`${path}.lastPracticedAt`, 'must be a string');
	}
}

function validateQuizStatsState(value: unknown, path: string): void {
	if (!isRecord(value)) invalid(path, 'must be an object');
	if (!isProgressStatus(value.status)) invalid(`${path}.status`, 'must be a valid progress status');
	for (const key of ['attempts', 'successes'] as const) {
		if (typeof value[key] !== 'number' || !Number.isFinite(value[key]) || value[key] < 0) {
			invalid(`${path}.${key}`, 'must be a non-negative number');
		}
	}
	if (value.lastPracticedAt !== undefined && typeof value.lastPracticedAt !== 'string') {
		invalid(`${path}.lastPracticedAt`, 'must be a string');
	}
	if (
		!Array.isArray(value.recentSessions) ||
		!value.recentSessions.every(
			(session) =>
				isRecord(session) &&
				typeof session.at === 'string' &&
				typeof session.score === 'number' &&
				typeof session.total === 'number'
		)
	) {
		invalid(`${path}.recentSessions`, 'must be an array of sessions');
	}
	if (
		value.bestScore !== undefined &&
		(typeof value.bestScore !== 'number' ||
			!Number.isFinite(value.bestScore) ||
			value.bestScore < 0 ||
			value.bestScore > 100)
	) {
		invalid(`${path}.bestScore`, 'must be a number between 0 and 100');
	}
	if (typeof value.completedAtLeastOnce !== 'boolean') {
		invalid(`${path}.completedAtLeastOnce`, 'must be a boolean');
	}
}

function validateTopicProgress(value: unknown): void {
	if (!isRecord(value)) invalid('topicProgress', 'must be an object');
	for (const [topicId, record] of Object.entries(value)) {
		const path = `topicProgress.${topicId}`;
		if (!isRecord(record)) invalid(path, 'must be an object');
		if (typeof record.topicId !== 'string' || record.topicId !== topicId) {
			invalid(`${path}.topicId`, 'must match its progress key');
		}
		if (record.status !== undefined && !isProgressStatus(record.status)) {
			invalid(`${path}.status`, 'must be a valid progress status');
		}
		validateTutorialProgressState(record.tutorial, `${path}.tutorial`);
		validateQuizStatsState(record.quiz, `${path}.quiz`);
	}
}

function validateTopicAwards(value: unknown): void {
	if (!isRecord(value)) invalid('topicAwards', 'must be an object');
	for (const [topicId, record] of Object.entries(value)) {
		const path = `topicAwards.${topicId}`;
		if (!isRecord(record)) invalid(path, 'must be an object');
		if (
			typeof record.streak !== 'number' ||
			!Number.isInteger(record.streak) ||
			record.streak < 0
		) {
			invalid(`${path}.streak`, 'must be a non-negative integer');
		}
		if (record.tier !== undefined && !isAwardTier(record.tier)) {
			invalid(`${path}.tier`, 'must be a valid Award tier');
		}
	}
}

function validateSectionQuizProgress(value: unknown): void {
	if (!isRecord(value)) invalid('sectionQuizProgress', 'must be an object');
	for (const [quizId, record] of Object.entries(value)) {
		void quizId;
		validateQuizStatsState(record, `sectionQuizProgress.${quizId}`);
	}
}

function validateQuestionSrs(value: unknown): void {
	if (!isRecord(value)) invalid('questionSrs', 'must be an object');
	for (const [questionId, record] of Object.entries(value)) {
		const path = `questionSrs.${questionId}`;
		if (!isRecord(record)) invalid(path, 'must be an object');
		if (typeof record.questionId !== 'string' || record.questionId !== questionId) {
			invalid(`${path}.questionId`, 'must match its question key');
		}
		if (!Number.isInteger(record.intervalIndex) || (record.intervalIndex as number) < 0) {
			invalid(`${path}.intervalIndex`, 'must be a non-negative integer');
		}
		if (typeof record.dueAt !== 'string' || Number.isNaN(Date.parse(record.dueAt))) {
			invalid(`${path}.dueAt`, 'must be a valid date string');
		}
		if (
			record.lastResult !== undefined &&
			record.lastResult !== 'pass' &&
			record.lastResult !== 'fail'
		) {
			invalid(`${path}.lastResult`, 'must be pass or fail');
		}
		if (
			record.lastReviewedAt !== undefined &&
			(typeof record.lastReviewedAt !== 'string' || Number.isNaN(Date.parse(record.lastReviewedAt)))
		) {
			invalid(`${path}.lastReviewedAt`, 'must be a valid date string');
		}
	}
}

function validateExploreVisits(value: unknown): void {
	if (!isRecord(value)) invalid('exploreVisits', 'must be an object');
	for (const [exploreId, visit] of Object.entries(value)) {
		if (!isRecord(visit) || visit.visited !== true) {
			invalid(`exploreVisits.${exploreId}`, 'must be a visited record');
		}
	}
}

function validateMiniQuizAnswers(value: unknown): void {
	if (!isRecord(value)) invalid('miniQuizAnswers', 'must be an object');
	for (const [scopeId, steps] of Object.entries(value)) {
		if (!isRecord(steps)) invalid(`miniQuizAnswers.${scopeId}`, 'must be an object');
		for (const [stepId, answers] of Object.entries(steps)) {
			if (!isRecord(answers)) {
				invalid(`miniQuizAnswers.${scopeId}.${stepId}`, 'must be an object');
			}
		}
	}
}

function normalizeUserData(document: JsonRecord): UserData {
	if (!isLocale(document.locale)) {
		throw new Error(`Invalid locale: ${String(document.locale)}`);
	}
	if (document.settings !== undefined) {
		if (!isRecord(document.settings)) {
			invalid('settings', 'must be an object');
		}
		if (
			document.settings.hideStaff !== undefined &&
			typeof document.settings.hideStaff !== 'boolean'
		) {
			invalid('settings.hideStaff', 'must be a boolean');
		}
		if (
			document.settings.noteNaming !== undefined &&
			document.settings.noteNaming !== 'letters' &&
			document.settings.noteNaming !== 'solfege'
		) {
			invalid('settings.noteNaming', 'must be letters or solfege');
		}
		if (
			document.settings.keyboardNoteNames !== undefined &&
			typeof document.settings.keyboardNoteNames !== 'boolean'
		) {
			invalid('settings.keyboardNoteNames', 'must be a boolean');
		}
		if (
			document.settings.metronomeSound !== undefined &&
			document.settings.metronomeSound !== 'click' &&
			document.settings.metronomeSound !== 'wood'
		) {
			invalid('settings.metronomeSound', 'must be click or wood');
		}
		if (
			document.settings.metronomeVolume !== undefined &&
			(typeof document.settings.metronomeVolume !== 'number' ||
				!Number.isFinite(document.settings.metronomeVolume) ||
				document.settings.metronomeVolume < 0 ||
				document.settings.metronomeVolume > 100)
		) {
			invalid('settings.metronomeVolume', 'must be a number between 0 and 100');
		}
	}
	if (document.topicProgress !== undefined) validateTopicProgress(document.topicProgress);
	if (document.sectionQuizProgress !== undefined) {
		validateSectionQuizProgress(document.sectionQuizProgress);
	}
	if (document.topicAwards !== undefined) validateTopicAwards(document.topicAwards);
	if (document.questionSrs !== undefined) validateQuestionSrs(document.questionSrs);
	if (document.exploreVisits !== undefined) validateExploreVisits(document.exploreVisits);
	if (document.reviewItems !== undefined) validateReviewItems(document.reviewItems);
	if (document.miniQuizAnswers !== undefined) validateMiniQuizAnswers(document.miniQuizAnswers);
	if (document.favorites !== undefined) validateFavorites(document.favorites);
	validateActiveQuizSession(document.activeQuizSession);
	const rawSettings = isRecord(document.settings) ? document.settings : {};
	const settings: UserSettings = {
		hideStaff: rawSettings.hideStaff === true,
		noteNaming:
			rawSettings.noteNaming === 'letters' || rawSettings.noteNaming === 'solfege'
				? rawSettings.noteNaming
				: document.locale === 'fr'
					? 'solfege'
					: 'letters',
		keyboardNoteNames:
			typeof rawSettings.keyboardNoteNames === 'boolean' ? rawSettings.keyboardNoteNames : true,
		...(rawSettings.metronomeSound === 'click' || rawSettings.metronomeSound === 'wood'
			? { metronomeSound: rawSettings.metronomeSound }
			: {}),
		...(typeof rawSettings.metronomeVolume === 'number' &&
		Number.isFinite(rawSettings.metronomeVolume) &&
		rawSettings.metronomeVolume >= 0 &&
		rawSettings.metronomeVolume <= 100
			? { metronomeVolume: Math.round(rawSettings.metronomeVolume) }
			: {})
	};

	return clone({
		version: CURRENT_USER_DATA_VERSION,
		locale: document.locale,
		settings,
		topicProgress: isRecord(document.topicProgress) ? document.topicProgress : {},
		sectionQuizProgress: isRecord(document.sectionQuizProgress) ? document.sectionQuizProgress : {},
		topicAwards: isRecord(document.topicAwards) ? document.topicAwards : {},
		questionSrs: isRecord(document.questionSrs) ? document.questionSrs : {},
		exploreVisits: isRecord(document.exploreVisits) ? document.exploreVisits : {},
		reviewItems: Array.isArray(document.reviewItems) ? document.reviewItems : [],
		miniQuizAnswers: isRecord(document.miniQuizAnswers) ? document.miniQuizAnswers : {},
		favorites: normalizeFavorites(document.favorites),
		activeQuizSession: normalizeActiveQuizSession(document.activeQuizSession)
	}) as UserData;
}

export function createDefaultUserData(locale: Locale = 'en'): UserData {
	return {
		version: CURRENT_USER_DATA_VERSION,
		locale,
		settings: {
			hideStaff: false,
			noteNaming: locale === 'fr' ? 'solfege' : 'letters',
			keyboardNoteNames: true
		},
		topicProgress: {},
		sectionQuizProgress: {},
		topicAwards: {},
		questionSrs: {},
		exploreVisits: {},
		reviewItems: [],
		miniQuizAnswers: {},
		favorites: { topicIds: [], customQuizzes: [] },
		activeQuizSession: null
	};
}

export function migrateUserData(raw: unknown): UserData {
	if (!isRecord(raw)) {
		throw new Error('Invalid user data: expected an object');
	}
	if (raw.version !== CURRENT_USER_DATA_VERSION) {
		throw new Error(`Unsupported user data version: ${String(raw.version)}`);
	}
	return normalizeUserData(raw);
}
