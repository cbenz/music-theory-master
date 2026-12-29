import {
	isAnswerControlCompatible,
	isAnswerControlId,
	type AnswerControlId
} from './answer-controls';
import {
	isDictationAnswerMode,
	isDictationTiming,
	isLayer,
	isPerception,
	validateRepresentationList,
	isProduction,
	isQuestionDifficulty,
	isQuestionFormat,
	type DictationAnswerMode,
	type DictationTiming,
	type Hint,
	type Perception,
	type Production,
	type Question,
	type QuestionDifficulty,
	type QuestionFormat,
	type QuestionTypeLabel
} from './catalog';
import { parseChordRoot } from './chords';
import { answerControlSupportsFormat, validateQuestionAnswerShape } from './answer-shapes';
import {
	getAllowedAnswerControls,
	getAllowedDiscriminatePredicates,
	getAllowedQuestionFormats,
	getDefaultDiscriminatePredicate,
	getObjectProperties
} from './object-properties';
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
	type MusicalObject,
	type NoteDictationGeneratorConstraints,
	type TappedRhythmDictationGeneratorConstraints,
	type WrittenRhythmDictationGeneratorConstraints
} from './object-generators';
import { stableQuestionId } from './questions';
import { createSeededRandom, type SeededRandom } from './random';
import {
	LONG_RHYTHM_DICTATION_COUNT_IN_BEATS,
	LONG_RHYTHM_DICTATION_MEASURES,
	LONG_RHYTHM_DICTATION_TEMPO,
	LONG_RHYTHM_DICTATION_TOLERANCE_BEATS,
	TAPPED_RHYTHM_DICTATION_TEMPO,
	TAPPED_RHYTHM_DICTATION_TOLERANCE_BEATS,
	WRITTEN_RHYTHM_DICTATION_TEMPO,
	generateLongRhythmDictationObject,
	generateNoteDictationObject,
	generateTappedRhythmDictationObject,
	generateWrittenRhythmDictationObject,
	longRhythmDictationSegmentMeasures,
	resolveLongRhythmTimeSignature,
	resolveNoteDictationProfile,
	resolveWrittenRhythmDictationProfile,
	rhythmOnsetsFromValues,
	validateLongRhythmDictationDifficultyConstraints,
	validateNoteDictationDifficultyConstraints,
	validateTappedRhythmDictationDifficultyConstraints,
	validateWrittenRhythmDictationDifficultyConstraints
} from './dictation';
import {
	isRepresentation,
	normalizeRepresentation,
	normalizeRepresentationList
} from './representations';
import {
	RHYTHM_VALUE_LIBRARY,
	rhythmValueBeats,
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
	/** Surface that presents the prompt when it differs from the answer surface. */
	promptRepresentation?: Representation;
	/** Whether a visual dictation prompt also plays audio. */
	promptAudio?: boolean;
	/** Dictation answer mode: written surface or tapped onsets. */
	answerMode?: DictationAnswerMode;
	/** Dictation timing: live while the prompt plays or from memory after it. */
	timing?: DictationTiming;
	/** Optional message key overriding the generated statement prompt. */
	promptKey?: string;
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

function defaultPredicateForKind(kind: GeneratorKind): DiscriminatePredicate | undefined {
	return getDefaultDiscriminatePredicate(kind);
}

function predicateMatchesKind(kind: GeneratorKind, predicate: DiscriminatePredicate): boolean {
	return getAllowedDiscriminatePredicates(kind).includes(predicate);
}

function isDictationKind(kind: GeneratorKind): boolean {
	return (
		kind === 'note-dictation' ||
		kind === 'written-rhythm-dictation' ||
		kind === 'tapped-rhythm-dictation' ||
		kind === 'long-rhythm-dictation'
	);
}

function isRhythmDictationKind(kind: GeneratorKind): boolean {
	return (
		kind === 'written-rhythm-dictation' ||
		kind === 'tapped-rhythm-dictation' ||
		kind === 'long-rhythm-dictation'
	);
}

function templateDictationAnswerMode(
	template: Pick<QuestionTemplate, 'generator' | 'answerControls' | 'answerMode'>
): DictationAnswerMode | undefined {
	if (template.answerMode !== undefined) {
		return isDictationAnswerMode(template.answerMode) ? template.answerMode : undefined;
	}
	const controls = Array.isArray(template.answerControls) ? template.answerControls : [];
	if (controls.includes('long-rhythm-dictation')) return 'tapped';
	if (controls.includes('tapped-rhythm-dictation')) return 'tapped';
	if (controls.includes('written-rhythm-dictation')) return 'written';
	const kind = isProducerKind(template.generator) ? template.generator.kind : undefined;
	if (kind === 'tapped-rhythm-dictation' || kind === 'long-rhythm-dictation') return 'tapped';
	if (kind === 'written-rhythm-dictation' || kind === 'note-dictation') return 'written';
	return undefined;
}

function isComparableKind(kind: GeneratorKind): boolean {
	return getObjectProperties(kind).comparable !== null;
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
		case 'note-dictation':
			return object.notes[0]?.midi ?? 0;
		case 'written-rhythm-dictation':
		case 'tapped-rhythm-dictation':
		case 'long-rhythm-dictation':
			return object.beats;
	}
}

