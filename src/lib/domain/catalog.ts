import {
	ACOUSTIC_WAVEFORMS,
	MAX_OSCILLATORS,
	isAudibleFrequency,
	isEnvelopePresetId,
	validateEnvelope,
	validateOscillatorConfig
} from './acoustics';
import { spelledNoteFromId } from './intervals';
import {
	validateMeasure,
	validateRhythmPattern,
	validateTempo,
	validateTimeSignature,
	validateRhythmValue,
	type RhythmValueSpec,
	type TimeSignature
} from './rhythm';
import { type AnswerControlId } from './answer-controls';
import { validateQuestionAnswerContract } from './answer-shapes';
import type { GeneratedQuestionMetadata, GeneratorKind } from './object-generators';
import {
	getEffectiveRepresentations,
	isCanonicalRepresentation,
	isNonStaffRepresentation,
	isRepresentation,
	normalizeRepresentation
} from './representations';
import {
	isRhythmTappingToleranceId,
	RHYTHM_TAPPING_ATTEMPT_OPTIONS,
	RHYTHM_TAPPING_BEATS,
	RHYTHM_TAPPING_MIN_TEMPO,
	RHYTHM_TAPPING_MAX_TEMPO,
	RHYTHM_TAPPING_TARGET_BEATS,
	type RhythmTappingToleranceId
} from './rhythm-tapping';
import type {
	Answer,
	Block,
	Layer,
	Representation,
	RepresentationSpec,
	ValidationIssue
} from './types';

export const LAYERS: readonly Layer[] = ['physical', 'psychoacoustic', 'cultural'];

export function isLayer(value: unknown): value is Layer {
	return typeof value === 'string' && (LAYERS as readonly string[]).includes(value);
}

export const PERCEPTIONS = ['read', 'hear'] as const;
export type Perception = (typeof PERCEPTIONS)[number];

export const PRODUCTIONS = ['name', 'designate', 'play', 'sing', 'write'] as const;
export type Production = (typeof PRODUCTIONS)[number];

export const QUESTION_FORMATS = ['identify', 'discriminate', 'construct', 'fix'] as const;
export type QuestionFormat = (typeof QUESTION_FORMATS)[number];

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type QuestionDifficulty = (typeof DIFFICULTIES)[number];

export const DICTATION_ANSWER_MODES = ['written', 'tapped'] as const;
export type DictationAnswerMode = (typeof DICTATION_ANSWER_MODES)[number];

export const DICTATION_TIMINGS = ['live', 'memory'] as const;
export type DictationTiming = (typeof DICTATION_TIMINGS)[number];

export function isDictationAnswerMode(value: unknown): value is DictationAnswerMode {
	return typeof value === 'string' && (DICTATION_ANSWER_MODES as readonly string[]).includes(value);
}

export function isDictationTiming(value: unknown): value is DictationTiming {
	return typeof value === 'string' && (DICTATION_TIMINGS as readonly string[]).includes(value);
}

export type QuestionTypeLabel = {
	object: GeneratorKind;
	perception: Perception;
	production: Production;
	format: QuestionFormat;
};

export function isPerception(value: unknown): value is Perception {
	return typeof value === 'string' && (PERCEPTIONS as readonly string[]).includes(value);
}

export function isProduction(value: unknown): value is Production {
	return typeof value === 'string' && (PRODUCTIONS as readonly string[]).includes(value);
}

export function isQuestionFormat(value: unknown): value is QuestionFormat {
	return typeof value === 'string' && (QUESTION_FORMATS as readonly string[]).includes(value);
}

export function isQuestionDifficulty(value: unknown): value is QuestionDifficulty {
	return typeof value === 'string' && (DIFFICULTIES as readonly string[]).includes(value);
}

/** Score penalty applied when a Question hint is used. */
export const HINT_SCORE_PENALTY = 10;

export type Hint = {
	text?: string;
	messageKey?: string;
};

export type Statement = {
	text?: string;
	messageKey?: string;
	payload?: unknown;
};

export type Question = {
	id: string;
	topicId: string;
	layer: Layer;
	tradition?: string;
	perception: Perception;
	production: Production;
	format: QuestionFormat;
	statement: Statement;
	expectedAnswer: Answer;
	representations: Representation[];
	promptRepresentation?: Representation;
	promptAudio?: boolean;
	answerMode?: DictationAnswerMode;
	timing?: DictationTiming;
	answerControl?: AnswerControlId;
	difficulty?: QuestionDifficulty;
	typeLabel?: QuestionTypeLabel;
	generated?: GeneratedQuestionMetadata;
	hint?: Hint;
	parameters?: Record<string, unknown>;
};

export type QuestionPool = {
	questions: Question[];
};

export const REPRESENTATION_LESSON_MODES = ['read', 'write', 'manipulate'] as const;
export type RepresentationLessonMode = (typeof REPRESENTATION_LESSON_MODES)[number];

export type RepresentationLesson = {
	representation: Representation;
	mode?: RepresentationLessonMode;
};

export type ContentRepresentationResolutionOptions = {
	hideStaff?: boolean;
	requiresNotation?: boolean;
};

export function getStepRepresentations(
	step: Pick<Step, 'representations'>,
	options: ContentRepresentationResolutionOptions = {}
) {
	return getEffectiveRepresentations(step.representations, options);
}

/** A Question requires notation when all its declared Representations are staff. */
export function questionRequiresNotation(question: Pick<Question, 'representations'>): boolean {
	return (
		question.representations.length > 0 &&
		question.representations.every(
			(representation) => normalizeRepresentation(representation) === 'staff'
		)
	);
}

export function getQuestionRepresentations(
	question: Pick<Question, 'representations'>,
	options: ContentRepresentationResolutionOptions = {}
) {
	return getEffectiveRepresentations(question.representations, {
		...options,
		requiresNotation: options.requiresNotation ?? questionRequiresNotation(question)
	});
}

/** True when a Question can only be answered after hearing its audio prompt. */
export function isAudioOnlyQuestion(question: Pick<Question, 'representations'>): boolean {
	return (
		question.representations.length > 0 &&
		question.representations.every(
			(representation) => normalizeRepresentation(representation) === 'audio'
		)
	);
}

/** True when the Question prompt is heard, either audio-only or a distinct audio prompt. */
export function questionUsesAudioPrompt(
	question: Pick<Question, 'representations' | 'promptRepresentation'>
): boolean {
	if (question.promptRepresentation !== undefined) {
		return normalizeRepresentation(question.promptRepresentation) === 'audio';
	}
	return isAudioOnlyQuestion(question);
}

/** True when a Question prompt includes audio, either audio-only or a visual prompt with optional audio. */
export function questionPromptHasAudio(
	question: Pick<Question, 'representations' | 'promptRepresentation' | 'promptAudio'>
): boolean {
	if (question.promptRepresentation !== undefined) {
		const prompt = normalizeRepresentation(question.promptRepresentation);
		if (prompt === 'audio') return true;
		return question.promptAudio === true;
	}
	return isAudioOnlyQuestion(question) || question.promptAudio === true;
}

/** True when a Topic belongs to the virtual Representations branch. */
export function isVirtualRepresentationTopic(catalog: ContentCatalog, topic: Topic): boolean {
	if (topic.id.startsWith('virtual-')) return true;
	let parentId = topic.parentId;
	const seen = new Set<string>();
	while (parentId && !seen.has(parentId)) {
		seen.add(parentId);
		if (parentId === 'representations') return true;
		parentId = catalog.sections.find((section) => section.id === parentId)?.parentId;
	}
	return false;
}

export type NotePlaygroundBlock = {
	kind: 'note-playground';
	octave?: number;
	notes?: string[];
};

export type RhythmDurationBlock = {
	kind: 'rhythm-duration';
	values?: RhythmValueSpec[];
	tempo?: number;
};

export type RhythmMetronomeBlock = {
	kind: 'rhythm-metronome';
	tempo?: number;
	minTempo?: number;
	maxTempo?: number;
	beats?: number;
};

