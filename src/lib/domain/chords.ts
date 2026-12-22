import { NOTE_NAMES, type NoteName } from './notes';

export const CHORD_TYPES = [
	{
		id: 'major',
		family: 'triad',
		intervals: [0, 4, 7],
		chordDegrees: [1, 3, 5],
		symbolSuffix: ''
	},
	{
		id: 'minor',
		family: 'triad',
		intervals: [0, 3, 7],
		chordDegrees: [1, 3, 5],
		symbolSuffix: 'm'
	},
	{
		id: 'diminished',
		family: 'triad',
		intervals: [0, 3, 6],
		chordDegrees: [1, 3, 5],
		symbolSuffix: 'dim'
	},
	{
		id: 'augmented',
		family: 'triad',
		intervals: [0, 4, 8],
		chordDegrees: [1, 3, 5],
		symbolSuffix: 'aug'
	},
	{
		id: 'major7',
		family: 'seventh',
		intervals: [0, 4, 7, 11],
		chordDegrees: [1, 3, 5, 7],
		symbolSuffix: 'maj7'
	},
	{
		id: 'dominant7',
		family: 'seventh',
		intervals: [0, 4, 7, 10],
		chordDegrees: [1, 3, 5, 7],
		symbolSuffix: '7'
	},
	{
		id: 'minor7',
		family: 'seventh',
		intervals: [0, 3, 7, 10],
		chordDegrees: [1, 3, 5, 7],
		symbolSuffix: 'm7'
	},
	{
		id: 'half-diminished7',
		family: 'seventh',
		intervals: [0, 3, 6, 10],
		chordDegrees: [1, 3, 5, 7],
		symbolSuffix: 'm7b5'
	}
] as const;

export type ChordType = (typeof CHORD_TYPES)[number]['id'];
export type ChordFamily = (typeof CHORD_TYPES)[number]['family'];

export type ChordTypeDefinition = {
	id: ChordType;
	family: ChordFamily;
	intervals: readonly number[];
	chordDegrees: readonly number[];
	symbolSuffix: string;
};

export const CHORD_TYPE_IDS: readonly ChordType[] = CHORD_TYPES.map((definition) => definition.id);

export const CHORD_ROOTS = [
	'C',
	'C#',
	'D',
	'Eb',
	'E',
	'F',
	'F#',
	'G',
	'Ab',
	'A',
	'Bb',
	'B'
] as const;

export function getChordType(type: ChordType): ChordTypeDefinition {
	const definition = CHORD_TYPES.find((candidate) => candidate.id === type);
	if (!definition) throw new Error(`Unknown chord type: ${type}`);
	return definition;
}

export function isChordType(value: unknown): value is ChordType {
	return typeof value === 'string' && (CHORD_TYPE_IDS as readonly string[]).includes(value);
}

const LETTERS = NOTE_NAMES;
const LETTER_INDEX: Record<NoteName, number> = {
	C: 0,
	D: 1,
	E: 2,
	F: 3,
	G: 4,
	A: 5,
	B: 6
};
const NATURAL_PITCH_CLASS: Record<NoteName, number> = {
	C: 0,
	D: 2,
	E: 4,
	F: 5,
	G: 7,
	A: 9,
	B: 11
};

export type ChordNote = {
	id: string;
	name: string;
	spelling: string;
	letter: NoteName;
	accidental: number;
	octave: number;
	midi: number;
	pitchClass: number;
	frequencyHz: number;
	chordDegree: number;
};

export type Chord = {
	root: string;
	rootSpelling: string;
	rootOctave: number;
	type: ChordType;
	family: ChordFamily;
	symbol: string;
	inversion: number;
	notes: ChordNote[];
	inversionNotes: ChordNote[];
	bassNoteId: string;
};

export type ChordIdentification = {
	root: string;
	rootSpelling: string;
	type: ChordType;
	inversion: number;
	symbol: string;
	chord: Chord;
};

function normalizeAccidentalSymbol(accidental: number, unicode = false): string {
	if (accidental > 0) {
		return (unicode ? '♯' : '#').repeat(accidental);
	}
	if (accidental < 0) {
		return (unicode ? '♭' : 'b').repeat(-accidental);
	}
	return '';
}

