import { normalizeRepresentation } from './representations';
import type { CanonicalRepresentation, Representation, ValidationIssue } from './types';

export type AnswerControlId = 'note-selector' | 'chord-selector';
export type AnswerControlSelection = 'single' | 'multi';

export type AnswerControlDefinition = {
	id: AnswerControlId;
	selection: AnswerControlSelection;
	representations: readonly CanonicalRepresentation[];
	messageKey: string;
};

export const ANSWER_CONTROL_IDS: readonly AnswerControlId[] = ['note-selector', 'chord-selector'];

/**
 * Single source of compatibility between Answer controls and Representation
 * surfaces. A Representation that is not listed for a control cannot carry
 * that control's answer.
 */
export const ANSWER_CONTROL_REGISTRY: Record<AnswerControlId, AnswerControlDefinition> = {
	'note-selector': {
		id: 'note-selector',
		selection: 'single',
		representations: [
			'keyboard',
			'staff',
			'fretboard',
			'chromatic-circle',
			'degrees',
			'solfege',
			'audio'
		],
		messageKey: 'answer_control_note_selector'
	},
	'chord-selector': {
		id: 'chord-selector',
		selection: 'multi',
		representations: ['keyboard', 'staff', 'piano-roll', 'degrees', 'solfege'],
		messageKey: 'answer_control_chord_selector'
	}
};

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