export type RhythmPatternBlock = {
	kind: 'rhythm-pattern';
	values: RhythmValueSpec[];
	tempo?: number;
	notation?: boolean;
	editable?: boolean;
	palette?: RhythmValueSpec[];
	showTempo?: boolean;
	maxBeats?: number;
};

export type RhythmMeasureBlock = {
	kind: 'rhythm-measure';
	timeSignature?: TimeSignature;
	tempo?: number;
	values?: RhythmValueSpec[];
	allowedValues?: RhythmValueSpec[];
};

export type RhythmTappingBlock = {
	kind: 'rhythm-tapping';
	tempo?: number;
	tolerance?: RhythmTappingToleranceId;
	attempts?: number;
	metronome?: boolean;
	targetBeats?: number[];
};

export type FrequencyNoteSliderBlock = {
	kind: 'frequency-note-slider';
	minFrequency?: number;
	maxFrequency?: number;
	initialFrequency?: number;
	snapped?: boolean;
};

export type NoteFrequencyButtonsBlock = {
	kind: 'note-frequency-buttons';
	notes?: string[];
	initialNoteId?: string;
	showHz?: boolean;
};

export type NoteLengthSliderBlock = {
	kind: 'note-length-slider';
	minSeconds?: number;
	maxSeconds?: number;
	initialSeconds?: number;
};

export type PitchClassSliderBlock = {
	kind: 'pitch-class-slider';
	/** Ordered note ids from low to high; defaults to the chromatic C4–B4 octave. */
	notes?: string[];
	initialNoteId?: string;
};

type OctaveMatchSlidersConfig = {
	/** Ordered note ids of the readonly reference slider; defaults to the chromatic C4–B4 octave. */
	notes?: string[];
	/** Ordered note ids of the selectable slider; defaults to notes plus one octave above. */
	selectableNotes?: string[];
	/** Fixed reference note id from notes; defaults to the first note. */
	referenceNoteId?: string;
	/** Initial selected note id from selectableNotes; defaults to the first selectable note. */
	initialNoteId?: string;
};

export type OctaveMatchSlidersBlock = OctaveMatchSlidersConfig & {
	kind: 'octave-match-sliders';
};

export type PitchInteractiveBlock = {
	kind: 'keyboard-block' | 'piano-roll-block';
	/** First octave shown on the surface; defaults to 4. */
	startOctave?: number;
	/** Number of octaves shown; defaults to 2. */
	octaves?: number;
	/** Note names are hidden by default and stay hidden for Step interactive blocks. */
	showNoteNames?: boolean;
};

export type MovableStaffNoteBlock = {
	kind: 'movable-staff-note';
	/** Starting note on the staff; defaults to C4. */
	initialNoteId?: string;
};

export type VolumeNuancesBlock = {
	kind: 'volume-nuances';
	initialAmplitude?: number;
	noteId?: string;
};

export type ContentBlock =
	| Block
	| NotePlaygroundBlock
	| FrequencyNoteSliderBlock
	| NoteFrequencyButtonsBlock
	| NoteLengthSliderBlock
	| PitchClassSliderBlock
	| OctaveMatchSlidersBlock
	| PitchInteractiveBlock
	| MovableStaffNoteBlock
	| VolumeNuancesBlock
	| RhythmDurationBlock
	| RhythmMetronomeBlock
	| RhythmPatternBlock
	| RhythmMeasureBlock
	| RhythmTappingBlock;

export type OctaveMatchGate =
	| boolean
	| {
			/** Reference pitch class to match an octave above; defaults to an explicit observation. */
			referenceNoteId?: string;
			/** Semitone distance above the reference; defaults to 12. */
			semitones?: number;
	  };

export type ManipulationGate = {
	requiredNotes?: string[];
	minDistinctNotes?: number;
	minInteractions?: number;
	pitchClassCount?: number;
	octaveMatch?: OctaveMatchGate;
	minOctaves?: number;
	minSemitoneDistance?: number;
};

export type ManipulationGateField = keyof ManipulationGate;

export type StepCheckpoint = {
	/** Action gesture on the Step's interactive block that unlocks Next. */
	action?: ManipulationGate;
	/** Single Question authored for this Step, never drawn from the Topic Question pool. */
	question?: Question;
};

export type TutorialLink = {
	/** Topic whose Tutorial the learner can open instead of a mismatched interaction. */
	topicId: string;
	text?: string;
	messageKey?: string;
};

export type Step = {
	id: string;
	title?: Statement;
	body?: Statement;
	instruction?: Statement;
	blocks: ContentBlock[];
	representations: Representation[];
	representationLessons?: RepresentationLesson[];
	checkpoint?: StepCheckpoint;
	tutorialLink?: TutorialLink;
};

export type Tutorial = {
	steps: Step[];
};

export type QuizConfig = {
	/** Authored length of the fixed Topic Quiz. */
	length: number;
	/** Authored difficulty of the fixed Topic Quiz; all questions when omitted. */
	difficulty?: QuestionDifficulty;
};

export type MixedActivity = {
	id: string;
	topicId: string;
	titleKey?: string;
	descriptionKey?: string;
	layer: Layer;
	tradition?: string;
	requiresNotation: boolean;
	keyboardNoteNames?: boolean;
	tutorial: Tutorial;
	pool: QuestionPool;
	/** Authored settings of the fixed Topic Quiz. */
	quizConfig?: QuizConfig;
};

export type Explore = {
	id: string;
	titleKey?: string;
	descriptionKey?: string;
	layer: Layer;
	tradition?: string;
	toolId: string;
	requiresNotation: false;
	keyboardNoteNames?: boolean;
	representations: RepresentationSpec;
};

export type SectionQuiz = {
	id: string;
	sectionId: string;
	titleKey?: string;
	descriptionKey?: string;
	layer?: Layer;
	tradition?: string;
	requiresNotation: boolean;
	questions?: Question[];
};

export type Topic = {
	id: string;
	parentId?: string;
	title?: string;
	titleKey?: string;
	quizKind?: 'standard' | 'rhythm-tapping';
	activity: MixedActivity;
};

export type Section = {
	id: string;
	parentId?: string;
	title?: string;
	titleKey?: string;
	defaultExpanded?: boolean;
	explore?: Explore[];
	quiz?: SectionQuiz;
};

export type ContentCatalog = {
	sections: Section[];
	topics: Topic[];
};

function issue(code: string, message: string, path?: string): ValidationIssue {
	return { code, message, path };
}

export function getSection(catalog: ContentCatalog, sectionId: string): Section | undefined {
	return catalog.sections.find((section) => section.id === sectionId);
}

export function getSectionByQuizId(catalog: ContentCatalog, quizId: string): Section | undefined {
	return catalog.sections.find((section) => section.quiz?.id === quizId);
}

export function getTopic(catalog: ContentCatalog, topicId: string): Topic | undefined {
	return catalog.topics.find((topic) => topic.id === topicId);
}

/** Finds a Question by id across all Topic pools of a catalogue. */
export function getQuestion(catalog: ContentCatalog, questionId: string): Question | undefined {
	for (const topic of catalog.topics) {
		const found = topic.activity.pool.questions.find((question) => question.id === questionId);
		if (found) return found;
	}
	return undefined;
}

export function getChildSections(catalog: ContentCatalog, parentId?: string): Section[] {
	return catalog.sections.filter((section) => section.parentId === parentId);
}

export function getChildTopics(catalog: ContentCatalog, sectionId: string): Topic[] {
	return catalog.topics.filter((topic) => topic.parentId === sectionId);
}

export function getSectionPath(catalog: ContentCatalog, sectionId: string): Section[] {
	const path: Section[] = [];
	const seen = new Set<string>();
	let current = getSection(catalog, sectionId);
	while (current && !seen.has(current.id)) {
		seen.add(current.id);
		path.unshift(current);
		current = current.parentId ? getSection(catalog, current.parentId) : undefined;
	}
	return path;
}

export function getTopicPath(catalog: ContentCatalog, topicId: string): Array<Section | Topic> {
	const path: Array<Section | Topic> = [];
	const topic = getTopic(catalog, topicId);
	if (!topic) return path;
	path.push(topic);
	const sections = topic.parentId ? getSectionPath(catalog, topic.parentId) : [];
	return [...sections, ...path];
}

