import type { Chord, ChordNote } from './chords';
import type { SpelledNote } from './intervals';
import type { NoteInfo } from './notes';
import type { ChoiceOption, Question } from './types';

export type ComparePitchPayload = {
	kind: 'compare-pitch';
	firstFrequencyHz: number;
	secondFrequencyHz: number;
};

export type IdentifyNotePayload = {
	kind: 'identify-note';
	note: NoteInfo;
	options: ChoiceOption[];
};

export type ConstructNotePayload = {
	kind: 'construct-note';
	target: NoteInfo;
	choices: NoteInfo[];
};

export type IdentifyChordPayload = {
	kind: 'identify-chord';
	chord: Chord;
	options: ChoiceOption[];
};

export type ConstructChordPayload = {
	kind: 'construct-chord';
	target: Chord;
	choices: ChordNote[];
};

export type FixChordPayload = {
	kind: 'fix-chord';
	target: Chord;
	presentedNotes: ChordNote[];
	wrongNoteId: string;
	choices: ChordNote[];
};

export type IdentifyIntervalPayload = {
	kind: 'identify-interval';
	notes: [SpelledNote, SpelledNote];
	options: ChoiceOption[];
};

export type ConstructIntervalPayload = {
	kind: 'construct-interval';
	root: SpelledNote;
	natureId: string;
	target: SpelledNote;
	choices: SpelledNote[];
};

export type IntervalPayloadPair = {
	root: SpelledNote;
	second: SpelledNote;
	natureId: string;
	semitones: number;
};

export type CompareIntervalPayload = {
	kind: 'compare-interval';
	first: IntervalPayloadPair;
	second: IntervalPayloadPair;
	options: ChoiceOption[];
};

export type ConceptChoicePayload = {
	kind: 'concept-choice';
	promptKey: string;
	options: ChoiceOption[];
};

export type QuestionPayload =
	| ComparePitchPayload
	| IdentifyNotePayload
	| ConstructNotePayload
	| IdentifyChordPayload
	| ConstructChordPayload
	| FixChordPayload
	| IdentifyIntervalPayload
	| ConstructIntervalPayload
	| CompareIntervalPayload
	| ConceptChoicePayload;

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOptions(value: Record<string, unknown>): value is Record<string, unknown> & {
	options: ChoiceOption[];
} {
	return (
		Array.isArray(value.options) &&
		value.options.every(
			(option) =>
				isRecord(option) && typeof option.id === 'string' && typeof option.text === 'string'
		)
	);
}

/**
 * Single typed parser for every generated Question payload. UI routes, prompt
 * labels and audio playback all narrow payloads through this function instead
 * of re-implementing per-kind guards.
 */
export function parseQuestionPayload(question: Question | undefined): QuestionPayload | undefined {
	if (!question) return undefined;
	const payload = question.statement.payload;
	if (!isRecord(payload) || typeof payload.kind !== 'string') return undefined;

	switch (payload.kind) {
		case 'compare-pitch':
			if (
				typeof payload.firstFrequencyHz === 'number' &&
				typeof payload.secondFrequencyHz === 'number'
			) {
				return payload as ComparePitchPayload;
			}
			return undefined;
		case 'identify-note':
			if (isRecord(payload.note) && hasOptions(payload)) {
				return payload as IdentifyNotePayload;
			}
			return undefined;
		case 'construct-note':
			if (isRecord(payload.target) && Array.isArray(payload.choices)) {
				return payload as ConstructNotePayload;
			}
			return undefined;
		case 'identify-chord':
			if (isRecord(payload.chord) && hasOptions(payload)) {
				return payload as IdentifyChordPayload;
			}
			return undefined;
		case 'construct-chord':
			if (isRecord(payload.target) && Array.isArray(payload.choices)) {
				return payload as ConstructChordPayload;
			}
			return undefined;
		case 'fix-chord':
			if (
				isRecord(payload.target) &&
				Array.isArray(payload.presentedNotes) &&
				typeof payload.wrongNoteId === 'string' &&
				Array.isArray(payload.choices)
			) {
				return payload as FixChordPayload;
			}
			return undefined;
		case 'identify-interval':
			if (Array.isArray(payload.notes) && payload.notes.length === 2 && hasOptions(payload)) {
				return payload as IdentifyIntervalPayload;
			}
			return undefined;
		case 'construct-interval':
			if (
				isRecord(payload.root) &&
				isRecord(payload.target) &&
				typeof payload.natureId === 'string' &&
				Array.isArray(payload.choices)
			) {
				return payload as ConstructIntervalPayload;
			}
			return undefined;
		case 'compare-interval':
			if (isRecord(payload.first) && isRecord(payload.second) && hasOptions(payload)) {
				return payload as CompareIntervalPayload;
			}
			return undefined;
		case 'concept-choice':
			if (typeof payload.promptKey === 'string' && hasOptions(payload)) {
				return payload as ConceptChoicePayload;
			}
			return undefined;
		default:
			return undefined;
	}
}

function idPart(value: string | number): string {
	return String(value).replaceAll(' ', '_').replaceAll('|', '/');
}

/**
 * Builds a stable, semantic Question id that does not depend on the session
 * seed or the question's index: the same logical question always gets the same
 * id so Review items update and Pinned questions dedupe across sessions.
 */
export function stableQuestionId(prefix: string, ...parts: Array<string | number>): string {
	const suffix = parts.map(idPart).join('-');
	return suffix.length > 0 ? `${prefix}-${suffix}` : prefix;
}

export function uniqueQuestionId(baseId: string, used: Set<string>, occurrence: number): string {
	let candidate = baseId;
	if (used.has(candidate)) {
		candidate = `${baseId}~${occurrence}`;
		let extra = 2;
		while (used.has(candidate)) {
			candidate = `${baseId}~${occurrence}-${extra}`;
			extra += 1;
		}
	}
	used.add(candidate);
	return candidate;
}
