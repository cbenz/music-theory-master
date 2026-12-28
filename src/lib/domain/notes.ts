import { Note as TonalNote } from 'tonal';

export const NOTE_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;

export const CHROMATIC_NOTE_NAMES = [
	'C',
	'C#',
	'D',
	'D#',
	'E',
	'F',
	'F#',
	'G',
	'G#',
	'A',
	'A#',
	'B'
] as const;

/** Chromatic pitched note ids for a span of octaves, starting at C of `startOctave`. */
export function chromaticNoteIds(startOctave = 4, octaves = 1): string[] {
	const count = Math.max(1, Math.trunc(octaves));
	const firstOctave = Math.trunc(startOctave);
	const ids: string[] = [];
	for (let offset = 0; offset < count; offset += 1) {
		for (const name of CHROMATIC_NOTE_NAMES) {
			ids.push(`${name}${firstOctave + offset}`);
		}
	}
	return ids;
}

export const PITCH_CLASS_SLIDER_NOTE_IDS = chromaticNoteIds(4, 1) as [
	'C4',
	'C#4',
	'D4',
	'D#4',
	'E4',
	'F4',
	'F#4',
	'G4',
	'G#4',
	'A4',
	'A#4',
	'B4'
];

export type NoteName = (typeof NOTE_NAMES)[number];

export const SOLFEGE_SYLLABLES: Record<NoteName, string> = {
	C: 'do',
	D: 're',
	E: 'mi',
	F: 'fa',
	G: 'sol',
	A: 'la',
	B: 'si'
};

export const DEGREE_BY_NOTE_NAME: Record<NoteName, number> = {
	C: 1,
	D: 2,
	E: 3,
	F: 4,
	G: 5,
	A: 6,
	B: 7
};

const SEMITONE_BY_NOTE_NAME: Record<NoteName, number> = {
	C: 0,
	D: 2,
	E: 4,
	F: 5,
	G: 7,
	A: 9,
	B: 11
};

export type NoteInfo = {
	id: string;
	name: NoteName;
	octave: number;
	pitchClass: number;
	midi: number;
	frequencyHz: number;
	degree: number;
	solfege: string;
};

export function isNoteName(value: unknown): value is NoteName {
	return typeof value === 'string' && (NOTE_NAMES as readonly string[]).includes(value);
}

export function createNote(name: NoteName, octave = 4): NoteInfo {
	const pitchClass = SEMITONE_BY_NOTE_NAME[name];
	const tonalNote = TonalNote.get(`${name}${octave}`);
	const midi = tonalNote.midi ?? 12 * (octave + 1) + pitchClass;
	const frequencyHz = tonalNote.freq ?? 440 * 2 ** ((midi - 69) / 12);
	return {
		id: `${name}${octave}`,
		name,
		octave,
		pitchClass,
		midi,
		frequencyHz,
		degree: DEGREE_BY_NOTE_NAME[name],
		solfege: SOLFEGE_SYLLABLES[name]
	};
}

export function notesInOctave(octave = 4): NoteInfo[] {
	return NOTE_NAMES.map((name) => createNote(name, octave));
}

export function parseNoteId(noteId: string): { name: NoteName; octave: number } | undefined {
	const match = /^([A-G])(-?\d+)$/.exec(noteId);
	if (!match) return undefined;
	const name = match[1];
	const octave = Number(match[2]);
	if (!isNoteName(name) || !Number.isInteger(octave)) return undefined;
	return { name, octave };
}

export function noteFromId(noteId: string): NoteInfo | undefined {
	const parsed = parseNoteId(noteId);
	return parsed ? createNote(parsed.name, parsed.octave) : undefined;
}