export function getSectionDescendantTopics(catalog: ContentCatalog, sectionId: string): Topic[] {
	const descendantSectionIds = new Set<string>([sectionId]);
	let changed = true;
	while (changed) {
		changed = false;
		for (const section of catalog.sections) {
			if (
				section.parentId &&
				descendantSectionIds.has(section.parentId) &&
				!descendantSectionIds.has(section.id)
			) {
				descendantSectionIds.add(section.id);
				changed = true;
			}
		}
	}
	return catalog.topics.filter(
		(topic) => topic.parentId !== undefined && descendantSectionIds.has(topic.parentId)
	);
}

export type ExploreLocation = {
	explore: Explore;
	section: Section;
};

/** Resolves an Explore activity id owned by a Section. */
export function findExplore(
	catalog: ContentCatalog,
	exploreId: string
): ExploreLocation | undefined {
	for (const section of catalog.sections) {
		const explore = (section.explore ?? []).find((item) => item.id === exploreId);
		if (explore) return { explore, section };
	}
	return undefined;
}

function isNonEmptyString(value: unknown): value is string {
	return typeof value === 'string' && value.trim().length > 0;
}

function validateTradition(
	item: { id: string; layer: Layer; tradition?: string },
	path: string,
	issues: ValidationIssue[]
): void {
	if (item.tradition === undefined) return;
	if (item.tradition.trim().length === 0) {
		issues.push(
			issue('invalid-tradition', `${item.id} has an empty tradition label`, `${path}.tradition`)
		);
	} else if (item.layer !== 'cultural') {
		issues.push(
			issue(
				'tradition-requires-cultural-layer',
				`${item.id} carries a tradition but is not on the cultural layer`,
				`${path}.tradition`
			)
		);
	}
}

function validateRepresentationSpec(
	spec: RepresentationSpec | undefined,
	owner: string,
	path: string,
	issues: ValidationIssue[]
): void {
	if (!spec || !Array.isArray(spec.allowed)) {
		issues.push(
			issue(
				'invalid-representation-spec',
				`${owner} must declare default and allowed representations`,
				`${path}.representations`
			)
		);
		return;
	}
	if (spec.allowed.length === 0) {
		issues.push(
			issue(
				'invalid-representation-list',
				`${owner} must allow at least one representation`,
				`${path}.representations.allowed`
			)
		);
	}
	if (!Array.isArray(spec.allowed) || !spec.allowed.includes(spec.default)) {
		issues.push(
			issue(
				'invalid-representation-default',
				`${owner} default representation must be in allowed representations`,
				`${path}.representations`
			)
		);
	}
	if (!isCanonicalRepresentation(spec.default)) {
		issues.push(
			issue(
				'invalid-representation',
				`${owner} uses unknown representation ${String(spec.default)}`,
				`${path}.representations`
			)
		);
	}
	const seen = new Set<string>();
	for (const representation of spec.allowed) {
		if (!isCanonicalRepresentation(representation)) {
			issues.push(
				issue(
					'invalid-representation',
					`${owner} uses unknown representation ${String(representation)}`,
					`${path}.representations`
				)
			);
			continue;
		}
		const normalized = normalizeRepresentation(representation);
		if (seen.has(normalized)) {
			issues.push(
				issue(
					'duplicate-representation',
					`${owner} lists representation ${String(representation)} more than once`,
					`${path}.representations`
				)
			);
		}
		seen.add(normalized);
	}
	if (!spec.allowed.some(isNonStaffRepresentation)) {
		issues.push(
			issue(
				'missing-non-staff-representation',
				`${owner} offers no non-staff representation`,
				`${path}.representations.allowed`
			)
		);
	}
}

export function validateRepresentationList(
	list: Representation[] | undefined,
	owner: string,
	path: string,
	issues: ValidationIssue[],
	options: { code?: string } = {}
): void {
	const emptyCode = options.code ?? 'invalid-representation-list';
	const invalidCode = options.code ?? 'invalid-representation';
	const duplicateCode = options.code ?? 'duplicate-representation';
	if (!Array.isArray(list) || list.length === 0) {
		issues.push(
			issue(
				emptyCode,
				`${owner} must declare at least one representation`,
				`${path}.representations`
			)
		);
		return;
	}
	const seen = new Set<string>();
	for (const representation of list) {
		if (!isCanonicalRepresentation(representation)) {
			issues.push(
				issue(
					invalidCode,
					`${owner} uses unknown representation ${String(representation)}`,
					`${path}.representations`
				)
			);
			continue;
		}
		const normalized = normalizeRepresentation(representation);
		if (seen.has(normalized)) {
			issues.push(
				issue(
					duplicateCode,
					`${owner} lists representation ${String(representation)} more than once`,
					`${path}.representations`
				)
			);
		}
		seen.add(normalized);
	}
}

/** Difficulty filter shared by Question pools, quiz draws and Review selection. */
export function matchesQuestionDifficulty(
	question: Pick<Question, 'difficulty'>,
	difficulty: QuestionDifficulty | 'all'
): boolean {
	return (
		difficulty === 'all' || question.difficulty === undefined || question.difficulty === difficulty
	);
}

function validateQuestion(
	question: Question,
	owner: string,
	path: string,
	topicIds: Set<string>,
	requiresNotation: boolean | undefined,
	issues: ValidationIssue[]
): void {
	if (!isNonEmptyString(question.id)) {
		issues.push(
			issue('invalid-question-id', `${owner} has a question without an id`, `${path}.id`)
		);
	}
	if (!isNonEmptyString(question.topicId) || !topicIds.has(question.topicId)) {
		issues.push(
			issue(
				'unknown-question-topic',
				`Question ${question.id} references missing topic ${String(question.topicId)}`,
				`${path}.topicId`
			)
		);
	}
	if (!isLayer(question.layer)) {
		issues.push(
			issue(
				'invalid-layer',
				`Question ${question.id} has an invalid layer ${String(question.layer)}`,
				`${path}.layer`
			)
		);
	} else {
		validateTradition(
			{ id: question.id, layer: question.layer, tradition: question.tradition },
			path,
			issues
		);
	}
	if (!isPerception(question.perception)) {
		issues.push(
			issue(
				'invalid-perception',
				`Question ${question.id} has an invalid perception ${String(question.perception)}`,
				`${path}.perception`
			)
		);
	}
	if (!isProduction(question.production)) {
		issues.push(
			issue(
				'invalid-production',
				`Question ${question.id} has an invalid production ${String(question.production)}`,
				`${path}.production`
			)
		);
	}
	if (!isQuestionFormat(question.format)) {
		issues.push(
			issue(
				'invalid-question-format',
				`Question ${question.id} has an invalid format ${String(question.format)}`,
				`${path}.format`
			)
		);
	}
	if (question.difficulty !== undefined && !isQuestionDifficulty(question.difficulty)) {
		issues.push(
			issue(
				'invalid-difficulty',
				`Question ${question.id} has an invalid difficulty ${String(question.difficulty)}`,
				`${path}.difficulty`
			)
		);
	}
	if (question.typeLabel !== undefined) {
		const label = question.typeLabel;
		if (
			!label ||
			typeof label !== 'object' ||
			typeof label.object !== 'string' ||
			!isPerception(label.perception) ||
			!isProduction(label.production) ||
			!isQuestionFormat(label.format)
		) {
			issues.push(
				issue(
					'invalid-type-label',
					`Question ${question.id} has an invalid type label`,
					`${path}.typeLabel`
				)
			);
		}
	}
	if (
		isQuestionFormat(question.format) &&
		isProduction(question.production) &&
		(question.format === 'discriminate') !== (question.production === 'designate')
	) {
		issues.push(
			issue(
				'incoherent-classification',
				`Question ${question.id} combines format ${question.format} with production ${question.production}`,
				`${path}.format`
			)
		);
	}
	if (
		!question.statement ||
		(!isNonEmptyString(question.statement.text) &&
			!isNonEmptyString(question.statement.messageKey) &&
			question.statement.payload === undefined)
	) {
		issues.push(
			issue(
				'empty-question-statement',
				`Question ${question.id} must have statement text, a message key or a payload`,
				`${path}.statement`
			)
		);
	}
	if (!question.expectedAnswer || typeof question.expectedAnswer.type !== 'string') {
		issues.push(
			issue(
				'invalid-expected-answer',
				`Question ${question.id} must have an expected answer`,
				`${path}.expectedAnswer`
			)
		);
	}
	if (question.hint !== undefined) {
		const hint = question.hint;
		if (
			!hint ||
			typeof hint !== 'object' ||
			(!isNonEmptyString(hint.text) && !isNonEmptyString(hint.messageKey))
		) {
			issues.push(
				issue(
					'invalid-hint',
					`Question ${question.id} hint must have text or a message key`,
					`${path}.hint`
				)
			);
		}
	}

	validateRepresentationList(question.representations, `Question ${question.id}`, path, issues);
	if (question.promptRepresentation !== undefined) {
		if (isRepresentation(question.promptRepresentation)) {
			validateRepresentationList(
				[question.promptRepresentation],
				`Question ${question.id} prompt`,
				`${path}.promptRepresentation`,
				issues
			);
		} else {
			issues.push(
				issue(
					'invalid-prompt-representation',
					`Question ${question.id} has an invalid prompt representation`,
					`${path}.promptRepresentation`
				)
			);
		}
	}
	issues.push(...validateQuestionAnswerContract(question, path));
	if (Array.isArray(question.representations)) {
		const normalized = question.representations
			.filter(isCanonicalRepresentation)
			.map(normalizeRepresentation);
		if (normalized.length > 0) {
			if (question.production === 'write' && !normalized.includes('staff')) {
				issues.push(
					issue(
						'invalid-representation-combination',
						`Question ${question.id} writes on a representation other than staff`,
						`${path}.representations`
					)
				);
			}
			if (question.perception === 'read' && normalized.every((item) => item === 'audio')) {
				issues.push(
					issue(
						'invalid-representation-combination',
						`Question ${question.id} cannot read an audio-only prompt`,
						`${path}.representations`
					)
				);
			}
			if (requiresNotation === false && !normalized.some((item) => item !== 'staff')) {
				issues.push(
					issue(
						'missing-non-staff-representation',
						`Question ${question.id} offers no non-staff representation`,
						`${path}.representations`
					)
				);
			}
		}
	}
}

