import {
	isAnswerControlCompatible,
	isAnswerControlId,
	type AnswerControlId
} from './answer-controls';
import {
	isLayer,
	isPerception,
	isProduction,
	isQuestionDifficulty,
	isQuestionFormat,
	type Hint,
	type Perception,
	type Production,
	type Question,
	type QuestionDifficulty,
	type QuestionFormat,
	type QuestionTypeLabel
} from './catalog';
import { createSpelledNote, intervalNatureLabel } from './intervals';
import {
	enumerateGeneratorObjects,
	isDiscriminatePredicate,
	isGeneratorKind,
	musicalObjectDisplay,
	musicalObjectKey,
	validateGenerator,
	type DiscriminatePredicate,
	type GeneratorKind,
	type GeneratorSpec,
	type MusicalObject
} from './object-generators';
import { stableQuestionId } from './questions';
import { createSeededRandom, type SeededRandom } from './random';
import {
	isCanonicalRepresentation,
	normalizeRepresentation,
	normalizeRepresentationList
} from './representations';
import {
	RHYTHM_VALUE_LIBRARY,
	rhythmValueId,
	rhythmValueMessageKey,
	type RhythmValueSpec
} from './rhythm';
import type { CanonicalRepresentation, Layer, Representation, ValidationIssue } from './types';

export type DiscriminateTemplateOptions = {
	candidateCount?: number;
	predicate?: DiscriminatePredicate;
};

export type QuestionTemplate = {
	id: string;
	topicId?: string;
	generator: GeneratorSpec;
	format: QuestionFormat;
	perception: Perception;
	production: Production;
	difficulty: QuestionDifficulty;
	representations: Representation[];
	answerControls: AnswerControlId[];
	discriminate?: DiscriminateTemplateOptions;
	layer?: Layer;
	tradition?: string;
	hint?: Hint;
};

export type InstantiateQuestionOptions = {
	seed?: number;
	index?: number;
	topicId?: string;
};

export type GenerateQuestionsOptions = {
	seed?: number;
	count?: number;
	topicId?: string;
};

export class QuestionGenerationError extends Error {
	readonly issues: ValidationIssue[];

	constructor(message: string, issues: ValidationIssue[]) {
		super(message);
		this.name = 'QuestionGenerationError';
		this.issues = issues;
	}

	get code(): string {
		return this.issues[0]?.code ?? 'question-generation-error';
	}
}

function issue(code: string, message: string, path?: string): ValidationIssue {
	return { code, message, ...(path ? { path } : {}) };
}

function defaultPredicateForKind(kind: GeneratorKind): DiscriminatePredicate {
	switch (kind) {
		case 'interval':
			return 'largest';
		case 'duration':
			return 'longest';
		case 'note':
		case 'frequency':
		case 'chord':
			return 'highest';
	}
}

function predicateMatchesKind(kind: GeneratorKind, predicate: DiscriminatePredicate): boolean {
	switch (kind) {
		case 'note':
		case 'frequency':
		case 'chord':
			return predicate === 'highest' || predicate === 'lowest';
		case 'interval':
			return predicate === 'largest' || predicate === 'smallest';
		case 'duration':
			return predicate === 'longest' || predicate === 'shortest';
	}
}

function isAscendingPredicate(predicate: DiscriminatePredicate): boolean {
	return predicate === 'highest' || predicate === 'largest' || predicate === 'longest';
}

function objectMetric(object: MusicalObject): number {
	switch (object.kind) {
		case 'note':
			return object.note.midi;
		case 'frequency':
			return object.frequencyHz;
		case 'interval':
			return object.second.midi - object.root.midi;
		case 'duration':
			return object.seconds;
		case 'chord':
			return object.chord.notes[0]?.midi ?? 0;
	}
}

/**
 * Returns every presented object that satisfies the ordering predicate among
 * the given candidates. Discriminate Questions are only valid when this list
 * has exactly one element.
 */
export function findDiscriminateMatches(
	objects: readonly MusicalObject[],
	predicate: DiscriminatePredicate
): MusicalObject[] {
	if (objects.length === 0) return [];
	const metrics = objects.map((object) => objectMetric(object));
	const ascending = isAscendingPredicate(predicate);
	const extreme = ascending ? Math.max(...metrics) : Math.min(...metrics);
	return objects.filter((_, index) => metrics[index] === extreme);
}

