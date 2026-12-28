import { Interval as TonalInterval } from 'tonal';
import {
	CHROMATIC_NOTE_NAMES,
	DEGREE_BY_NOTE_NAME,
	NOTE_NAMES,
	SOLFEGE_SYLLABLES,
	isNoteName,
	type NoteInfo,
	type NoteName
} from './notes';

export type IntervalQuality = 'perfect' | 'major' | 'minor' | 'augmented' | 'diminished';

export type SimpleIntervalNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type IntervalNature = {
	number: SimpleIntervalNumber;
	quality: IntervalQuality;
};

export type SpelledNote = {
	id: string;
	name: string;
	letter: NoteName;
	accidental: number;
	octave: number;
	pitchClass: number;
	midi: number;
	frequencyHz: number;
	degree: number;
	solfege: string;
};

export type IntervalNoteInput = NoteInfo | SpelledNote;

const LETTER_INDEX: Record<NoteName, number> = {
	C: 0,
	D: 1,
	E: 2,
	F: 3,
	G: 4,
	A: 5,
	B: 6
};

const LETTER_SEMITONES: Record<NoteName, number> = {
	C: 0,
	D: 2,
	E: 4,
	F: 5,
	G: 7,
	A: 9,
	B: 11
};

const BASE_SEMITONES: Record<SimpleIntervalNumber, number> = {
	1: 0,
	2: 2,
	3: 4,
	4: 5,
	5: 7,
	6: 9,
	7: 11,
	8: 12
};

const PERFECT_CLASS_NUMBERS: readonly SimpleIntervalNumber[] = [1, 4, 5, 8];

const NUMBER_WORDS: Record<SimpleIntervalNumber, string> = {
	1: 'unison',
	2: 'second',
	3: 'third',
	4: 'fourth',
	5: 'fifth',
	6: 'sixth',
	7: 'seventh',
	8: 'octave'
};

const WORD_NUMBERS: Record<string, SimpleIntervalNumber> = {
	unison: 1,
	second: 2,
	third: 3,
	fourth: 4,
	fifth: 5,
	sixth: 6,
	seventh: 7,
	octave: 8
};

function isPerfectClass(number: SimpleIntervalNumber): boolean {
	return PERFECT_CLASS_NUMBERS.includes(number);
}

export function isIntervalQualityCompatible(
	number: SimpleIntervalNumber,
	quality: IntervalQuality
): boolean {
	return qualityOffset(number, quality) !== undefined;
}

function qualityOffset(number: SimpleIntervalNumber, quality: IntervalQuality): number | undefined {
	if (isPerfectClass(number)) {
		if (quality === 'perfect') return 0;
		if (quality === 'augmented') return 1;
		if (quality === 'diminished') return -1;
		return undefined;
	}
	if (quality === 'major') return 0;
	if (quality === 'minor') return -1;
	if (quality === 'augmented') return 1;
	if (quality === 'diminished') return -2;
	return undefined;
}

function qualityFromOffset(
	number: SimpleIntervalNumber,
	offset: number
): IntervalQuality | undefined {
	if (isPerfectClass(number)) {
		if (offset === 0) return 'perfect';
		if (offset === 1) return 'augmented';
		if (offset === -1) return 'diminished';
		return undefined;
	}
	if (offset === 0) return 'major';
	if (offset === -1) return 'minor';
	if (offset === 1) return 'augmented';
	if (offset === -2) return 'diminished';
	return undefined;
}

export const INTERVAL_NATURES: readonly IntervalNature[] = [
	{ number: 1, quality: 'perfect' },
	{ number: 2, quality: 'minor' },
	{ number: 2, quality: 'major' },
	{ number: 3, quality: 'minor' },
	{ number: 3, quality: 'major' },
	{ number: 4, quality: 'perfect' },
	{ number: 4, quality: 'augmented' },
	{ number: 5, quality: 'diminished' },
	{ number: 5, quality: 'perfect' },
	{ number: 6, quality: 'minor' },
	{ number: 6, quality: 'major' },
	{ number: 7, quality: 'minor' },
	{ number: 7, quality: 'major' },
	{ number: 8, quality: 'perfect' }
];

export function accidentalSuffix(accidental: number): string {
	if (accidental === 0) return '';
	if (accidental > 0) return '#'.repeat(accidental);
	return 'b'.repeat(-accidental);
}

function normalizeAccidental(value: number): number {
	return Number.isFinite(value) ? Math.trunc(value) : 0;
}

export function createSpelledNote(letter: NoteName, accidental = 0, octave = 4): SpelledNote {
	const alter = normalizeAccidental(accidental);
	const name = `${letter}${accidentalSuffix(alter)}`;
	const pitchClass = (((LETTER_SEMITONES[letter] + alter) % 12) + 12) % 12;
	const midi = 12 * (octave + 1) + LETTER_SEMITONES[letter] + alter;
	return {
		id: `${name}${octave}`,
		name,
		letter,
		accidental: alter,
		octave,
		pitchClass,
		midi,
		frequencyHz: 440 * 2 ** ((midi - 69) / 12),
		degree: DEGREE_BY_NOTE_NAME[letter],
		solfege: SOLFEGE_SYLLABLES[letter]
	};
}