const MANIPULATION_GATE_FIELDS: readonly ManipulationGateField[] = [
	'requiredNotes',
	'minDistinctNotes',
	'minInteractions',
	'pitchClassCount',
	'octaveMatch',
	'minOctaves',
	'minSemitoneDistance'
];

const MANIPULATION_GATE_BLOCK_APPLICABILITY: Record<string, readonly ManipulationGateField[]> = {
	'note-playground': [
		'requiredNotes',
		'minDistinctNotes',
		'minInteractions',
		'pitchClassCount',
		'minOctaves',
		'minSemitoneDistance'
	],
	'pitch-class-slider': [
		'requiredNotes',
		'minDistinctNotes',
		'minInteractions',
		'pitchClassCount',
		'minOctaves'
	],
	'note-frequency-buttons': [
		'requiredNotes',
		'minDistinctNotes',
		'minInteractions',
		'pitchClassCount'
	],
	'frequency-note-slider': ['minInteractions'],
	'note-length-slider': ['minInteractions'],
	'volume-nuances': ['minInteractions'],
	'rhythm-duration': ['minInteractions'],
	'rhythm-metronome': ['minInteractions'],
	'rhythm-pattern': ['minInteractions'],
	'rhythm-measure': ['minInteractions'],
	'rhythm-tapping': ['minInteractions'],
	'octave-match-sliders': ['requiredNotes', 'minInteractions', 'octaveMatch'],
	'keyboard-block': [
		'requiredNotes',
		'minDistinctNotes',
		'minInteractions',
		'pitchClassCount',
		'minOctaves'
	],
	'piano-roll-block': [
		'requiredNotes',
		'minDistinctNotes',
		'minInteractions',
		'pitchClassCount',
		'minOctaves'
	],
	'movable-staff-note': ['minInteractions', 'minSemitoneDistance']
};

function isValidManipulationGateField(
	gate: ManipulationGate,
	field: ManipulationGateField
): boolean {
	const value = gate[field];
	switch (field) {
		case 'requiredNotes':
			return (
				Array.isArray(value) &&
				value.length > 0 &&
				value.every((noteId) => isNonEmptyString(noteId))
			);
		case 'minDistinctNotes':
		case 'minInteractions':
		case 'minOctaves':
		case 'minSemitoneDistance':
			return typeof value === 'number' && Number.isInteger(value) && value > 0;
		case 'pitchClassCount':
			return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 12;
		case 'octaveMatch':
			if (typeof value === 'boolean') return true;
			if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
			if (
				value.referenceNoteId !== undefined &&
				(!isNonEmptyString(value.referenceNoteId) ||
					spelledNoteFromId(value.referenceNoteId) === undefined)
			) {
				return false;
			}
			if (
				value.semitones !== undefined &&
				(typeof value.semitones !== 'number' ||
					!Number.isInteger(value.semitones) ||
					value.semitones <= 0)
			) {
				return false;
			}
			return true;
		default:
			return true;
	}
}

function isManipulationGateValidForStep(gate: ManipulationGate, step: Step): boolean {
	if (!gate || typeof gate !== 'object' || Array.isArray(gate)) return false;
	const present = MANIPULATION_GATE_FIELDS.filter((field) => gate[field] !== undefined);
	if (present.length === 0) return false;
	if (present.some((field) => !isValidManipulationGateField(gate, field))) return false;
	const blocks = step.blocks ?? [];
	if (blocks.length === 0) return true;
	const allowed = new Set<ManipulationGateField>();
	for (const block of blocks) {
		for (const field of MANIPULATION_GATE_BLOCK_APPLICABILITY[block.kind] ?? []) {
			allowed.add(field);
		}
	}
	return present.every((field) => allowed.has(field));
}