const MAX_DISCRIMINATE_CANDIDATES = 8;

function validateTemplateRepresentations(
	representations: Representation[] | undefined,
	issues: ValidationIssue[]
): void {
	if (!Array.isArray(representations) || representations.length === 0) {
		issues.push(
			issue(
				'invalid-representation-list',
				'A Question template must allow at least one representation',
				'representations'
			)
		);
		return;
	}
	const seen = new Set<string>();
	for (const representation of representations) {
		if (typeof representation !== 'string' || !isCanonicalRepresentation(representation)) {
			issues.push(
				issue(
					'invalid-representation',
					`Unknown representation ${String(representation)}`,
					'representations'
				)
			);
			continue;
		}
		const normalized = normalizeRepresentation(representation);
		if (seen.has(normalized)) {
			issues.push(
				issue(
					'duplicate-representation',
					`Representation ${String(representation)} is listed more than once`,
					'representations'
				)
			);
		}
		seen.add(normalized);
	}
}

function validateTemplateAnswerControls(
	answerControls: AnswerControlId[] | undefined,
	representations: CanonicalRepresentation[],
	issues: ValidationIssue[]
): void {
	if (!Array.isArray(answerControls) || answerControls.length === 0) {
		issues.push(
			issue(
				'invalid-answer-control-list',
				'A Question template must allow at least one Answer control',
				'answerControls'
			)
		);
		return;
	}
	for (const control of answerControls) {
		if (!isAnswerControlId(control)) {
			issues.push(
				issue(
					'invalid-answer-control',
					`Unknown Answer control ${String(control)}`,
					'answerControls'
				)
			);
			continue;
		}
		if (
			representations.length > 0 &&
			!representations.some((representation) => isAnswerControlCompatible(control, representation))
		) {
			issues.push(
				issue(
					'incompatible-answer-control-representation',
					`Answer control ${control} has no compatible representation in the template`,
					'answerControls'
				)
			);
		}
	}
}

function coherentRepresentations(template: {
	perception: Perception;
	production: Production;
	representations: Representation[];
	answerControls: AnswerControlId[];
}): CanonicalRepresentation[] {
	const normalized = normalizeRepresentationList(template.representations);
	return normalized.filter((representation) => {
		if (template.production === 'write' && representation !== 'staff') return false;
		if (template.perception === 'read' && representation === 'audio') return false;
		return template.answerControls.some((control) =>
			isAnswerControlCompatible(control, representation)
		);
	});
}

function selectDiscriminateSet(
	objects: readonly MusicalObject[],
	predicate: DiscriminatePredicate,
	candidateCount: number,
	random?: SeededRandom
): { target: MusicalObject; candidates: MusicalObject[] } | undefined {
	const unique = new Map<string, MusicalObject>();
	for (const object of objects) {
		if (!unique.has(object.id)) unique.set(object.id, object);
	}
	const pool = [...unique.values()];
	if (pool.length < candidateCount) return undefined;
	const metrics = new Map(pool.map((object) => [object.id, objectMetric(object)]));
	const ascending = isAscendingPredicate(predicate);
	const extreme = ascending
		? Math.max(...pool.map((object) => metrics.get(object.id)!))
		: Math.min(...pool.map((object) => metrics.get(object.id)!));
	const targetPool = pool.filter((object) => metrics.get(object.id) === extreme);
	const distractors = pool.filter((object) =>
		ascending ? metrics.get(object.id)! < extreme : metrics.get(object.id)! > extreme
	);
	if (targetPool.length === 0 || distractors.length < candidateCount - 1) return undefined;

	const pickIndex = (length: number): number => (random ? Math.floor(random() * length) : 0);
	const target = targetPool[pickIndex(targetPool.length)];
	const remaining = [...distractors];
	const chosen: MusicalObject[] = [];
	for (let index = 0; index < candidateCount - 1; index += 1) {
		const swapIndex = index + pickIndex(remaining.length - index);
		const item = remaining[swapIndex];
		remaining[swapIndex] = remaining[index];
		remaining[index] = item;
		chosen.push(item);
	}
	const candidates = [target, ...chosen];
	if (random) {
		for (let index = candidates.length - 1; index > 0; index -= 1) {
			const swapIndex = Math.floor(random() * (index + 1));
			const item = candidates[index];
			candidates[index] = candidates[swapIndex];
			candidates[swapIndex] = item;
		}
	}
	return { target, candidates };
}