export function parseChordRoot(
	value: string
): { letter: NoteName; accidental: number; ascii: string; spelling: string } | undefined {
	const normalized = value.trim().replaceAll('♯', '#').replaceAll('♭', 'b');
	const match = /^([A-G])(#{1,2}|b{1,2})?$/.exec(normalized);
	if (!match) return undefined;
	const letter = match[1] as NoteName;
	const accidentalText = match[2] ?? '';
	const accidental = accidentalText.startsWith('#')
		? accidentalText.length
		: accidentalText.length === 0
			? 0
			: -accidentalText.length;
	const ascii = `${letter}${normalizeAccidentalSymbol(accidental)}`;
	const spelling = `${letter}${normalizeAccidentalSymbol(accidental, true)}`;
	return { letter, accidental, ascii, spelling };
}

function createChordNote(
	letter: NoteName,
	accidental: number,
	octave: number,
	chordDegree: number
): ChordNote {
	const midi = 12 * (octave + 1) + NATURAL_PITCH_CLASS[letter] + accidental;
	const pitchClass = ((midi % 12) + 12) % 12;
	const asciiAccidental = normalizeAccidentalSymbol(accidental);
	return {
		id: `${letter}${asciiAccidental}${octave}`,
		name: `${letter}${asciiAccidental}`,
		spelling: `${letter}${normalizeAccidentalSymbol(accidental, true)}`,
		letter,
		accidental,
		octave,
		midi,
		pitchClass,
		frequencyHz: 440 * 2 ** ((midi - 69) / 12),
		chordDegree
	};
}

export function chordNoteFromParts(
	letter: NoteName,
	accidental: number,
	octave: number,
	chordDegree = 1
): ChordNote {
	return createChordNote(letter, accidental, octave, chordDegree);
}

export function parseChordNote(value: string): ChordNote | undefined {
	const normalized = value.trim().replaceAll('♯', '#').replaceAll('♭', 'b');
	const match = /^([A-G])(#{1,2}|b{1,2})?(-?\d+)?$/.exec(normalized);
	if (!match) return undefined;
	const letter = match[1] as NoteName;
	const accidentalText = match[2] ?? '';
	const accidental = accidentalText.startsWith('#')
		? accidentalText.length
		: accidentalText.length === 0
			? 0
			: -accidentalText.length;
	const octave = match[3] === undefined ? 4 : Number(match[3]);
	if (!Number.isInteger(octave)) return undefined;
	return createChordNote(letter, accidental, octave, 1);
}

export function spellChord(root: string, type: ChordType, octave = 4): ChordNote[] {
	const parsed = parseChordRoot(root);
	if (!parsed) throw new Error(`Unknown chord root: ${root}`);
	const definition = getChordType(type);
	const rootMidi = 12 * (octave + 1) + NATURAL_PITCH_CLASS[parsed.letter] + parsed.accidental;

	return definition.intervals.map((interval, index) => {
		const targetMidi = rootMidi + interval;
		const letterOffset = definition.chordDegrees[index] - 1;
		const absoluteLetterIndex = LETTER_INDEX[parsed.letter] + letterOffset;
		const letter = LETTERS[absoluteLetterIndex % 7];
		const noteOctave = octave + Math.floor(absoluteLetterIndex / 7);
		const naturalMidi = 12 * (noteOctave + 1) + NATURAL_PITCH_CLASS[letter];
		const accidental = targetMidi - naturalMidi;
		if (accidental < -2 || accidental > 2) {
			throw new Error(`Cannot spell chord ${root} ${type} within double accidentals`);
		}
		return createChordNote(letter, accidental, noteOctave, definition.chordDegrees[index]);
	});
}

function transposeNote(note: ChordNote, octaves: number): ChordNote {
	return createChordNote(note.letter, note.accidental, note.octave + octaves, note.chordDegree);
}

export function buildChord(root: string, type: ChordType, inversion = 0, octave = 4): Chord {
	const parsed = parseChordRoot(root);
	if (!parsed) throw new Error(`Unknown chord root: ${root}`);
	const definition = getChordType(type);
	const notes = spellChord(parsed.ascii, type, octave);
	if (!Number.isInteger(inversion) || inversion < 0 || inversion >= notes.length) {
		throw new Error(`Invalid chord inversion: ${inversion}`);
	}
	const moved = notes.slice(0, inversion).map((note) => transposeNote(note, 1));
	const inversionNotes = [...notes.slice(inversion), ...moved];
	return {
		root: parsed.ascii,
		rootSpelling: parsed.spelling,
		rootOctave: octave,
		type,
		family: definition.family,
		symbol: `${parsed.ascii}${definition.symbolSuffix}`,
		inversion,
		notes,
		inversionNotes,
		bassNoteId: inversionNotes[0]?.id ?? notes[0]?.id ?? ''
	};
}

export function invertChord(chord: Chord, inversion: number): Chord {
	return buildChord(chord.root, chord.type, inversion, chord.rootOctave);
}

export function getChordInversions(chord: Chord): Chord[] {
	return chord.notes.map((_, inversion) =>
		buildChord(chord.root, chord.type, inversion, chord.rootOctave)
	);
}

export function getNextInversion(chord: Chord): Chord {
	const next = (chord.inversion + 1) % chord.notes.length;
	return invertChord(chord, next);
}

export function chordAnswerKey(
	chord: Pick<Chord, 'root' | 'type' | 'inversion'> | ChordIdentification
): string {
	return `${chord.root}|${chord.type}|${chord.inversion}`;
}

export function parseChordAnswerKey(
	key: string
): { root: string; type: ChordType; inversion: number } | undefined {
	const parts = key.split('|');
	if (parts.length !== 3) return undefined;
	const [root, type, inversionText] = parts;
	if (!parseChordRoot(root) || !isChordType(type)) return undefined;
	const inversion = Number(inversionText);
	if (!Number.isInteger(inversion) || inversion < 0) return undefined;
	return { root, type, inversion };
}

export function chordNoteSetKey(notes: ChordNote[]): string[] {
	return [...notes].sort((left, right) => left.midi - right.midi).map((note) => note.id);
}

export function identifyChord(notes: Array<ChordNote | string>): ChordIdentification | undefined {
	if (notes.length < 3) return undefined;
	const parsedNotes = notes
		.map((note) => (typeof note === 'string' ? parseChordNote(note) : note))
		.filter((note): note is ChordNote => note !== undefined);
	if (parsedNotes.length !== notes.length) return undefined;

	const uniquePitchClasses = new Set(parsedNotes.map((note) => note.pitchClass));
	const inputLetters = new Set(parsedNotes.map((note) => note.letter));
	const hasOctaves = notes.every((note) => typeof note !== 'string' || /\d/.test(note));
	const bassNote = hasOctaves
		? [...parsedNotes].sort((left, right) => left.midi - right.midi)[0]
		: parsedNotes[0];

	for (const definition of CHORD_TYPES) {
		if (definition.intervals.length !== parsedNotes.length) continue;
		for (const candidate of parsedNotes) {
			const expectedLetters = new Set<NoteName>();
			for (const degree of definition.chordDegrees) {
				const index = (LETTER_INDEX[candidate.letter] + degree - 1) % 7;
				expectedLetters.add(LETTERS[index]);
			}
			if (expectedLetters.size !== inputLetters.size) continue;
			if (![...expectedLetters].every((letter) => inputLetters.has(letter))) continue;

			const expectedPitchClasses = new Set(
				definition.intervals.map((interval) => (candidate.pitchClass + interval) % 12)
			);
			if (expectedPitchClasses.size !== uniquePitchClasses.size) continue;
			if (![...expectedPitchClasses].every((pc) => uniquePitchClasses.has(pc))) continue;

			const bassIndex = definition.chordDegrees.findIndex((degree, index) => {
				const letter = LETTERS[(LETTER_INDEX[candidate.letter] + degree - 1) % 7];
				const expectedPc = (candidate.pitchClass + definition.intervals[index]) % 12;
				return letter === bassNote.letter && expectedPc === bassNote.pitchClass;
			});
			if (bassIndex === -1) continue;
			const rootOctave = candidate.octave - (bassIndex > 0 ? 1 : 0);
			const root = parseChordRoot(candidate.name);
			if (!root) continue;
			const chord = buildChord(root.ascii, definition.id, bassIndex, rootOctave);
			return {
				root: chord.root,
				rootSpelling: chord.rootSpelling,
				type: chord.type,
				inversion: bassIndex,
				symbol: chord.symbol,
				chord
			};
		}
	}
	return undefined;
}

export function parseChordSymbol(symbol: string, octave = 4): Chord | undefined {
	const normalized = symbol.trim().replaceAll('♯', '#').replaceAll('♭', 'b');
	const slashIndex = normalized.indexOf('/');
	const main = slashIndex === -1 ? normalized : normalized.slice(0, slashIndex);
	const bassText = slashIndex === -1 ? undefined : normalized.slice(slashIndex + 1);
	const match = /^([A-G](?:#{1,2}|b{1,2})?)(.*)$/.exec(main);
	if (!match) return undefined;
	const root = match[1];
	const suffix = match[2];
	const suffixToType: Record<string, ChordType> = {
		'': 'major',
		maj: 'major',
		m: 'minor',
		min: 'minor',
		dim: 'diminished',
		aug: 'augmented',
		'+': 'augmented',
		maj7: 'major7',
		M7: 'major7',
		'7': 'dominant7',
		m7: 'minor7',
		m7b5: 'half-diminished7',
		ø7: 'half-diminished7'
	};
	const type = suffixToType[suffix];
	if (!type) return undefined;
	const notes = spellChord(root, type, octave);
	let inversion = 0;
	if (bassText !== undefined) {
		const bass = parseChordRoot(bassText);
		if (!bass) return undefined;
		const index = notes.findIndex(
			(note) =>
				note.letter === bass.letter &&
				note.pitchClass === (NATURAL_PITCH_CLASS[bass.letter] + bass.accidental + 12) % 12
		);
		if (index === -1) return undefined;
		inversion = index;
	}
	return buildChord(root, type, inversion, octave);
}