function validateTutorialSteps(
	activity: MixedActivity,
	poolQuestionIds: Set<string>,
	topicIds: Set<string>,
	issues: ValidationIssue[]
): void {
	const steps = activity.tutorial?.steps;
	if (!Array.isArray(steps) || steps.length === 0) {
		issues.push(
			issue(
				'tutorial-without-steps',
				`Tutorial of activity ${activity.id} must have at least one step`,
				`activities.${activity.id}.tutorial.steps`
			)
		);
		return;
	}
	const stepIds = new Set<string>();
	for (const step of steps) {
		const path = `activities.${activity.id}.tutorial.steps.${step.id}`;
		if (!isNonEmptyString(step.id)) {
			issues.push(
				issue('invalid-step-id', `Activity ${activity.id} has a step without an id`, path)
			);
		}
		if (stepIds.has(step.id)) {
			issues.push(
				issue('duplicate-step-id', `Duplicate step id ${step.id} in activity ${activity.id}`, path)
			);
		}
		stepIds.add(step.id);

		for (const field of ['title', 'body', 'instruction'] as const) {
			const statement = step[field];
			if (statement === undefined) continue;
			if (
				!isNonEmptyString(statement.text) &&
				!isNonEmptyString(statement.messageKey) &&
				statement.payload === undefined
			) {
				issues.push(
					issue(
						'empty-step-statement',
						`Step ${step.id} ${field} must have text, a message key or a payload`,
						`${path}.${field}`
					)
				);
			}
		}

		if ((step as { miniQuiz?: unknown }).miniQuiz !== undefined) {
			issues.push(
				issue(
					'legacy-mini-quiz-not-allowed',
					`Step ${step.id} must declare an authored checkpoint instead of a mini-quiz pool reference`,
					`${path}.miniQuiz`
				)
			);
		}
		const checkpoint = step.checkpoint;
		if (checkpoint !== undefined) {
			const checkpointPath = `${path}.checkpoint`;
			if (
				!checkpoint ||
				typeof checkpoint !== 'object' ||
				(checkpoint.action === undefined && checkpoint.question === undefined)
			) {
				issues.push(
					issue(
						'empty-step-checkpoint',
						`Step ${step.id} checkpoint must declare an action or a Question`,
						checkpointPath
					)
				);
			} else {
				if (checkpoint.action !== undefined) {
					if (!isManipulationGateValidForStep(checkpoint.action, step)) {
						issues.push(
							issue(
								'invalid-manipulation-gate',
								`Step ${step.id} has an invalid manipulation gate`,
								`${checkpointPath}.action`
							)
						);
					}
				}
				if (checkpoint.question !== undefined) {
					const checkpointQuestion = checkpoint.question;
					if (!checkpointQuestion || typeof checkpointQuestion !== 'object') {
						issues.push(
							issue(
								'invalid-checkpoint-question',
								`Step ${step.id} checkpoint question must be an authored Question`,
								`${checkpointPath}.question`
							)
						);
					} else {
						if (poolQuestionIds.has(checkpointQuestion.id)) {
							issues.push(
								issue(
									'checkpoint-question-in-pool',
									`Step ${step.id} checkpoint question ${checkpointQuestion.id} must not be drawn from the Topic Question pool`,
									`${checkpointPath}.question.id`
								)
							);
						}
						if (
							checkpointQuestion.topicId !== undefined &&
							checkpointQuestion.topicId !== activity.topicId
						) {
							issues.push(
								issue(
									'activity-topic-mismatch',
									`Step ${step.id} checkpoint question belongs to topic ${String(checkpointQuestion.topicId)}, not ${activity.topicId}`,
									`${checkpointPath}.question.topicId`
								)
							);
						}
						validateQuestion(
							checkpointQuestion,
							`Checkpoint of activity ${activity.id} step ${step.id}`,
							`${checkpointPath}.question`,
							topicIds,
							activity.requiresNotation,
							issues
						);
					}
				}
			}
		}
		if (step.tutorialLink !== undefined) {
			const link = step.tutorialLink;
			if (!link || typeof link !== 'object' || !isNonEmptyString(link.topicId)) {
				issues.push(
					issue(
						'invalid-tutorial-link',
						`Step ${step.id} tutorial link must reference a Topic`,
						`${path}.tutorialLink`
					)
				);
			} else {
				if (link.topicId === activity.topicId) {
					issues.push(
						issue(
							'tutorial-link-to-self',
							`Step ${step.id} tutorial link must point to another Tutorial`,
							`${path}.tutorialLink.topicId`
						)
					);
				} else if (!topicIds.has(link.topicId)) {
					issues.push(
						issue(
							'unknown-tutorial-link-topic',
							`Step ${step.id} tutorial link references missing topic ${link.topicId}`,
							`${path}.tutorialLink.topicId`
						)
					);
				}
				if (!isNonEmptyString(link.text) && !isNonEmptyString(link.messageKey)) {
					issues.push(
						issue(
							'empty-tutorial-link',
							`Step ${step.id} tutorial link must have text or a message key`,
							`${path}.tutorialLink`
						)
					);
				}
			}
		}

		validateRepresentationList(step.representations, `Step ${step.id}`, path, issues);
		const normalizedStepRepresentations = Array.isArray(step.representations)
			? step.representations.filter(isCanonicalRepresentation).map(normalizeRepresentation)
			: [];
		if (
			activity.requiresNotation === false &&
			normalizedStepRepresentations.length > 0 &&
			normalizedStepRepresentations.every((item) => item === 'staff')
		) {
			issues.push(
				issue(
					'missing-non-staff-representation',
					`Step ${step.id} of activity ${activity.id} offers no non-staff representation`,
					`${path}.representations`
				)
			);
		}

		for (const lesson of step.representationLessons ?? []) {
			if (!isCanonicalRepresentation(lesson.representation)) {
				issues.push(
					issue(
						'invalid-representation',
						`Representation lesson in step ${step.id} uses unknown representation ${String(lesson.representation)}`,
						`${path}.representationLessons`
					)
				);
				continue;
			}
			const normalizedLessonRepresentation = normalizeRepresentation(lesson.representation);
			if (!normalizedStepRepresentations.includes(normalizedLessonRepresentation)) {
				issues.push(
					issue(
						'representation-lesson-not-in-step',
						`Representation lesson ${normalizedLessonRepresentation} is not declared in step ${step.id}`,
						`${path}.representationLessons`
					)
				);
			}
			if (
				lesson.mode !== undefined &&
				(lesson.mode as string) !== 'read' &&
				(lesson.mode as string) !== 'write' &&
				(lesson.mode as string) !== 'manipulate'
			) {
				issues.push(
					issue(
						'invalid-representation-lesson',
						`Representation lesson in step ${step.id} has an invalid mode`,
						`${path}.representationLessons`
					)
				);
			}
			if (lesson.mode === 'write' && normalizedLessonRepresentation !== 'staff') {
				issues.push(
					issue(
						'invalid-representation-combination',
						`Representation lesson in step ${step.id} writes on ${normalizedLessonRepresentation}`,
						`${path}.representationLessons`
					)
				);
			}
		}

		for (const block of step.blocks ?? []) {
			if (block.kind === 'rhythm-duration') {
				if (block.values !== undefined) {
					for (const issue of validateRhythmPattern(block.values, {
						path: `${path}.blocks`
					})) {
						issues.push(issue);
					}
				}
				if (block.tempo !== undefined) {
					for (const issue of validateTempo(block.tempo, `${path}.blocks.tempo`)) {
						issues.push(issue);
					}
				}
				continue;
			}
			if (block.kind === 'rhythm-metronome') {
				const minTempo = block.minTempo ?? 40;
				const maxTempo = block.maxTempo ?? 200;
				const tempo = block.tempo ?? 60;
				if (minTempo > maxTempo) {
					issues.push(
						issue(
							'invalid-rhythm-metronome',
							`Metronome block in activity ${activity.id} step ${step.id} has an inverted tempo range`,
							`${path}.blocks`
						)
					);
				}
				for (const issue of validateTempo(minTempo, `${path}.blocks.minTempo`)) {
					issues.push(issue);
				}
				for (const issue of validateTempo(maxTempo, `${path}.blocks.maxTempo`)) {
					issues.push(issue);
				}
				for (const issue of validateTempo(tempo, `${path}.blocks.tempo`)) {
					issues.push(issue);
				}
				if (tempo < minTempo || tempo > maxTempo) {
					issues.push(
						issue(
							'invalid-rhythm-metronome',
							`Metronome block in activity ${activity.id} step ${step.id} has a tempo outside its range`,
							`${path}.blocks.tempo`
						)
					);
				}
				const beats = block.beats ?? 4;
				if (!Number.isInteger(beats) || beats < 1 || beats > 16) {
					issues.push(
						issue(
							'invalid-rhythm-metronome',
							`Metronome block in activity ${activity.id} step ${step.id} has an invalid beat count`,
							`${path}.blocks.beats`
						)
					);
				}
				continue;
			}
			if (block.kind === 'rhythm-pattern') {
				const patternIssues = validateRhythmPattern(block.values, {
					path: `${path}.blocks.values`
				});
				issues.push(...patternIssues);
				if (block.tempo !== undefined) {
					issues.push(...validateTempo(block.tempo, `${path}.blocks.tempo`));
				}
				if (block.palette !== undefined) {
					block.palette.forEach((spec, index) => {
						issues.push(...validateRhythmValue(spec, `${path}.blocks.palette[${index}]`));
					});
				}
				if (
					block.maxBeats !== undefined &&
					(!Number.isFinite(block.maxBeats) || block.maxBeats <= 0)
				) {
					issues.push(
						issue(
							'invalid-rhythm-pattern',
							`Rhythm pattern block in activity ${activity.id} step ${step.id} has an invalid maxBeats`,
							`${path}.blocks.maxBeats`
						)
					);
				}
				continue;
			}
			if (block.kind === 'rhythm-measure') {
				const timeSignature = block.timeSignature ?? { beats: 4, beatUnit: 4 };
				const measureIssues = validateMeasure({
					timeSignature,
					values: block.values ?? [],
					path: `${path}.blocks`
				});
				if (block.values !== undefined && block.values.length > 0) {
					issues.push(...measureIssues.filter((issue) => issue.code !== 'empty-measure'));
				} else {
					issues.push(...validateTimeSignature(timeSignature, `${path}.blocks.timeSignature`));
				}
				if (block.tempo !== undefined) {
					issues.push(...validateTempo(block.tempo, `${path}.blocks.tempo`));
				}
				if (block.allowedValues !== undefined) {
					block.allowedValues.forEach((spec, index) => {
						issues.push(...validateRhythmValue(spec, `${path}.blocks.allowedValues[${index}]`));
					});
				}
				continue;
			}
			if (block.kind === 'rhythm-tapping') {
				const localIssues: string[] = [];
				const tempo = block.tempo ?? 96;
				if (validateTempo(tempo).length > 0) localIssues.push('tempo');
				if (tempo < RHYTHM_TAPPING_MIN_TEMPO || tempo > RHYTHM_TAPPING_MAX_TEMPO) {
					localIssues.push('tempo-range');
				}
				if (block.tolerance !== undefined && !isRhythmTappingToleranceId(block.tolerance)) {
					localIssues.push('tolerance');
				}
				if (
					block.attempts !== undefined &&
					(!Number.isInteger(block.attempts) ||
						!(RHYTHM_TAPPING_ATTEMPT_OPTIONS as readonly number[]).includes(block.attempts))
				) {
					localIssues.push('attempts');
				}
				if (block.metronome !== undefined && typeof block.metronome !== 'boolean') {
					localIssues.push('metronome');
				}
				const targets = block.targetBeats ?? [...RHYTHM_TAPPING_TARGET_BEATS];
				if (
					!Array.isArray(targets) ||
					targets.length === 0 ||
					targets.some((target) => !Number.isFinite(target) || target < 0) ||
					targets.some(
						(target, index) =>
							index > 0 && target <= (targets[index - 1] ?? Number.NEGATIVE_INFINITY)
					) ||
					targets.some((target) => target >= RHYTHM_TAPPING_BEATS)
				) {
					localIssues.push('targets');
				}
				if (localIssues.length > 0) {
					issues.push(
						issue(
							'invalid-rhythm-tapping',
							`Rhythm tapping block in activity ${activity.id} step ${step.id} has invalid parameters (${localIssues.join(', ')})`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'keyboard-block' || block.kind === 'piano-roll-block') {
				const validOctaves =
					block.octaves === undefined ||
					(Number.isInteger(block.octaves) && block.octaves >= 1 && block.octaves <= 8);
				const validStartOctave =
					block.startOctave === undefined ||
					(Number.isInteger(block.startOctave) && block.startOctave >= 0 && block.startOctave <= 8);
				const validShowNoteNames =
					block.showNoteNames === undefined || typeof block.showNoteNames === 'boolean';
				if (!validOctaves || !validStartOctave || !validShowNoteNames) {
					issues.push(
						issue(
							`invalid-${block.kind}`,
							`Interactive ${block.kind} block in activity ${activity.id} step ${step.id} is invalid`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'movable-staff-note') {
				const validInitial =
					block.initialNoteId === undefined ||
					(isNonEmptyString(block.initialNoteId) &&
						spelledNoteFromId(block.initialNoteId) !== undefined);
				if (!validInitial) {
					issues.push(
						issue(
							'invalid-movable-staff-note',
							`Movable staff note block in activity ${activity.id} step ${step.id} is invalid`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'note-playground') {
				const validOctave =
					block.octave === undefined || (Number.isInteger(block.octave) && block.octave >= 0);
				const validNotes =
					block.notes === undefined ||
					(Array.isArray(block.notes) &&
						block.notes.length > 0 &&
						block.notes.every((noteId) => isNonEmptyString(noteId)));
				if (!validOctave || !validNotes) {
					issues.push(
						issue(
							'invalid-note-playground',
							`Note playground block in activity ${activity.id} step ${step.id} is invalid`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'pitch-class-slider') {
				const validNotes =
					block.notes === undefined ||
					(Array.isArray(block.notes) &&
						block.notes.length >= 2 &&
						block.notes.every(
							(noteId) => isNonEmptyString(noteId) && spelledNoteFromId(noteId) !== undefined
						));
				const validInitial =
					block.initialNoteId === undefined ||
					(isNonEmptyString(block.initialNoteId) &&
						spelledNoteFromId(block.initialNoteId) !== undefined &&
						(block.notes === undefined || block.notes.includes(block.initialNoteId)));
				if (!validNotes || !validInitial) {
					issues.push(
						issue(
							'invalid-pitch-class-slider',
							`Pitch-class slider block in activity ${activity.id} step ${step.id} is invalid`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'octave-match-sliders') {
				const validNotes =
					block.notes === undefined ||
					(Array.isArray(block.notes) &&
						block.notes.length >= 2 &&
						block.notes.every(
							(noteId) => isNonEmptyString(noteId) && spelledNoteFromId(noteId) !== undefined
						));
				const validSelectableNotes =
					block.selectableNotes === undefined ||
					(Array.isArray(block.selectableNotes) &&
						block.selectableNotes.length >= 2 &&
						block.selectableNotes.every(
							(noteId) => isNonEmptyString(noteId) && spelledNoteFromId(noteId) !== undefined
						));
				const validReference =
					block.referenceNoteId === undefined ||
					(isNonEmptyString(block.referenceNoteId) &&
						spelledNoteFromId(block.referenceNoteId) !== undefined &&
						(block.notes === undefined ||
							(Array.isArray(block.notes) && block.notes.includes(block.referenceNoteId))));
				const validInitial =
					block.initialNoteId === undefined ||
					(isNonEmptyString(block.initialNoteId) &&
						spelledNoteFromId(block.initialNoteId) !== undefined &&
						(block.selectableNotes === undefined ||
							(Array.isArray(block.selectableNotes) &&
								block.selectableNotes.includes(block.initialNoteId))));
				if (!validNotes || !validSelectableNotes || !validReference || !validInitial) {
					issues.push(
						issue(
							'invalid-octave-match-sliders',
							`Octave-match sliders block in activity ${activity.id} step ${step.id} is invalid`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'frequency-note-slider') {
				const min = block.minFrequency ?? 110;
				const max = block.maxFrequency ?? 880;
				const validRange = Number.isFinite(min) && Number.isFinite(max) && min > 0 && max > min;
				const validInitial =
					block.initialFrequency === undefined ||
					(Number.isFinite(block.initialFrequency) &&
						block.initialFrequency >= min &&
						block.initialFrequency <= max);
				if (!validRange || !validInitial) {
					issues.push(
						issue(
							'invalid-frequency-note-slider',
							`Frequency-to-note slider block in activity ${activity.id} step ${step.id} is invalid`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'note-frequency-buttons') {
				const validNotes =
					block.notes === undefined ||
					(Array.isArray(block.notes) &&
						block.notes.length > 0 &&
						block.notes.every(
							(noteId) => isNonEmptyString(noteId) && spelledNoteFromId(noteId) !== undefined
						));
				const validInitial =
					block.initialNoteId === undefined ||
					(isNonEmptyString(block.initialNoteId) &&
						spelledNoteFromId(block.initialNoteId) !== undefined &&
						(block.notes === undefined || block.notes.includes(block.initialNoteId)));
				if (!validNotes || !validInitial) {
					issues.push(
						issue(
							'invalid-note-frequency-buttons',
							`Note-to-frequency buttons block in activity ${activity.id} step ${step.id} is invalid`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'note-length-slider') {
				const min = block.minSeconds ?? 0.1;
				const max = block.maxSeconds ?? 4;
				const validRange = Number.isFinite(min) && Number.isFinite(max) && min > 0 && max > min;
				const validInitial =
					block.initialSeconds === undefined ||
					(Number.isFinite(block.initialSeconds) &&
						block.initialSeconds >= min &&
						block.initialSeconds <= max);
				if (!validRange || !validInitial) {
					issues.push(
						issue(
							'invalid-note-length-slider',
							`Note length slider block in activity ${activity.id} step ${step.id} is invalid`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'volume-nuances') {
				const validAmplitude =
					block.initialAmplitude === undefined ||
					(Number.isFinite(block.initialAmplitude) &&
						block.initialAmplitude >= 0 &&
						block.initialAmplitude <= 1);
				const validNote =
					block.noteId === undefined ||
					(isNonEmptyString(block.noteId) && spelledNoteFromId(block.noteId) !== undefined);
				if (!validAmplitude || !validNote) {
					issues.push(
						issue(
							'invalid-volume-nuances',
							`Volume/nuances block in activity ${activity.id} step ${step.id} is invalid`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'oscillator') {
				const { frequency, minFrequency, maxFrequency } = block;
				const min = minFrequency ?? 20;
				const max = maxFrequency ?? 20000;
				const invalidRange = min > max || min <= 0;
				const invalidFrequency =
					frequency !== undefined && (frequency < min || frequency > max || frequency <= 0);
				if (invalidRange || invalidFrequency) {
					issues.push(
						issue(
							'invalid-oscillator-range',
							`Oscillator block in activity ${activity.id} step ${step.id} has an invalid frequency range`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'sound-properties') {
				const invalidFrequency =
					block.frequency !== undefined &&
					(!Number.isFinite(block.frequency) || block.frequency <= 0 || block.frequency > 40000);
				const invalidAmplitude =
					block.amplitude !== undefined &&
					(!Number.isFinite(block.amplitude) || block.amplitude < 0 || block.amplitude > 1);
				const invalidWaveform =
					block.waveform !== undefined &&
					!(ACOUSTIC_WAVEFORMS as readonly string[]).includes(block.waveform);
				if (invalidFrequency || invalidAmplitude || invalidWaveform) {
					issues.push(
						issue(
							'invalid-sound-properties',
							`Sound properties block in activity ${activity.id} step ${step.id} has invalid parameters`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'hearing-range') {
				const invalidFrequency =
					block.frequency !== undefined &&
					(!Number.isFinite(block.frequency) || block.frequency <= 0 || block.frequency > 40000);
				if (invalidFrequency) {
					issues.push(
						issue(
							'invalid-hearing-range',
							`Hearing range block in activity ${activity.id} step ${step.id} has an invalid frequency`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'string-experiment') {
				const invalidFundamental =
					block.fundamental !== undefined &&
					(!Number.isFinite(block.fundamental) ||
						block.fundamental <= 0 ||
						block.fundamental > 20000);
				const invalidFraction =
					block.stoppedFraction !== undefined &&
					(!Number.isFinite(block.stoppedFraction) ||
						block.stoppedFraction <= 0 ||
						block.stoppedFraction > 1);
				if (invalidFundamental || invalidFraction) {
					issues.push(
						issue(
							'invalid-string-experiment',
							`String experiment block in activity ${activity.id} step ${step.id} has invalid parameters`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'envelope') {
				const localIssues = validateEnvelope({
					attack: block.attack,
					decay: block.decay,
					sustain: block.sustain,
					release: block.release
				});
				if (block.preset !== undefined && !isEnvelopePresetId(block.preset)) {
					localIssues.push('preset');
				}
				if (block.frequency !== undefined && !isAudibleFrequency(block.frequency)) {
					localIssues.push('frequency');
				}
				if (block.showControls !== undefined && typeof block.showControls !== 'boolean') {
					localIssues.push('showControls');
				}
				if (block.loop !== undefined && typeof block.loop !== 'boolean') {
					localIssues.push('loop');
				}
				if (localIssues.length > 0) {
					issues.push(
						issue(
							'invalid-envelope',
							`Envelope block in activity ${activity.id} step ${step.id} has invalid parameters (${localIssues.join(', ')})`,
							`${path}.blocks`
						)
					);
				}
				continue;
			}
			if (block.kind === 'sound-lab') {
				const localIssues: string[] = [];
				const allowedModes = ['timbre', 'harmonics', 'interference', 'lab', 'waveform', 'noise'];
				if (block.mode !== undefined && !allowedModes.includes(block.mode)) {
					localIssues.push('mode');
				}
				if (block.views !== undefined) {
					const allowedViews = ['waveform', 'spectrum', 'spectrogram'];
					if (
						!Array.isArray(block.views) ||
						block.views.length === 0 ||
						block.views.some((view) => !allowedViews.includes(view))
					) {
						localIssues.push('views');
					}
				}
				if (block.oscillators !== undefined) {
					if (
						!Array.isArray(block.oscillators) ||
						block.oscillators.length === 0 ||
						block.oscillators.length > MAX_OSCILLATORS
					) {
						localIssues.push('oscillator-count');
					} else {
						const ids = new Set<string>();
						for (const oscillator of block.oscillators) {
							if (ids.has(oscillator.id)) localIssues.push('duplicate-oscillator-id');
							ids.add(oscillator.id);
							for (const configIssue of validateOscillatorConfig(oscillator)) {
								localIssues.push(configIssue);
							}
						}
					}
				}
				if (localIssues.length > 0) {
					issues.push(
						issue(
							'invalid-sound-lab',
							`Sound lab block in activity ${activity.id} step ${step.id} has invalid parameters (${localIssues.join(', ')})`,
							`${path}.blocks`
						)
					);
				}
			}
		}
	}
}

function validateExplore(explore: Explore, path: string, issues: ValidationIssue[]): void {
	if (!isLayer(explore.layer)) {
		issues.push(
			issue(
				'invalid-layer',
				`Explore ${explore.id} has an invalid layer ${String(explore.layer)}`,
				`${path}.layer`
			)
		);
	} else {
		validateTradition(explore, `${path}`, issues);
	}
	if (!isNonEmptyString(explore.toolId)) {
		issues.push(
			issue('invalid-tool-id', `Explore ${explore.id} must have a tool id`, `${path}.toolId`)
		);
	}
	if ((explore.requiresNotation as boolean) !== false) {
		issues.push(
			issue(
				'explore-must-not-require-notation',
				`Explore activity ${explore.id} must not require notation`,
				`${path}.requiresNotation`
			)
		);
	}
	validateRepresentationSpec(explore.representations, `Explore ${explore.id}`, path, issues);
}

function validateSectionQuiz(
	quiz: SectionQuiz | undefined,
	section: Section,
	path: string,
	topicIds: Set<string>,
	descendantTopicIds: Set<string>,
	issues: ValidationIssue[]
): void {
	if (!quiz) return;
	if (!isNonEmptyString(quiz.id)) {
		issues.push(
			issue(
				'invalid-section-quiz-id',
				`Section ${section.id} has a quiz without an id`,
				`${path}.id`
			)
		);
	}
	if (quiz.sectionId !== section.id) {
		issues.push(
			issue(
				'section-quiz-section-mismatch',
				`Section quiz ${quiz.id} declares section ${String(quiz.sectionId)} but belongs to ${section.id}`,
				`${path}.sectionId`
			)
		);
	}
	if (typeof quiz.requiresNotation !== 'boolean') {
		issues.push(
			issue(
				'invalid-requires-notation',
				`Section quiz ${quiz.id} must declare whether it requires notation`,
				`${path}.requiresNotation`
			)
		);
	}
	if (quiz.layer !== undefined) {
		if (!isLayer(quiz.layer)) {
			issues.push(
				issue(
					'invalid-layer',
					`Section quiz ${quiz.id} has an invalid layer ${String(quiz.layer)}`,
					`${path}.layer`
				)
			);
		} else {
			validateTradition(
				{ id: quiz.id, layer: quiz.layer, tradition: quiz.tradition },
				path,
				issues
			);
		}
	} else if (quiz.tradition !== undefined) {
		validateTradition({ id: quiz.id, layer: 'cultural', tradition: quiz.tradition }, path, issues);
	}

	if (quiz.questions !== undefined) {
		if (!Array.isArray(quiz.questions)) {
			issues.push(
				issue(
					'invalid-section-quiz-questions',
					`Section quiz ${quiz.id} questions must be an array`,
					`${path}.questions`
				)
			);
		} else if (quiz.questions.length === 0) {
			issues.push(
				issue(
					'empty-section-quiz',
					`Section quiz ${quiz.id} must contain questions`,
					`${path}.questions`
				)
			);
		} else {
			const seenQuestionIds = new Set<string>();
			quiz.questions.forEach((question, index) => {
				const questionPath = `${path}.questions.${index}`;
				if (seenQuestionIds.has(question.id)) {
					issues.push(
						issue(
							'duplicate-section-quiz-question',
							`Section quiz ${quiz.id} repeats question ${question.id}`,
							questionPath
						)
					);
				}
				seenQuestionIds.add(question.id);
				if (topicIds.has(question.topicId) && !descendantTopicIds.has(question.topicId)) {
					issues.push(
						issue(
							'section-quiz-question-out-of-scope',
							`Section quiz ${quiz.id} includes question ${question.id} from topic ${question.topicId} outside section ${section.id}`,
							questionPath
						)
					);
				}
				validateQuestion(
					question,
					`Section quiz ${quiz.id}`,
					questionPath,
					topicIds,
					quiz.requiresNotation,
					issues
				);
			});
		}
	}
}

function collectSectionDescendantTopicIds(catalog: ContentCatalog, sectionId: string): Set<string> {
	return new Set(getSectionDescendantTopics(catalog, sectionId).map((topic) => topic.id));
}

export function validateCatalog(catalog: ContentCatalog): ValidationIssue[] {
	const issues: ValidationIssue[] = [];
	const sectionIds = new Set<string>();
	const topicIds = new Set<string>();
	const activityIds = new Set<string>();

	for (const section of catalog.sections) {
		if (!isNonEmptyString(section.id)) {
			issues.push(issue('invalid-section-id', 'Section is missing an id', 'sections'));
		}
		if (sectionIds.has(section.id) || topicIds.has(section.id)) {
			issues.push(
				issue(
					'duplicate-section-id',
					`Duplicate section id: ${section.id}`,
					`sections.${section.id}`
				)
			);
		}
		sectionIds.add(section.id);
	}
	for (const topic of catalog.topics) {
		if (!isNonEmptyString(topic.id)) {
			issues.push(issue('invalid-topic-id', 'Topic is missing an id', 'topics'));
		}
		if (topicIds.has(topic.id) || sectionIds.has(topic.id)) {
			issues.push(
				issue('duplicate-topic-id', `Duplicate topic id: ${topic.id}`, `topics.${topic.id}`)
			);
		}
		topicIds.add(topic.id);
	}

	for (const section of catalog.sections) {
		if (section.parentId !== undefined) {
			if (!sectionIds.has(section.parentId) || section.parentId === section.id) {
				issues.push(
					issue(
						'missing-parent-section',
						`Section ${section.id} references missing parent ${section.parentId}`,
						`sections.${section.id}.parentId`
					)
				);
			} else {
				const seen = new Set<string>([section.id]);
				let parentId: string | undefined = section.parentId;
				while (parentId) {
					if (seen.has(parentId)) {
						issues.push(
							issue(
								'section-cycle',
								`Section ${section.id} is part of a parent cycle`,
								`sections.${section.id}.parentId`
							)
						);
						break;
					}
					seen.add(parentId);
					parentId = getSection(catalog, parentId)?.parentId;
				}
			}
		}
	}

	for (const topic of catalog.topics) {
		if (topic.parentId === undefined || !sectionIds.has(topic.parentId)) {
			issues.push(
				issue(
					'missing-parent-topic',
					`Topic ${topic.id} references missing parent section ${String(topic.parentId)}`,
					`topics.${topic.id}.parentId`
				)
			);
		}
	}

	function registerActivityId(id: string, path: string, kind: string): void {
		if (!isNonEmptyString(id)) return;
		if (activityIds.has(id)) {
			issues.push(issue('duplicate-activity-id', `Duplicate ${kind} id: ${id}`, path));
		}
		activityIds.add(id);
	}

	for (const section of catalog.sections) {
		const path = `sections.${section.id}`;
		for (const [index, explore] of (section.explore ?? []).entries()) {
			registerActivityId(explore.id, `${path}.explore.${index}`, 'explore');
			validateExplore(explore, `${path}.explore.${index}`, issues);
		}
		if (section.quiz) {
			registerActivityId(section.quiz.id, `${path}.quiz`, 'section quiz');
			validateSectionQuiz(
				section.quiz,
				section,
				`${path}.quiz`,
				topicIds,
				collectSectionDescendantTopicIds(catalog, section.id),
				issues
			);
		}
	}

	for (const topic of catalog.topics) {
		const path = `topics.${topic.id}`;
		const activity = topic.activity;
		if ((topic as { explore?: unknown }).explore !== undefined) {
			issues.push(
				issue(
					'topic-explore-not-allowed',
					`Topic ${topic.id} must not carry Explore activities; Explore belongs to Sections`,
					`${path}.explore`
				)
			);
		}
		if (!activity) {
			issues.push(
				issue(
					'missing-activity',
					`Topic ${topic.id} must carry a mixed activity`,
					`${path}.activity`
				)
			);
			continue;
		}
		const activityPath = `${path}.activity`;
		registerActivityId(activity.id, activityPath, 'activity');
		if (!isLayer(activity.layer)) {
			issues.push(
				issue(
					'invalid-layer',
					`Activity ${activity.id} has an invalid layer ${String(activity.layer)}`,
					`${activityPath}.layer`
				)
			);
		} else {
			validateTradition(activity, activityPath, issues);
		}
		if (typeof activity.requiresNotation !== 'boolean') {
			issues.push(
				issue(
					'invalid-requires-notation',
					`Activity ${activity.id} must declare whether it requires notation`,
					`${activityPath}.requiresNotation`
				)
			);
		}
		if (activity.topicId !== topic.id || !topicIds.has(activity.topicId)) {
			issues.push(
				issue(
					'activity-topic-mismatch',
					`Activity ${activity.id} declares topic ${String(activity.topicId)} but belongs to ${topic.id}`,
					`${activityPath}.topicId`
				)
			);
		}
		if (!activity.topicId || !topicIds.has(activity.topicId)) {
			issues.push(
				issue(
					'unknown-activity-topic',
					`Activity ${activity.id} references missing topic ${String(activity.topicId)}`,
					`${activityPath}.topicId`
				)
			);
		}
		if (activity.quizConfig !== undefined) {
			const config = activity.quizConfig;
			if (
				!config ||
				typeof config !== 'object' ||
				!Number.isInteger(config.length) ||
				config.length < 1
			) {
				issues.push(
					issue(
						'invalid-quiz-config',
						`Activity ${activity.id} quizConfig length must be a positive integer`,
						`${activityPath}.quizConfig.length`
					)
				);
			}
			if (config && config.difficulty !== undefined && !isQuestionDifficulty(config.difficulty)) {
				issues.push(
					issue(
						'invalid-quiz-config',
						`Activity ${activity.id} quizConfig difficulty ${String(config.difficulty)} is invalid`,
						`${activityPath}.quizConfig.difficulty`
					)
				);
			}
		}

		const poolQuestions = activity.pool?.questions;
		if (!Array.isArray(poolQuestions)) {
			issues.push(
				issue(
					'invalid-question-pool',
					`Activity ${activity.id} must declare a Question pool`,
					`${activityPath}.pool`
				)
			);
		} else {
			const poolQuestionIds = new Set<string>();
			poolQuestions.forEach((question, index) => {
				const questionPath = `${activityPath}.pool.questions.${index}`;
				if (poolQuestionIds.has(question.id)) {
					issues.push(
						issue(
							'duplicate-question-id',
							`Duplicate question id ${question.id} in activity ${activity.id}`,
							questionPath
						)
					);
				}
				poolQuestionIds.add(question.id);
				if (topicIds.has(question.topicId) && question.topicId !== topic.id) {
					issues.push(
						issue(
							'activity-topic-mismatch',
							`Question ${question.id} belongs to topic ${question.topicId}, not ${topic.id}`,
							`${questionPath}.topicId`
						)
					);
				}
				validateQuestion(
					question,
					`Activity ${activity.id}`,
					questionPath,
					topicIds,
					activity.requiresNotation,
					issues
				);
			});
			validateTutorialSteps(activity, poolQuestionIds, topicIds, issues);
		}
	}

	return issues;
}
