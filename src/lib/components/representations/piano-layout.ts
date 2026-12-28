import {
	createSpelledNote,
	spelledNoteFromId,
	type NoteInfo,
	type SpelledNote
} from '#lib/domain/index.ts';

export type RepresentationNote = NoteInfo | SpelledNote;

export type TimeScale = 'seconds' | 'beats' | 'bars';

export type PianoRollMode = 'pitched' | 'rhythm';

export type PianoRollEvent = {
	/** Stable event identifier, distinct even for events sharing a pitch. */
	id: string;
	note: RepresentationNote;
	/** Start position on the time axis, in the active time scale unit. */
	start: number;
	/** Duration on the time axis, in the active time scale unit. */
	duration: number;
	/** Pre-filled event protected from move, resize and delete in editing mode. */
	readonly?: boolean;
};

export type PianoKey = {
	id: string;
	name: string;
	octave: number;
	midi: number;
	pitchClass: number;
	isBlack: boolean;
	leftPercent?: number;
	available: boolean;
	note: RepresentationNote;
};

const WHITE_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
const BLACK_KEY_DEFINITIONS = [
	{ afterLetter: 'C', letter: 'C', accidental: 1 },
	{ afterLetter: 'D', letter: 'D', accidental: 1 },
	{ afterLetter: 'F', letter: 'F', accidental: 1 },
	{ afterLetter: 'G', letter: 'G', accidental: 1 },
	{ afterLetter: 'A', letter: 'A', accidental: 1 }
] as const;

function noteForLetter(
	notes: readonly RepresentationNote[],
	letter: (typeof WHITE_LETTERS)[number],
	accidental: number,
	octave: number
): RepresentationNote {
	const spelled = createSpelledNote(letter, accidental, octave);
	return (
		notes.find((candidate) => candidate.id === spelled.id) ??
		notes.find((candidate) => candidate.midi === spelled.midi) ??
		spelled
	);
}

export function buildPianoKeys(
	notes: readonly RepresentationNote[],
	options: { allowAllKeys?: boolean } = {}
): { whiteKeys: PianoKey[]; blackKeys: PianoKey[] } {
	const allowAllKeys = options.allowAllKeys === true;
	const octaves = notes.map((note) => note.octave);
	const minOctave = octaves.length > 0 ? Math.min(...octaves) : 4;
	const maxOctave = octaves.length > 0 ? Math.max(...octaves) : 4;
	const availableIds = new Set(notes.map((note) => note.id));
	const availableMidis = new Set(notes.map((note) => note.midi));

	const whiteKeys: PianoKey[] = [];
	for (let octave = minOctave; octave <= maxOctave; octave += 1) {
		for (const letter of WHITE_LETTERS) {
			const note = noteForLetter(notes, letter, 0, octave);
			whiteKeys.push({
				id: note.id,
				name: note.name,
				octave: note.octave,
				midi: note.midi,
				pitchClass: note.pitchClass,
				isBlack: false,
				available: allowAllKeys || availableIds.has(note.id) || availableMidis.has(note.midi),
				note
			});
		}
	}

	const blackKeys: PianoKey[] = [];
	for (let octave = minOctave; octave <= maxOctave; octave += 1) {
		for (const definition of BLACK_KEY_DEFINITIONS) {
			const note = noteForLetter(notes, definition.letter, definition.accidental, octave);
			const whiteIndex = (octave - minOctave) * 7 + WHITE_LETTERS.indexOf(definition.afterLetter);
			blackKeys.push({
				id: note.id,
				name: note.name,
				octave: note.octave,
				midi: note.midi,
				pitchClass: note.pitchClass,
				isBlack: true,
				leftPercent: ((whiteIndex + 1) / whiteKeys.length) * 100,
				available: allowAllKeys || availableIds.has(note.id) || availableMidis.has(note.midi),
				note
			});
		}
	}

	return { whiteKeys, blackKeys };
}

export type PianoRollPitchRow = {
	key: string;
	note: RepresentationNote | null;
};

export function eventsOverlap(left: PianoRollEvent, right: PianoRollEvent): boolean {
	return left.start < right.start + right.duration && right.start < left.start + left.duration;
}

export function findOverlappingEventIds(events: readonly PianoRollEvent[]): Set<string> {
	const ids = new Set<string>();
	for (let index = 0; index < events.length; index += 1) {
		const left = events[index];
		if (!left) continue;
		for (let otherIndex = index + 1; otherIndex < events.length; otherIndex += 1) {
			const right = events[otherIndex];
			if (!right) continue;
			if (eventsOverlap(left, right)) {
				ids.add(left.id);
				ids.add(right.id);
			}
		}
	}
	return ids;
}

export function isAccidentalRepresentationNote(note: RepresentationNote): boolean {
	const spelled = spelledNoteFromId(note.id);
	if (spelled) return spelled.accidental !== 0;
	return ![0, 2, 4, 5, 7, 9, 11].includes(note.pitchClass);
}

export function buildPianoRollPitchRows(
	notes: readonly RepresentationNote[],
	options: {
		displayedNoteIds?: readonly string[];
		mode?: PianoRollMode;
		timeline?: boolean;
	} = {}
): PianoRollPitchRow[] {
	const { displayedNoteIds, mode = 'pitched', timeline = true } = options;
	const ordered = [...notes].sort((left, right) => right.midi - left.midi);
	const seen = new Set<string>();
	const unique: RepresentationNote[] = [];
	for (const note of ordered) {
		const key = `${note.id}-${note.midi}`;
		if (seen.has(key)) continue;
		seen.add(key);
		unique.push(note);
	}
	if (timeline && mode === 'rhythm') {
		return [{ key: 'rhythm', note: null }];
	}
	if (displayedNoteIds) {
		const byId = new Map(unique.map((note) => [note.id, note]));
		return displayedNoteIds
			.map((id) => byId.get(id))
			.filter((note): note is RepresentationNote => note !== undefined)
			.map((note) => ({ key: note.id, note }));
	}
	return unique.map((note) => ({ key: note.id, note }));
}