export function validateQuestionTemplate(template: QuestionTemplate): ValidationIssue[] {
	const issues: ValidationIssue[] = [];
	if (!template || typeof template !== 'object') {
		return [issue('invalid-question-template', 'Question template must be an object')];
	}
	if (typeof template.id !== 'string' || template.id.trim().length === 0) {
		issues.push(issue('invalid-template-id', 'Question template must have an id', 'id'));
	}
	if (!template.generator || typeof template.generator !== 'object') {
		issues.push(
			issue('invalid-generator-kind', 'Question template must declare a generator', 'generator')
		);
	} else {
		for (const generatorIssue of validateGenerator(template.generator)) {
			issues.push({ ...generatorIssue, path: `generator.${generatorIssue.path ?? ''}` });
		}
	}
	if (!isQuestionFormat(template.format)) {
		issues.push(
			issue(
				'invalid-question-format',
				`Unknown Question format ${String(template.format)}`,
				'format'
			)
		);
	}
	if (!isPerception(template.perception)) {
		issues.push(
			issue('invalid-perception', `Unknown perception ${String(template.perception)}`, 'perception')
		);
	}
	if (!isProduction(template.production)) {
		issues.push(
			issue('invalid-production', `Unknown production ${String(template.production)}`, 'production')
		);
	}
	if (!isQuestionDifficulty(template.difficulty)) {
		issues.push(
			issue('invalid-difficulty', `Unknown difficulty ${String(template.difficulty)}`, 'difficulty')
		);
	}
	if (isQuestionFormat(template.format) && isProduction(template.production)) {
		if ((template.format === 'discriminate') !== (template.production === 'designate')) {
			issues.push(
				issue(
					'incoherent-classification',
					`Format ${template.format} cannot be combined with production ${template.production}`,
					'production'
				)
			);
		}
	}
	if (template.layer !== undefined && !isLayer(template.layer)) {
		issues.push(issue('invalid-layer', `Unknown layer ${String(template.layer)}`, 'layer'));
	}
	if (template.tradition !== undefined) {
		if (typeof template.tradition !== 'string' || template.tradition.trim().length === 0) {
			issues.push(issue('invalid-tradition', 'Tradition must be a non-empty string', 'tradition'));
		} else if ((template.layer ?? 'cultural') !== 'cultural') {
			issues.push(
				issue(
					'tradition-requires-cultural-layer',
					'A tradition requires the cultural layer',
					'tradition'
				)
			);
		}
	}

	validateTemplateRepresentations(template.representations, issues);
	const normalizedRepresentations = Array.isArray(template.representations)
		? normalizeRepresentationList(template.representations)
		: [];
	validateTemplateAnswerControls(template.answerControls, normalizedRepresentations, issues);

	if (
		isPerception(template.perception) &&
		isProduction(template.production) &&
		Array.isArray(template.representations) &&
		Array.isArray(template.answerControls) &&
		normalizedRepresentations.length > 0
	) {
		if (template.production === 'write') {
			if (!normalizedRepresentations.includes('staff')) {
				issues.push(
					issue(
						'invalid-representation-combination',
						'Production write requires the staff representation',
						'representations'
					)
				);
			}
			if (normalizedRepresentations.some((representation) => representation !== 'staff')) {
				issues.push(
					issue(
						'invalid-representation-combination',
						'Production write only supports the staff representation',
						'representations'
					)
				);
			}
		}
		const coherent = coherentRepresentations({
			perception: template.perception,
			production: template.production,
			representations: template.representations,
			answerControls: template.answerControls.filter(isAnswerControlId)
		});
		if (coherent.length === 0 && issues.every((entry) => entry.path !== 'representations')) {
			issues.push(
				issue(
					'invalid-representation-combination',
					'No allowed representation is coherent with the perception, production and Answer control',
					'representations'
				)
			);
		}
	}

	if (
		isQuestionFormat(template.format) &&
		isProducerKind(template.generator) &&
		template.format === 'discriminate'
	) {
		const predicate =
			template.discriminate?.predicate ?? defaultPredicateForKind(template.generator.kind);
		const candidateCount = template.discriminate?.candidateCount ?? 3;
		if (
			!Number.isInteger(candidateCount) ||
			candidateCount < 2 ||
			candidateCount > MAX_DISCRIMINATE_CANDIDATES
		) {
			issues.push(
				issue(
					'invalid-discriminate-candidates',
					`Discriminate candidate count must be an integer between 2 and ${MAX_DISCRIMINATE_CANDIDATES}`,
					'discriminate.candidateCount'
				)
			);
		}
		if (
			!isDiscriminatePredicate(predicate) ||
			!predicateMatchesKind(template.generator.kind, predicate)
		) {
			issues.push(
				issue(
					'invalid-discriminate-predicate',
					`Predicate ${String(predicate)} does not apply to ${template.generator.kind} objects`,
					'discriminate.predicate'
				)
			);
		}
		if (
			issues.every(
				(entry) => entry.path !== 'generator' && !entry.path?.startsWith('generator.')
			) &&
			template.generator &&
			isDiscriminatePredicate(predicate) &&
			predicateMatchesKind(template.generator.kind, predicate) &&
			Number.isInteger(candidateCount) &&
			candidateCount >= 2
		) {
			const objects = enumerateGeneratorObjects(template.generator);
			if (objects.length > 0 && !selectDiscriminateSet(objects, predicate, candidateCount)) {
				issues.push(
					issue(
						'insufficient-discriminate-candidates',
						`Generator ${template.generator.kind} cannot supply ${candidateCount} candidates with a unique ${predicate} match`,
						'discriminate'
					)
				);
			}
		}
	} else if (
		isQuestionFormat(template.format) &&
		template.format !== 'discriminate' &&
		template.discriminate !== undefined
	) {
		issues.push(
			issue(
				'unexpected-discriminate-options',
				'Discriminate options are only valid for discriminate templates',
				'discriminate'
			)
		);
	}

	return issues;
}

