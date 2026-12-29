import { normalizeRepresentation } from './representations';
import type { GeneratorKind } from './object-generators';
import type { CanonicalRepresentation, Representation, ValidationIssue } from './types';

export type AnswerControlId =
	| 'note-selector'
	| 'interval-selector'
	| 'chord-selector'
	| 'note-builder'
	| 'interval-builder'
	| 'chord-builder'
	| 'choice-selector'
	| 'number-input'
	| 'note-dictation'
	| 'written-rhythm-dictation'
	| 'tapped-rhythm-dictation'
	| 'long-rhythm-dictation';
export type AnswerControlFamily = 'selector' | 'builder' | 'choice' | 'number' | 'dictation';
export type AnswerControlSelection = 'single' | 'multi';

export type AnswerControlDefinition = {
	id: AnswerControlId;
	family: AnswerControlFamily;
	generatorKind?: GeneratorKind;
	selection: AnswerControlSelection;
	representations: readonly CanonicalRepresentation[];
	messageKey: string;
};

export const SELECTOR_ANSWER_CONTROL_IDS: readonly AnswerControlId[] = [
	'note-selector',
	'interval-selector',
	'chord-selector'
];

export const BUILDER_ANSWER_CONTROL_IDS: readonly AnswerControlId[] = [
	'note-builder',
	'interval-builder',
	'chord-builder'
];

export const PROMPT_ANSWER_CONTROL_IDS: readonly AnswerControlId[] = [
	'choice-selector',
	'number-input'
];

export const DICTATION_ANSWER_CONTROL_IDS: readonly AnswerControlId[] = [
	'note-dictation',
	'written-rhythm-dictation',
	'tapped-rhythm-dictation',
	'long-rhythm-dictation'
];

export const ANSWER_CONTROL_IDS: readonly AnswerControlId[] = [
	...SELECTOR_ANSWER_CONTROL_IDS,
	...BUILDER_ANSWER_CONTROL_IDS,
	...PROMPT_ANSWER_CONTROL_IDS,
	...DICTATION_ANSWER_CONTROL_IDS
];

const SELECTOR_REPRESENTATIONS: readonly CanonicalRepresentation[] = [
	'keyboard',
	'staff',
	'fretboard',
	'chromatic-circle',
	'degrees',
	'solfege',
	'audio'
];

const BUILDER_REPRESENTATIONS: readonly CanonicalRepresentation[] = ['keyboard', 'piano-roll'];

const PROMPT_REPRESENTATIONS: readonly CanonicalRepresentation[] = SELECTOR_REPRESENTATIONS;

/**
 * Single source of compatibility between Answer controls and Representation
 * surfaces. A Representation that is not listed for a control cannot carry
 * that control's answer.
 */
export const ANSWER_CONTROL_REGISTRY: Record<AnswerControlId, AnswerControlDefinition> = {
	'note-selector': {
		id: 'note-selector',
		family: 'selector',
		generatorKind: 'note',
		selection: 'single',
		representations: SELECTOR_REPRESENTATIONS,
		messageKey: 'answer_control_note_selector'
	},
	'interval-selector': {
		id: 'interval-selector',
		family: 'selector',
		generatorKind: 'interval',
		selection: 'single',
		representations: SELECTOR_REPRESENTATIONS,
		messageKey: 'answer_control_interval_selector'
	},
	'chord-selector': {
		id: 'chord-selector',
		family: 'selector',
		generatorKind: 'chord',
		selection: 'multi',
		representations: ['keyboard', 'staff', 'degrees', 'solfege'],
		messageKey: 'answer_control_chord_selector'
	},
	'note-builder': {
		id: 'note-builder',
		family: 'builder',
		generatorKind: 'note',
		selection: 'single',
		representations: BUILDER_REPRESENTATIONS,
		messageKey: 'answer_control_note_builder'
	},
	'interval-builder': {
		id: 'interval-builder',
		family: 'builder',
		generatorKind: 'interval',
		selection: 'multi',
		representations: BUILDER_REPRESENTATIONS,
		messageKey: 'answer_control_interval_builder'
	},
	'chord-builder': {
		id: 'chord-builder',
		family: 'builder',
		generatorKind: 'chord',
		selection: 'multi',
		representations: BUILDER_REPRESENTATIONS,
		messageKey: 'answer_control_chord_builder'
	},
	'choice-selector': {
		id: 'choice-selector',
		family: 'choice',
		selection: 'single',
		representations: PROMPT_REPRESENTATIONS,
		messageKey: 'answer_control_choice_selector'
	},
	'number-input': {
		id: 'number-input',
		family: 'number',
		selection: 'single',
		representations: PROMPT_REPRESENTATIONS,
		messageKey: 'answer_control_number_input'
	},
	'note-dictation': {
		id: 'note-dictation',
		family: 'dictation',
		generatorKind: 'note-dictation',
		selection: 'multi',
		representations: ['piano-roll'],
		messageKey: 'answer_control_note_dictation'
	},
	'written-rhythm-dictation': {
		id: 'written-rhythm-dictation',
		family: 'dictation',
		generatorKind: 'written-rhythm-dictation',
		selection: 'multi',
		representations: ['piano-roll'],
		messageKey: 'answer_control_written_rhythm_dictation'
	},
	'tapped-rhythm-dictation': {
		id: 'tapped-rhythm-dictation',
		family: 'dictation',
		generatorKind: 'tapped-rhythm-dictation',
		selection: 'multi',
		representations: ['audio', 'staff', 'piano-roll'],
		messageKey: 'answer_control_tapped_rhythm_dictation'
	},
	'long-rhythm-dictation': {
		id: 'long-rhythm-dictation',
		family: 'dictation',
		generatorKind: 'long-rhythm-dictation',
		selection: 'multi',
		representations: ['audio', 'staff', 'piano-roll'],
		messageKey: 'answer_control_long_rhythm_dictation'
	}
};