export function parseSpelledNoteName(
	name: string
): { letter: NoteName; accidental: number } | undefined {
	const match = /^([A-G])(#*|b*)$/.exec(name);
	if (!match) return undefined;
	const letter = match[1];
	if (!isNoteName(letter)) return undefined;
	const suffix = match[2];
	const accidental = suffix.startsWith('#')
		? suffix.length
		: suffix.startsWith('b')
			? -suffix.length
			: 0;
	return { letter, accidental };
}

/** Spelled chromatic notes across a span of octaves, starting at C of `startOctave`. */
export function spelledNotesInOctaves(startOctave = 4, octaves = 1): SpelledNote[] {
	const count = Math.max(1, Math.trunc(octaves));
	const firstOctave = Math.trunc(startOctave);
	const notes: SpelledNote[] = [];
	for (let offset = 0; offset < count; offset += 1) {
		for (const name of CHROMATIC_NOTE_NAMES) {
			const note = spelledNoteFromId(`${name}${firstOctave + offset}`);
			if (note) notes.push(note);
		}
	}
	return notes;
}

export function spelledNoteFromId(noteId: string): SpelledNote | undefined {
	const match = /^([A-G])(#*|b*)(-?\d+)$/.exec(noteId);
	if (!match) return undefined;
	const letter = match[1];
	if (!isNoteName(letter)) return undefined;
	const suffix = match[2];
	const accidental = suffix.startsWith('#')
		? suffix.length
		: suffix.startsWith('b')
			? -suffix.length
			: 0;
	const octave = Number(match[3]);
	if (!Number.isInteger(octave)) return undefined;
	return createSpelledNote(letter, accidental, octave);
}

export function toSpelledNote(note: IntervalNoteInput): SpelledNote {
	if ('letter' in note && typeof note.letter === 'string' && isNoteName(note.letter)) {
		return createSpelledNote(note.letter, note.accidental ?? 0, note.octave);
	}
	const parsed = parseSpelledNoteName(note.name);
	if (parsed) return createSpelledNote(parsed.letter, parsed.accidental, note.octave);
	if (isNoteName(note.name)) return createSpelledNote(note.name, 0, note.octave);
	throw new Error(`Unknown note name: ${String(note.name)}`);
}

const QUALITY_ABBREVIATIONS: Record<IntervalQuality, string> = {
	perfect: 'P',
	major: 'M',
	minor: 'm',
	augmented: 'A',
	diminished: 'd'
};

export function intervalSemitones(nature: IntervalNature): number {
	const offset = qualityOffset(nature.number, nature.quality);
	if (offset === undefined) {
		throw new Error(`Invalid interval nature: ${nature.quality} ${NUMBER_WORDS[nature.number]}`);
	}
	const tonalSemitones = TonalInterval.semitones(
		`${nature.number}${QUALITY_ABBREVIATIONS[nature.quality]}`
	);
	return tonalSemitones ?? BASE_SEMITONES[nature.number] + offset;
}

export function intervalNatureId(nature: IntervalNature): string {
	return `${nature.quality}-${NUMBER_WORDS[nature.number]}`;
}

export function intervalNatureFromId(id: string): IntervalNature | undefined {
	const match = /^(perfect|major|minor|augmented|diminished)-([a-z]+)$/.exec(id);
	if (!match) return undefined;
	const quality = match[1] as IntervalQuality;
	const number = WORD_NUMBERS[match[2]];
	if (!number) return undefined;
	if (qualityOffset(number, quality) === undefined) return undefined;
	return { number, quality };
}

export function intervalNatureLabel(nature: IntervalNature): string {
	return `${nature.quality} ${NUMBER_WORDS[nature.number]}`;
}

function diatonicIndex(note: SpelledNote): number {
	return note.octave * 7 + LETTER_INDEX[note.letter];
}

/**
 * Identifies the simple ascending interval between two notes. The lower note
 * is the root regardless of click order; spelling (letter + accidental) drives
 * the generic size and quality. Returns undefined for intervals wider than an
 * octave or outside the supported five qualities.
 */
export function identifyInterval(
	first: IntervalNoteInput,
	second: IntervalNoteInput
): IntervalNature | undefined {
	let from = toSpelledNote(first);
	let to = toSpelledNote(second);

	if (to.midi < from.midi || (to.midi === from.midi && diatonicIndex(to) < diatonicIndex(from))) {
		[from, to] = [to, from];
	}

	const steps = diatonicIndex(to) - diatonicIndex(from);
	if (steps < 0 || steps > 7) return undefined;
	const number = (steps + 1) as SimpleIntervalNumber;
	const semitones = to.midi - from.midi;
	const offset = semitones - BASE_SEMITONES[number];
	const quality = qualityFromOffset(number, offset);
	if (!quality) return undefined;
	return { number, quality };
}

/**
 * Builds the note reached by stacking an interval nature on a starting note,
 * preserving the diatonic spelling (including double accidentals when needed).
 */
export function constructInterval(root: IntervalNoteInput, nature: IntervalNature): SpelledNote {
	const start = toSpelledNote(root);
	const steps = nature.number - 1;
	const targetDiatonic = diatonicIndex(start) + steps;
	const targetLetterIndex = ((targetDiatonic % 7) + 7) % 7;
	const targetLetter = NOTE_NAMES[targetLetterIndex];
	const targetOctave = Math.floor(targetDiatonic / 7);
	const targetMidi = start.midi + intervalSemitones(nature);
	const naturalMidi = 12 * (targetOctave + 1) + LETTER_SEMITONES[targetLetter];
	const accidental = targetMidi - naturalMidi;
	return createSpelledNote(targetLetter, accidental, targetOctave);
}

export function constructIntervalNotes(
	root: IntervalNoteInput,
	nature: IntervalNature
): [SpelledNote, SpelledNote] {
	const start = toSpelledNote(root);
	return [start, constructInterval(start, nature)];
}

export function invertInterval(nature: IntervalNature): IntervalNature {
	const number = (9 - nature.number) as SimpleIntervalNumber;
	const qualityMap: Record<IntervalQuality, IntervalQuality> = {
		perfect: 'perfect',
		major: 'minor',
		minor: 'major',
		augmented: 'diminished',
		diminished: 'augmented'
	};
	return { number, quality: qualityMap[nature.quality] };
}