function isProducerKind(generator: unknown): generator is GeneratorSpec {
	return (
		!!generator &&
		typeof generator === 'object' &&
		isGeneratorKind((generator as GeneratorSpec).kind)
	);
}

function natureOptions(objects: readonly MusicalObject[]): Array<{
	id: string;
	text: string;
	messageKey: string;
}> {
	const options: Array<{ id: string; text: string; messageKey: string }> = [];
	const seen = new Set<string>();
	for (const object of objects) {
		if (object.kind !== 'interval') continue;
		if (seen.has(object.natureId)) continue;
		seen.add(object.natureId);
		options.push({
			id: object.natureId,
			text: intervalNatureLabel(object.nature),
			messageKey: `interval_label_${object.natureId.replaceAll('-', '_')}`
		});
	}
	return options;
}

function durationOptions(objects: readonly MusicalObject[]): Array<{
	id: string;
	text: string;
	messageKey: string;
}> {
	const options: Array<{ id: string; text: string; messageKey: string }> = [];
	const seen = new Set<string>();
	const sources: RhythmValueSpec[] = [];
	for (const object of objects) {
		if (object.kind === 'duration') sources.push(object.value);
	}
	for (const spec of [...sources, ...RHYTHM_VALUE_LIBRARY]) {
		const id = rhythmValueId(spec);
		if (seen.has(id)) continue;
		seen.add(id);
		options.push({
			id,
			text: id,
			messageKey: rhythmValueMessageKey(spec)
		});
	}
	return options;
}

type FixedAnswer = {
	expectedAnswer: Question['expectedAnswer'];
	parameters: Record<string, unknown>;
	optionsCount?: number;
};

function fixPresentedObject(
	object: MusicalObject,
	objects: readonly MusicalObject[]
): MusicalObject {
	const alternative = objects.find((candidate) => candidate.id !== object.id);
	if (alternative) return alternative;
	switch (object.kind) {
		case 'note': {
			const note = createSpelledNote(
				object.note.letter,
				object.note.accidental === 0 ? 1 : 0,
				object.note.octave
			);
			return { ...object, id: note.id, note };
		}
		case 'interval': {
			const second = createSpelledNote(
				object.second.letter,
				object.second.accidental === 0 ? 1 : 0,
				object.second.octave
			);
			return { ...object, id: `${object.id}-altered`, second };
		}
		case 'chord': {
			const chord = {
				...object.chord,
				root: object.chord.root,
				inversion: object.chord.inversion
			};
			return { ...object, id: `${object.id}-altered`, chord };
		}
		case 'duration':
			return {
				...object,
				id: `${object.id}-altered`,
				seconds: object.seconds * 1.5,
				beats: object.beats * 1.5
			};
		case 'frequency':
			return {
				...object,
				id: `${object.frequencyHz * 1.5}Hz`,
				frequencyHz: object.frequencyHz * 1.5
			};
	}
}

