import type { Question } from './catalog';
import type { ChoiceOption } from './types';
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

export const NOTE_PITCH_RELATIONS = ['higher', 'lower'] as const;

export type NotePitchRelation = (typeof NOTE_PITCH_RELATIONS)[number];

export const NOTE_COMPARISON_SURFACES = ['buttons', 'keyboard'] as const;

export type NoteComparisonSurface = (typeof NOTE_COMPARISON_SURFACES)[number];

export type NoteRelationTarget = {
	reference: SpelledNote;
	relation: NotePitchRelation;
};

export type VisualNoteComparison = NoteRelationTarget & {
	surface: NoteComparisonSurface;
	options: ChoiceOption[];
	octaves?: number[];
	showNoteNames: boolean;
};

export type NoteConstruction = NoteRelationTarget & {
	octaves?: number[];
};

export function isNotePitchRelation(value: unknown): value is NotePitchRelation {
	return typeof value === 'string' && (NOTE_PITCH_RELATIONS as readonly string[]).includes(value);
}

/** True when `candidate` is strictly higher or lower than `reference`. */
export function noteRelationSatisfied(
	reference: SpelledNote,
	candidate: SpelledNote,
	relation: NotePitchRelation
): boolean {
	return relation === 'higher' ? candidate.midi > reference.midi : candidate.midi < reference.midi;
}

function parseOctaves(value: unknown): number[] | undefined {
	if (!Array.isArray(value) || value.length === 0) return undefined;
	const octaves = value.filter(
		(octave): octave is number =>
			typeof octave === 'number' && Number.isInteger(octave) && octave >= 0 && octave <= 9
	);
	return octaves.length === value.length ? octaves : undefined;
}

function parseChoiceOptions(value: unknown): ChoiceOption[] | undefined {
	if (!Array.isArray(value) || value.length === 0) return undefined;
	const options: ChoiceOption[] = [];
	for (const entry of value) {
		if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return undefined;
		const record = entry as Record<string, unknown>;
		if (typeof record.id !== 'string' || record.id.length === 0) return undefined;
		if (typeof record.text !== 'string' && typeof record.messageKey !== 'string') return undefined;
		options.push({
			id: record.id,
			...(typeof record.text === 'string' ? { text: record.text } : {}),
			...(typeof record.messageKey === 'string' ? { messageKey: record.messageKey } : {})
		});
	}
	return options;
}

/**
 * Reads the shown note and the asked higher/lower relation from a Question's
 * parameters and expected answer. Used by visual comparison and construction.
 */
export function getNoteRelationTarget(
	question: Pick<Question, 'parameters' | 'expectedAnswer'>
): NoteRelationTarget | undefined {
	const parameters = question.parameters;
	if (!parameters) return undefined;
	const referenceNoteId = parameters.referenceNoteId;
	if (typeof referenceNoteId !== 'string') return undefined;
	const reference = spelledNoteFromId(referenceNoteId);
	if (!reference) return undefined;
	const relation = question.expectedAnswer?.value;
	if (!isNotePitchRelation(relation)) return undefined;
	return { reference, relation };
}

export function getVisualNoteComparison(
	question: Pick<Question, 'parameters' | 'expectedAnswer'>
): VisualNoteComparison | undefined {
	if (question.parameters?.kind !== 'visual-comparison') return undefined;
	const target = getNoteRelationTarget(question);
	if (!target) return undefined;
	const surface: NoteComparisonSurface =
		question.parameters.surface === 'keyboard' ? 'keyboard' : 'buttons';
	const options = parseChoiceOptions(question.parameters.options) ?? [];
	if (surface === 'buttons' && options.length < 2) return undefined;
	return {
		...target,
		surface,
		options,
		...(parseOctaves(question.parameters.octaves)
			? { octaves: parseOctaves(question.parameters.octaves) }
			: {}),
		showNoteNames: question.parameters.showNoteNames !== false
	};
}

export function getNoteConstruction(
	question: Pick<Question, 'parameters' | 'expectedAnswer'>
): NoteConstruction | undefined {
	if (question.parameters?.kind !== 'note-construction') return undefined;
	const target = getNoteRelationTarget(question);
	if (!target) return undefined;
	const octaves = parseOctaves(question.parameters.octaves);
	return { ...target, ...(octaves ? { octaves } : {}) };
}
