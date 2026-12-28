import type { Question } from './catalog';
import { spelledNoteFromId, type SpelledNote } from './intervals';

export const AUDITORY_COMPARISON_ANSWERS = ['first', 'second', 'equal'] as const;

export type AuditoryComparisonAnswer = (typeof AUDITORY_COMPARISON_ANSWERS)[number];

export type AuditoryComparison = {
	first: SpelledNote;
	second: SpelledNote;
	relation: AuditoryComparisonAnswer;
};

export function isAuditoryComparisonAnswer(value: unknown): value is AuditoryComparisonAnswer {
	return (
		typeof value === 'string' && (AUDITORY_COMPARISON_ANSWERS as readonly string[]).includes(value)
	);
}

/**
 * Compares two pitched notes by height. `first` means the first note is higher,
 * `second` means the second note is higher, and `equal` means both share the same pitch.
 */
export function auditoryComparisonRelation(
	first: SpelledNote,
	second: SpelledNote
): AuditoryComparisonAnswer {
	if (first.midi > second.midi) return 'first';
	if (second.midi > first.midi) return 'second';
	return 'equal';
}

/** Reads the two pitched notes and their relation from an auditory comparison Question. */
export function getAuditoryComparison(
	question: Pick<Question, 'parameters'>
): AuditoryComparison | undefined {
	const parameters = question.parameters;
	if (!parameters || parameters.kind !== 'auditory-comparison') return undefined;
	const firstNoteId = parameters.firstNoteId;
	const secondNoteId = parameters.secondNoteId;
	if (typeof firstNoteId !== 'string' || typeof secondNoteId !== 'string') return undefined;
	const first = spelledNoteFromId(firstNoteId);
	const second = spelledNoteFromId(secondNoteId);
	if (!first || !second) return undefined;
	return { first, second, relation: auditoryComparisonRelation(first, second) };
}