function extremeMetric(
	objects: readonly MusicalObject[],
	predicate: DiscriminatePredicate
): { metrics: number[]; ascending: boolean; extreme: number } {
	const metrics = objects.map((object) => objectMetric(object));
	const ascending = isAscendingPredicate(predicate);
	const extreme = ascending ? Math.max(...metrics) : Math.min(...metrics);
	return { metrics, ascending, extreme };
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
	const { metrics, extreme } = extremeMetric(objects, predicate);
	return objects.filter((_, index) => metrics[index] === extreme);
}

const MAX_DISCRIMINATE_CANDIDATES = 8;

function validateTemplateAnswerControls(
	generator: GeneratorSpec | undefined,
	answerControls: AnswerControlId[] | undefined,
	representations: CanonicalRepresentation[],
	format: QuestionFormat | undefined,
	issues: ValidationIssue[]
): void {
	const allowedControls = isProducerKind(generator)
		? getAllowedAnswerControls(generator.kind)
		: undefined;
	if (!Array.isArray(answerControls)) {
		issues.push(
			issue(
				'invalid-answer-control-list',
				'A Question template must declare its Answer controls',
				'answerControls'
			)
		);
		return;
	}
	if (answerControls.length === 0) {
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
		const crossRhythmControl =
			generator?.kind === 'written-rhythm-dictation' && control === 'tapped-rhythm-dictation';
		if (allowedControls && !allowedControls.includes(control) && !crossRhythmControl) {
			issues.push(
				issue(
					'incompatible-answer-control',
					`Answer control ${control} does not apply to ${generator?.kind} objects`,
					'answerControls'
				)
			);
		}
		if (
			isProducerKind(generator) &&
			isQuestionFormat(format) &&
			!answerControlSupportsFormat(control, generator.kind, format)
		) {
			issues.push(
				issue(
					'incompatible-answer-control',
					`Answer control ${control} cannot carry a ${format} answer for ${generator.kind} objects`,
					'answerControls'
				)
			);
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
	const { metrics, ascending, extreme } = extremeMetric(pool, predicate);
	const metricAt = (index: number) => metrics[index];
	const targetPool = pool.filter((_, index) => metricAt(index) === extreme);
	const distractors = pool.filter((_, index) =>
		ascending ? metricAt(index) < extreme : metricAt(index) > extreme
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
	const isDictationTemplate =
		isProducerKind(template.generator) && isDictationKind(template.generator.kind);
	const resolvedAnswerMode = isDictationTemplate
		? templateDictationAnswerMode(template)
		: undefined;
	if (isDictationTemplate && template.generator) {
		const kind = template.generator.kind;
		const isNote = kind === 'note-dictation';
		const effectiveAnswerMode: DictationAnswerMode =
			resolvedAnswerMode ??
			(kind === 'tapped-rhythm-dictation' || kind === 'long-rhythm-dictation'
				? 'tapped'
				: 'written');
		const label =
			kind === 'long-rhythm-dictation'
				? 'Long segmented rhythm dictation'
				: effectiveAnswerMode === 'tapped'
					? 'Tapped rhythm dictation'
					: isNote
						? 'Note dictation'
						: 'Written rhythm dictation';
		if (template.answerMode !== undefined && !isDictationAnswerMode(template.answerMode)) {
			issues.push(
				issue(
					'invalid-dictation-answer-mode',
					`Unknown dictation answer mode ${String(template.answerMode)}`,
					'answerMode'
				)
			);
		}
		if (template.timing !== undefined && !isDictationTiming(template.timing)) {
			issues.push(
				issue(
					'invalid-dictation-timing',
					`Unknown dictation timing ${String(template.timing)}`,
					'timing'
				)
			);
		}
		const effectiveTiming: DictationTiming = isDictationTiming(template.timing)
			? template.timing
			: 'live';
		if (isNote && effectiveAnswerMode !== 'written') {
			issues.push(
				issue(
					'incoherent-classification',
					'Note dictation only supports written answer mode',
					'answerMode'
				)
			);
		}
		if (kind === 'long-rhythm-dictation' && effectiveAnswerMode !== 'tapped') {
			issues.push(
				issue(
					'incoherent-classification',
					'Long segmented rhythm dictation only supports tapped answer mode',
					'answerMode'
				)
			);
		}
		const controls = Array.isArray(template.answerControls) ? template.answerControls : [];
		if (isRhythmDictationKind(kind)) {
			if (
				effectiveAnswerMode === 'tapped' &&
				controls.includes('written-rhythm-dictation') &&
				!controls.includes('tapped-rhythm-dictation')
			) {
				issues.push(
					issue(
						'incoherent-classification',
						'Tapped rhythm dictation requires the tapped-rhythm-dictation Answer control',
						'answerControls'
					)
				);
			}
			if (
				effectiveAnswerMode === 'written' &&
				controls.includes('tapped-rhythm-dictation') &&
				!controls.includes('written-rhythm-dictation')
			) {
				issues.push(
					issue(
						'incoherent-classification',
						'Written rhythm dictation requires the written-rhythm-dictation Answer control',
						'answerControls'
					)
				);
			}
		}
		const isTappedRhythm =
			kind === 'tapped-rhythm-dictation' ||
			(kind === 'long-rhythm-dictation' && effectiveAnswerMode === 'tapped') ||
			(kind === 'written-rhythm-dictation' && effectiveAnswerMode === 'tapped');
		const isLongRhythm = kind === 'long-rhythm-dictation';
		if (template.promptAudio !== undefined && typeof template.promptAudio !== 'boolean') {
			issues.push(
				issue(
					'invalid-dictation-prompt-audio',
					`Dictation prompt audio must be a boolean, got ${String(template.promptAudio)}`,
					'promptAudio'
				)
			);
		}
		let normalizedPrompt: CanonicalRepresentation | undefined;
		if (template.promptRepresentation === undefined) {
			issues.push(
				issue(
					'missing-prompt-representation',
					`${label} templates must declare a prompt representation`,
					'promptRepresentation'
				)
			);
		} else if (!isRepresentation(template.promptRepresentation)) {
			issues.push(
				issue(
					'invalid-prompt-representation',
					`Unknown prompt representation ${String(template.promptRepresentation)}`,
					'promptRepresentation'
				)
			);
		} else {
			normalizedPrompt = normalizeRepresentation(template.promptRepresentation);
			const allowedTappedPrompts: readonly CanonicalRepresentation[] = isLongRhythm
				? ['audio', 'staff']
				: ['audio', 'staff', 'piano-roll'];
			if (isTappedRhythm) {
				if (!allowedTappedPrompts.includes(normalizedPrompt)) {
					issues.push(
						issue(
							'incompatible-prompt-representation',
							`${label} prompt must be ${isLongRhythm ? 'audio or staff' : 'audio, staff or piano-roll'}`,
							'promptRepresentation'
						)
					);
				}
				if (normalizedPrompt === 'audio' && template.promptAudio === false) {
					issues.push(
						issue(
							'incompatible-prompt-audio',
							'An audio prompt representation cannot be silent',
							'promptAudio'
						)
					);
				}
			} else if (normalizedPrompt !== 'audio') {
				issues.push(
					issue(
						'incompatible-prompt-representation',
						`${label} must use the audio prompt representation`,
						'promptRepresentation'
					)
				);
			}
		}
		if (isRhythmDictationKind(kind) && effectiveTiming === 'memory') {
			if (isTappedRhythm && !isLongRhythm) {
				const promptHasAudio = normalizedPrompt === 'audio' || template.promptAudio === true;
				if (normalizedPrompt && !promptHasAudio) {
					issues.push(
						issue(
							'memory-requires-audio',
							'Memory dictation timing requires audio, either an audio prompt or optional audio on a visual prompt',
							'timing'
						)
					);
				}
			} else {
				issues.push(
					issue(
						'unsupported-dictation-timing',
						'Memory dictation timing is not supported in this slice',
						'timing'
					)
				);
			}
		}
		if (template.perception !== 'hear') {
			issues.push(
				issue('incoherent-classification', `${label} requires hear perception`, 'perception')
			);
		}
		if (template.production !== 'play') {
			issues.push(
				issue('incoherent-classification', `${label} requires play production`, 'production')
			);
		}
		if (template.format !== 'construct') {
			issues.push(
				issue('incoherent-classification', `${label} requires construct format`, 'format')
			);
		}
		if (isQuestionDifficulty(template.difficulty)) {
			const constraintIssues = isNote
				? validateNoteDictationDifficultyConstraints(
						template.generator.constraints as NoteDictationGeneratorConstraints | undefined,
						template.difficulty
					)
				: kind === 'long-rhythm-dictation'
					? validateLongRhythmDictationDifficultyConstraints(
							template.generator.constraints,
							template.difficulty
						)
					: effectiveAnswerMode === 'tapped'
						? validateTappedRhythmDictationDifficultyConstraints(
								template.generator.constraints as
									TappedRhythmDictationGeneratorConstraints | undefined,
								template.difficulty
							)
						: validateWrittenRhythmDictationDifficultyConstraints(
								template.generator.constraints as
									WrittenRhythmDictationGeneratorConstraints | undefined,
								template.difficulty
							);
			for (const constraintIssue of constraintIssues) {
				issues.push({
					...constraintIssue,
					path: `generator.${constraintIssue.path ?? 'constraints'}`
				});
			}
		}
	} else if (template.promptRepresentation !== undefined) {
		if (!isRepresentation(template.promptRepresentation)) {
			issues.push(
				issue(
					'invalid-prompt-representation',
					`Unknown prompt representation ${String(template.promptRepresentation)}`,
					'promptRepresentation'
				)
			);
		} else {
			issues.push(
				issue(
					'unexpected-prompt-representation',
					'Only dictation templates may declare a distinct prompt representation',
					'promptRepresentation'
				)
			);
		}
	}
	if (!isDictationTemplate) {
		if (template.answerMode !== undefined) {
			issues.push(
				issue(
					'unexpected-dictation-axis',
					'Only dictation templates may declare an answer mode',
					'answerMode'
				)
			);
		}
		if (template.timing !== undefined) {
			issues.push(
				issue(
					'unexpected-dictation-axis',
					'Only dictation templates may declare a timing',
					'timing'
				)
			);
		}
		if (template.promptAudio !== undefined) {
			issues.push(
				issue(
					'unexpected-dictation-axis',
					'Only dictation templates may declare prompt audio',
					'promptAudio'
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

	validateRepresentationList(template.representations, 'Question template', 'template', issues);
	const normalizedRepresentations = Array.isArray(template.representations)
		? normalizeRepresentationList(template.representations)
		: [];
	validateTemplateAnswerControls(
		template.generator,
		template.answerControls,
		normalizedRepresentations,
		isQuestionFormat(template.format) ? template.format : undefined,
		issues
	);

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
		if (isProducerKind(template.generator) && isDictationKind(template.generator.kind)) {
			const tapped = resolvedAnswerMode === 'tapped';
			if (tapped) {
				const allowedPrompts: readonly CanonicalRepresentation[] = ['audio', 'staff', 'piano-roll'];
				const normalizedPrompt =
					template.promptRepresentation && isRepresentation(template.promptRepresentation)
						? normalizeRepresentation(template.promptRepresentation)
						: undefined;
				const expectedRepresentation =
					normalizedPrompt && allowedPrompts.includes(normalizedPrompt)
						? normalizedPrompt
						: 'audio';
				if (!(
					normalizedRepresentations.length === 1 &&
					normalizedRepresentations[0] === expectedRepresentation
				)) {
					issues.push(
						issue(
							'incompatible-representation-combination',
							'Tapped rhythm dictation representations must match the prompt representation',
							'representations'
						)
					);
				}
			} else if (!(
				normalizedRepresentations.length === 1 && normalizedRepresentations[0] === 'piano-roll'
			)) {
				issues.push(
					issue(
						'invalid-representation-combination',
						`${template.generator.kind === 'note-dictation' ? 'Note' : 'Written rhythm'} dictation answers use the piano-roll representation only`,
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

	if (isQuestionFormat(template.format) && isProducerKind(template.generator)) {
		const allowedFormats = getAllowedQuestionFormats(template.generator.kind);
		if (!allowedFormats.includes(template.format)) {
			issues.push(
				issue(
					'incompatible-question-format',
					`Format ${template.format} does not apply to ${template.generator.kind} objects`,
					'format'
				)
			);
		}
	}

	if (
		isQuestionFormat(template.format) &&
		isProducerKind(template.generator) &&
		template.format === 'discriminate'
	) {
		const comparable = isComparableKind(template.generator.kind);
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
			!comparable ||
			!isDiscriminatePredicate(predicate) ||
			!predicateMatchesKind(template.generator.kind, predicate)
		) {
			issues.push(
				issue(
					'invalid-discriminate-predicate',
					comparable
						? `Predicate ${String(predicate)} does not apply to ${template.generator.kind} objects`
						: `${template.generator.kind} objects are not comparable`,
					'discriminate.predicate'
				)
			);
		}
		if (
			issues.every(
				(entry) => entry.path !== 'generator' && !entry.path?.startsWith('generator.')
			) &&
			template.generator &&
			comparable &&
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
		case 'note-dictation':
			return object;
		case 'written-rhythm-dictation':
		case 'tapped-rhythm-dictation':
		case 'long-rhythm-dictation':
			return object;
	}
}

function buildFixedAnswer(
	object: MusicalObject,
	format: QuestionFormat,
	objects: readonly MusicalObject[],
	dictationOptions: { answerMode?: DictationAnswerMode; timing?: DictationTiming } = {}
): FixedAnswer {
	const presented = format === 'fix' ? fixPresentedObject(object, objects) : object;
	const hasAccidental = objects.some((candidate) => {
		if (candidate.kind === 'note') return candidate.note.accidental !== 0;
		if (candidate.kind === 'chord') {
			return (parseChordRoot(candidate.chord.root)?.accidental ?? 0) !== 0;
		}
		return false;
	});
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
					allowAccidentals: hasAccidental,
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
					allowAccidentals: hasAccidental,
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
		case 'note-dictation':
			return {
				expectedAnswer: {
					type: 'note-dictation',
					value: object.notes.map((note) => note.id)
				},
				parameters: {
					kind: 'note-dictation',
					noteCount: object.notes.length,
					presentedObject: format === 'fix' ? presented : undefined
				},
				optionsCount: undefined
			};
		case 'long-rhythm-dictation': {
			const onsets = rhythmOnsetsFromValues(object.values);
			return {
				expectedAnswer: {
					type: 'long-rhythm-dictation',
					value: onsets
				},
				parameters: {
					kind: 'long-rhythm-dictation',
					beats: object.beats,
					measures: object.measures,
					measureCapacityBeats: object.measureCapacityBeats,
					segmentMeasures: object.segmentMeasures,
					segmentCount: object.segments.length,
					timeSignature: object.timeSignature,
					tempoBpm: LONG_RHYTHM_DICTATION_TEMPO,
					toleranceBeats: LONG_RHYTHM_DICTATION_TOLERANCE_BEATS,
					countInBeats: LONG_RHYTHM_DICTATION_COUNT_IN_BEATS,
					valueCount: object.values.length,
					onsetCount: onsets.length,
					answerMode: 'tapped',
					timing: dictationOptions.timing ?? 'live',
					presentedObject: format === 'fix' ? presented : undefined
				},
				optionsCount: undefined
			};
		}
		case 'written-rhythm-dictation':
		case 'tapped-rhythm-dictation': {
			const tapped =
				dictationOptions.answerMode === 'tapped' || object.kind === 'tapped-rhythm-dictation';
			if (tapped) {
				const onsets = rhythmOnsetsFromValues(object.values);
				return {
					expectedAnswer: {
						type: 'tapped-rhythm-dictation',
						value: onsets
					},
					parameters: {
						kind: 'tapped-rhythm-dictation',
						beats: object.beats,
						tempoBpm: TAPPED_RHYTHM_DICTATION_TEMPO,
						toleranceBeats: TAPPED_RHYTHM_DICTATION_TOLERANCE_BEATS,
						valueCount: object.values.length,
						onsetCount: onsets.length,
						answerMode: 'tapped',
						timing: dictationOptions.timing ?? 'live',
						presentedObject: format === 'fix' ? presented : undefined
					},
					optionsCount: undefined
				};
			}
			let start = 0;
			const events = object.values.map((value) => {
				const duration = rhythmValueBeats(value);
				const event = { start, duration };
				start += duration;
				return event;
			});
			return {
				expectedAnswer: {
					type: 'written-rhythm-dictation',
					value: events
				},
				parameters: {
					kind: 'written-rhythm-dictation',
					beats: object.beats,
					tempoBpm: WRITTEN_RHYTHM_DICTATION_TEMPO,
					answerMode: 'written',
					valueCount: object.values.length,
					presentedObject: format === 'fix' ? presented : undefined
				},
				optionsCount: undefined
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
	answerControl: AnswerControlId | undefined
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
	parts.push(representation);
	if (answerControl) parts.push(answerControl);
	return stableQuestionId('generated', ...parts);
}

function instantiateWithRandom(
	template: QuestionTemplate,
	random: SeededRandom,
	topicId?: string
): Question {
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
	const allowedControls = getAllowedAnswerControls(template.generator.kind);
	const controls = template.answerControls.filter(
		(control) =>
			isAnswerControlId(control) &&
			(allowedControls.includes(control) ||
				(template.generator.kind === 'written-rhythm-dictation' &&
					control === 'tapped-rhythm-dictation')) &&
			answerControlSupportsFormat(control, template.generator.kind, template.format) &&
			isAnswerControlCompatible(control, representation)
	);
	const answerControl =
		controls.length > 0 ? controls[Math.floor(random() * controls.length)] : undefined;

	const objects =
		template.generator.kind === 'note-dictation'
			? [generateNoteDictationObject(template.generator.constraints, template.difficulty, random)]
			: template.generator.kind === 'written-rhythm-dictation'
				? [
						generateWrittenRhythmDictationObject(
							template.generator.constraints,
							template.difficulty,
							random
						)
					]
				: template.generator.kind === 'tapped-rhythm-dictation'
					? [
							generateTappedRhythmDictationObject(
								template.generator.constraints,
								template.difficulty,
								random
							)
						]
					: template.generator.kind === 'long-rhythm-dictation'
						? [
								generateLongRhythmDictationObject(
									template.generator.constraints,
									template.difficulty,
									random
								)
							]
						: enumerateGeneratorObjects(template.generator);

	let object: MusicalObject;
	let candidates: MusicalObject[] | undefined;
	let presented: MusicalObject | undefined;
	let predicate: DiscriminatePredicate | undefined;

	if (template.format === 'discriminate') {
		const kindPredicate = defaultPredicateForKind(template.generator.kind);
		if (!kindPredicate) {
			throw new QuestionGenerationError(`${template.generator.kind} objects are not comparable`, [
				issue(
					'invalid-discriminate-predicate',
					`${template.generator.kind} objects are not comparable`,
					'discriminate.predicate'
				)
			]);
		}
		predicate = template.discriminate?.predicate ?? kindPredicate;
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

	const dictationAnswerMode = isDictationKind(template.generator.kind)
		? templateDictationAnswerMode(template)
		: undefined;
	const effectiveAnswerMode: DictationAnswerMode | undefined =
		dictationAnswerMode ??
		(template.generator.kind === 'tapped-rhythm-dictation' ||
		template.generator.kind === 'long-rhythm-dictation'
			? 'tapped'
			: undefined);
	const effectiveTiming: DictationTiming | undefined = isDictationTiming(template.timing)
		? template.timing
		: undefined;
	const typeObject: GeneratorKind =
		template.generator.kind === 'written-rhythm-dictation' && effectiveAnswerMode === 'tapped'
			? 'tapped-rhythm-dictation'
			: template.generator.kind;
	const typeLabel: QuestionTypeLabel = {
		object: typeObject,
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
		const fixed = buildFixedAnswer(object, template.format, objects, {
			answerMode: effectiveAnswerMode,
			timing: effectiveTiming
		});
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
		if (template.generator.kind === 'note-dictation') {
			const profile = resolveNoteDictationProfile(
				template.generator.constraints,
				template.difficulty
			);
			parameters.startOctave = profile.startOctave;
			parameters.octaves = profile.octaves;
		}
		if (
			template.generator.kind === 'written-rhythm-dictation' ||
			template.generator.kind === 'tapped-rhythm-dictation'
		) {
			const profile = resolveWrittenRhythmDictationProfile(
				template.generator.constraints,
				template.difficulty
			);
			parameters.beats = profile.beats;
		}
		if (template.generator.kind === 'long-rhythm-dictation') {
			const timeSignature = resolveLongRhythmTimeSignature(template.generator.constraints);
			const segmentMeasures = longRhythmDictationSegmentMeasures(template.difficulty);
			parameters.measures = LONG_RHYTHM_DICTATION_MEASURES;
			parameters.segmentMeasures = segmentMeasures;
			parameters.segmentCount = LONG_RHYTHM_DICTATION_MEASURES / segmentMeasures;
			parameters.timeSignature = timeSignature;
		}
		const maybePresented = parameters.presentedObject as MusicalObject | undefined;
		if (maybePresented) presented = maybePresented;
		delete parameters.presentedObject;
	}

	const effectiveTapped = effectiveAnswerMode === 'tapped';
	const normalizedPromptRepresentation = template.promptRepresentation
		? normalizeRepresentation(template.promptRepresentation)
		: undefined;
	const effectivePromptAudio =
		isDictationKind(template.generator.kind) &&
		(normalizedPromptRepresentation !== undefined || template.promptAudio !== undefined)
			? template.promptAudio !== undefined
				? template.promptAudio === true
				: normalizedPromptRepresentation === 'audio'
			: undefined;
	const visualTappedPrompt =
		effectiveTapped &&
		normalizedPromptRepresentation !== undefined &&
		normalizedPromptRepresentation !== 'audio';
	const generatedPromptKey =
		template.generator.kind === 'note-dictation'
			? 'generated_prompt_note_dictation'
			: template.generator.kind === 'long-rhythm-dictation'
				? visualTappedPrompt
					? effectivePromptAudio
						? 'generated_prompt_long_rhythm_dictation_visual_audio'
						: 'generated_prompt_long_rhythm_dictation_visual'
					: 'generated_prompt_long_rhythm_dictation'
				: effectiveTapped
					? visualTappedPrompt
						? effectivePromptAudio
							? 'generated_prompt_tapped_rhythm_dictation_visual_audio'
							: 'generated_prompt_tapped_rhythm_dictation_visual'
						: 'generated_prompt_tapped_rhythm_dictation'
					: template.generator.kind === 'written-rhythm-dictation'
						? 'generated_prompt_written_rhythm_dictation'
						: `generated_prompt_${template.format}`;
	const id = questionIdFor(template, object, candidates, representation, answerControl);
	const question: Question = {
		id,
		topicId: topicId ?? template.topicId ?? 'custom',
		layer: template.layer ?? 'cultural',
		...(template.tradition ? { tradition: template.tradition } : {}),
		perception: template.perception,
		production: template.production,
		format: template.format,
		statement: { messageKey: template.promptKey ?? generatedPromptKey },
		expectedAnswer,
		representations: [representation],
		...(template.promptRepresentation
			? { promptRepresentation: normalizeRepresentation(template.promptRepresentation) }
			: {}),
		...(effectivePromptAudio !== undefined ? { promptAudio: effectivePromptAudio } : {}),
		...(effectiveAnswerMode ? { answerMode: effectiveAnswerMode } : {}),
		...(isRhythmDictationKind(template.generator.kind)
			? { timing: effectiveTiming ?? 'live' }
			: {}),
		...(answerControl ? { answerControl } : {}),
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
	const shapeIssues = validateQuestionAnswerShape(question, 'question');
	if (shapeIssues.length > 0) {
		throw new QuestionGenerationError(
			`Generated Question does not match its Answer control: ${shapeIssues.map((entry) => entry.message).join('; ')}`,
			shapeIssues
		);
	}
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