function buildFixedAnswer(
	object: MusicalObject,
	format: QuestionFormat,
	objects: readonly MusicalObject[]
): FixedAnswer {
	const presented = format === 'fix' ? fixPresentedObject(object, objects) : object;
	const promptNotes =
		presented.kind === 'note'
			? [presented.note.id]
			: presented.kind === 'interval'
				? [presented.root.id, presented.second.id]
				: presented.kind === 'chord'
					? presented.chord.inversionNotes.map((note) => note.id)
					: undefined;

	switch (object.kind) {
		case 'note':
			return {
				expectedAnswer: {
					type: 'note',
					value: { name: object.note.letter, accidental: object.note.accidental }
				},
				parameters: {
					kind: 'note',
					allowAccidentals: true,
					allowNatural: true,
					promptNotes,
					presentedObject: format === 'fix' ? presented : undefined
				},
				optionsCount: undefined
			};
		case 'interval': {
			const options = natureOptions(objects);
			return {
				expectedAnswer: { type: 'choice', value: object.natureId },
				parameters: {
					kind: 'choice',
					options,
					promptNotes,
					intervalNature: object.natureId,
					presentedObject: format === 'fix' ? presented : undefined
				},
				optionsCount: options.length
			};
		}
		case 'chord':
			return {
				expectedAnswer: {
					type: 'chord',
					value: { root: object.chord.root, quality: object.chord.type }
				},
				parameters: {
					kind: 'chord',
					allowAccidentals: true,
					allowNatural: true,
					promptNotes,
					chordSymbol: object.chord.symbol,
					presentedObject: format === 'fix' ? presented : undefined
				},
				optionsCount: undefined
			};
		case 'duration': {
			const options = durationOptions(objects);
			return {
				expectedAnswer: { type: 'choice', value: rhythmValueId(object.value) },
				parameters: {
					kind: 'choice',
					options,
					durationValue: rhythmValueId(object.value),
					tempoBpm: object.tempoBpm,
					seconds: object.seconds,
					presentedObject: format === 'fix' ? presented : undefined
				},
				optionsCount: options.length
			};
		}
		case 'frequency': {
			const frequencies = objects
				.filter(
					(candidate): candidate is Extract<MusicalObject, { kind: 'frequency' }> =>
						candidate.kind === 'frequency'
				)
				.map((candidate) => candidate.frequencyHz);
			return {
				expectedAnswer: { type: 'number', value: object.frequencyHz },
				parameters: {
					kind: 'number',
					unit: 'Hz',
					...(frequencies.length > 0
						? { min: Math.min(...frequencies), max: Math.max(...frequencies) }
						: {}),
					presentedObject: format === 'fix' ? presented : undefined
				},
				optionsCount: undefined
			};
		}
	}
}

function questionIdFor(
	template: QuestionTemplate,
	object: MusicalObject,
	candidates: readonly MusicalObject[] | undefined,
	representation: CanonicalRepresentation,
	answerControl: AnswerControlId
): string {
	const parts = [template.id, template.format];
	if (candidates && candidates.length > 0) {
		parts.push(
			candidates
				.map((candidate) => musicalObjectKey(candidate))
				.sort()
				.join('~')
		);
	} else {
		parts.push(musicalObjectKey(object));
	}
	parts.push(representation, answerControl);
	return stableQuestionId('generated', ...parts);
}