export function isSelectorAnswerControl(control: AnswerControlId): boolean {
	return ANSWER_CONTROL_REGISTRY[control].family === 'selector';
}

export function isBuilderAnswerControl(control: AnswerControlId): boolean {
	return ANSWER_CONTROL_REGISTRY[control].family === 'builder';
}

export function isPromptAnswerControl(control: AnswerControlId): boolean {
	const family = ANSWER_CONTROL_REGISTRY[control].family;
	return family === 'choice' || family === 'number';
}

export function isDictationAnswerControl(control: AnswerControlId): boolean {
	return ANSWER_CONTROL_REGISTRY[control].family === 'dictation';
}

export function isAnswerControlId(value: unknown): value is AnswerControlId {
	return typeof value === 'string' && (ANSWER_CONTROL_IDS as readonly string[]).includes(value);
}

export function getAnswerControlDefinition(id: AnswerControlId): AnswerControlDefinition {
	return ANSWER_CONTROL_REGISTRY[id];
}

export function getCompatibleRepresentations(
	control: AnswerControlId
): readonly CanonicalRepresentation[] {
	return ANSWER_CONTROL_REGISTRY[control].representations;
}

export function getCompatibleAnswerControls(representation: Representation): AnswerControlId[] {
	const canonical = normalizeRepresentation(representation);
	return ANSWER_CONTROL_IDS.filter((control) =>
		ANSWER_CONTROL_REGISTRY[control].representations.includes(canonical)
	);
}

export function isAnswerControlCompatible(
	control: AnswerControlId,
	representation: Representation
): boolean {
	const canonical = normalizeRepresentation(representation);
	return ANSWER_CONTROL_REGISTRY[control].representations.includes(canonical);
}

export function resolveAnswerControlRepresentation(
	control: AnswerControlId,
	allowed: readonly Representation[]
): CanonicalRepresentation | undefined {
	for (const representation of allowed) {
		if (!isRepresentationInput(representation)) continue;
		if (isAnswerControlCompatible(control, representation)) {
			return normalizeRepresentation(representation);
		}
	}
	return undefined;
}

function isRepresentationInput(value: unknown): value is Representation {
	return typeof value === 'string' && value.length > 0;
}

export function validateAnswerControlPair(
	control: AnswerControlId,
	representation: Representation,
	path?: string
): ValidationIssue[] {
	if (isAnswerControlCompatible(control, representation)) return [];
	return [
		{
			code: 'incompatible-answer-control-representation',
			message: `Answer control ${control} cannot use representation ${String(representation)}`,
			...(path ? { path } : {})
		}
	];
}

export function validateQuestionAnswerControl(
	question: { answerControl?: unknown; representations?: readonly Representation[] },
	path?: string
): ValidationIssue[] {
	if (question.answerControl === undefined) return [];
	if (!isAnswerControlId(question.answerControl)) {
		return [
			{
				code: 'invalid-answer-control',
				message: `Question uses unknown Answer control ${JSON.stringify(question.answerControl) ?? 'unknown'}`,
				...(path ? { path } : {})
			}
		];
	}
	const representations = Array.isArray(question.representations) ? question.representations : [];
	if (resolveAnswerControlRepresentation(question.answerControl, representations) !== undefined) {
		return [];
	}
	return [
		{
			code: 'incompatible-answer-control-representation',
			message: `Answer control ${question.answerControl} has no compatible representation in the Question`,
			...(path ? { path } : {})
		}
	];
}