function instantiateWithRandom(
	template: QuestionTemplate,
	random: SeededRandom,
	topicId?: string
): Question {
	const objects = enumerateGeneratorObjects(template.generator);
	const coherent = coherentRepresentations(template);
	if (coherent.length === 0) {
		throw new QuestionGenerationError('No coherent representation for template', [
			issue(
				'invalid-representation-combination',
				'No allowed representation is coherent with the template',
				'representations'
			)
		]);
	}
	const representation = coherent[Math.floor(random() * coherent.length)];
	const controls = template.answerControls.filter((control) =>
		isAnswerControlCompatible(control, representation)
	);
	const answerControl = controls[Math.floor(random() * controls.length)];

	let object: MusicalObject;
	let candidates: MusicalObject[] | undefined;
	let presented: MusicalObject | undefined;
	let predicate: DiscriminatePredicate | undefined;

	if (template.format === 'discriminate') {
		predicate =
			template.discriminate?.predicate ?? defaultPredicateForKind(template.generator.kind);
		const candidateCount = template.discriminate?.candidateCount ?? 3;
		const selected = selectDiscriminateSet(objects, predicate, candidateCount, random);
		if (!selected) {
			throw new QuestionGenerationError(
				'Generator cannot supply enough candidates with a unique discriminate match',
				[
					issue(
						'insufficient-discriminate-candidates',
						`Generator ${template.generator.kind} cannot supply ${candidateCount} candidates with a unique ${predicate} match`,
						'discriminate'
					)
				]
			);
		}
		object = selected.target;
		candidates = selected.candidates;
	} else {
		object = objects[Math.floor(random() * objects.length)]!;
	}

	const typeLabel: QuestionTypeLabel = {
		object: template.generator.kind,
		perception: template.perception,
		production: template.production,
		format: template.format
	};

	let expectedAnswer: Question['expectedAnswer'];
	let parameters: Record<string, unknown>;
	if (template.format === 'discriminate' && candidates) {
		presented = undefined;
		expectedAnswer = { type: 'choice', value: object.id };
		parameters = {
			kind: 'choice',
			predicate,
			options: candidates.map((candidate) => ({
				id: candidate.id,
				text: musicalObjectDisplay(candidate)
			}))
		};
	} else {
		const fixed = buildFixedAnswer(object, template.format, objects);
		if (
			fixed.optionsCount !== undefined &&
			fixed.optionsCount < 2 &&
			fixed.expectedAnswer.type === 'choice'
		) {
			throw new QuestionGenerationError('Generator does not provide enough answer options', [
				issue(
					'insufficient-answer-options',
					`Generator ${template.generator.kind} does not provide at least two distinct answers`,
					'answerControls'
				)
			]);
		}
		expectedAnswer = fixed.expectedAnswer;
		parameters = { ...fixed.parameters };
		const maybePresented = parameters.presentedObject as MusicalObject | undefined;
		if (maybePresented) presented = maybePresented;
		delete parameters.presentedObject;
	}

	const id = questionIdFor(template, object, candidates, representation, answerControl);
	const question: Question = {
		id,
		topicId: topicId ?? template.topicId ?? 'custom',
		layer: template.layer ?? 'cultural',
		...(template.tradition ? { tradition: template.tradition } : {}),
		perception: template.perception,
		production: template.production,
		format: template.format,
		statement: { messageKey: `generated_prompt_${template.format}` },
		expectedAnswer,
		representations: [representation],
		answerControl,
		difficulty: template.difficulty,
		typeLabel,
		generated: {
			templateId: template.id,
			object,
			...(presented ? { presented } : {}),
			...(candidates ? { candidates } : {}),
			...(predicate ? { predicate } : {})
		},
		...(template.hint ? { hint: template.hint } : {}),
		parameters
	};
	return question;
}

function assertValidTemplate(template: QuestionTemplate): void {
	const issues = validateQuestionTemplate(template);
	if (issues.length > 0) {
		throw new QuestionGenerationError(
			`Invalid Question template: ${issues.map((entry) => entry.message).join('; ')}`,
			issues
		);
	}
}

export function instantiateQuestion(
	template: QuestionTemplate,
	options: InstantiateQuestionOptions = {}
): Question {
	assertValidTemplate(template);
	const seed = options.seed ?? 0;
	const index = options.index ?? 0;
	const random = createSeededRandom(seed + index * 104729);
	return instantiateWithRandom(template, random, options.topicId);
}

export function generateQuestions(
	template: QuestionTemplate,
	options: GenerateQuestionsOptions = {}
): Question[] {
	assertValidTemplate(template);
	const seed = options.seed ?? 0;
	const count = options.count ?? 1;
	if (!Number.isInteger(count) || count < 0) {
		throw new QuestionGenerationError('Question count must be a non-negative integer', [
			issue('invalid-question-count', 'Question count must be a non-negative integer', 'count')
		]);
	}
	const random = createSeededRandom(seed);
	const questions: Question[] = [];
	for (let index = 0; index < count; index += 1) {
		questions.push(instantiateWithRandom(template, random, options.topicId));
	}
	return questions;
}
