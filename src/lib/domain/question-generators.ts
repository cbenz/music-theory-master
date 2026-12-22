import {
	buildChord,
	CHORD_ROOTS,
	chordAnswerKey,
	chordNoteFromParts,
	chordNoteSetKey,
	type Chord,
	type ChordNote,
	type ChordType
} from './chords';
import {
	INTERVAL_NATURES,
	constructInterval,
	createSpelledNote,
	intervalNatureId,
	intervalNatureLabel,
	intervalSemitones,
	type IntervalNature,
	type SpelledNote
} from './intervals';
import { notesInOctave, NOTE_NAMES, type NoteInfo } from './notes';
import type {
	ChoiceOption,
	Question,
	QuestionGenerator,
	QuestionGeneratorContext,
	QuizActivity,
	RepresentationSpec,
	Skill
} from './types';

export const DEFAULT_QUIZ_QUESTION_COUNT = 4;

export type SeededRandom = () => number;

export function createSeededRandom(seed: number): SeededRandom {
	let state = Math.floor(seed) >>> 0 || 0x9e3779b9;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let value = state;
		value = Math.imul(value ^ (value >>> 15), value | 1);
		value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};
}

export function quizGeneratorKey(
	topicId: string,
	skill: Skill | undefined,
	level: number | undefined
): string {
	return [topicId, skill ?? 'recap', level ?? 0].join(':');
}

const generators = new Map<string, QuestionGenerator>();

export function registerQuestionGenerator(key: string, generator: QuestionGenerator): void {
	generators.set(key, generator);
}

export function getQuestionGenerator(key: string): QuestionGenerator {
	const generator = generators.get(key);
	if (!generator) {
		throw new Error(`Unknown question generator: ${key}`);
	}
	return generator;
}

export function hasQuestionGenerator(key: string): boolean {
	return generators.has(key);
}

export function listQuestionGenerators(): string[] {
	return [...generators.keys()];
}

export const COMPARE_PITCH_GENERATOR_KEY = quizGeneratorKey('sound-acoustics', 'compare', 1);

// Comfortable audible range, evenly spaced enough for clear higher/lower contrasts at level 1.
const COMPARE_PITCH_FREQUENCIES_HZ = [
	196, 220, 261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25
];
const MIN_LEVEL_ONE_STEP_GAP = 2;

type PitchRelation = 'higher' | 'lower' | 'equal';

function pickRelation(random: SeededRandom): PitchRelation {
	const roll = random();
	if (roll < 1 / 3) return 'equal';
	if (roll < 2 / 3) return 'higher';
	return 'lower';
}

function pickPitchPair(
	random: SeededRandom,
	relation: PitchRelation
): { firstFrequencyHz: number; secondFrequencyHz: number } {
	const pitches = COMPARE_PITCH_FREQUENCIES_HZ;
	const lastIndex = pitches.length - 1;

	if (relation === 'equal') {
		const index = Math.floor(random() * pitches.length);
		return { firstFrequencyHz: pitches[index], secondFrequencyHz: pitches[index] };
	}

	if (relation === 'higher') {
		const firstIndex = Math.floor(random() * (pitches.length - MIN_LEVEL_ONE_STEP_GAP));
		const secondChoices = pitches.length - (firstIndex + MIN_LEVEL_ONE_STEP_GAP);
		const secondIndex = firstIndex + MIN_LEVEL_ONE_STEP_GAP + Math.floor(random() * secondChoices);
		return {
			firstFrequencyHz: pitches[firstIndex],
			secondFrequencyHz: pitches[Math.min(lastIndex, secondIndex)]
		};
	}

	const firstIndex =
		MIN_LEVEL_ONE_STEP_GAP + Math.floor(random() * (pitches.length - MIN_LEVEL_ONE_STEP_GAP));
	const secondIndex = Math.floor(random() * (firstIndex - MIN_LEVEL_ONE_STEP_GAP + 1));
	return {
		firstFrequencyHz: pitches[Math.min(lastIndex, firstIndex)],
		secondFrequencyHz: pitches[secondIndex]
	};
}

function normalizeSeed(seed: number | undefined): number {
	return typeof seed === 'number' && Number.isFinite(seed) ? Math.trunc(seed) : 0;
}

export const generateComparePitchQuestions: QuestionGenerator = (
	context: QuestionGeneratorContext
): Question[] => {
	const seed = normalizeSeed(context.seed);
	const count = Math.max(1, Math.floor(context.count ?? DEFAULT_QUIZ_QUESTION_COUNT));
	const random = createSeededRandom(seed);

	return Array.from({ length: count }, (_, index) => {
		const relation = pickRelation(random);
		const pair = pickPitchPair(random, relation);
		return {
			id: `compare-pitch-${seed}-${index}`,
			topicId: context.topicId,
			layer: 'psychoacoustic',
			skill: context.skill ?? 'compare',
			statement: {
				text: 'Listen to the two pitches. Compare the second pitch with the first.',
				representation: 'audio',
				payload: {
					kind: 'compare-pitch',
					firstFrequencyHz: pair.firstFrequencyHz,
					secondFrequencyHz: pair.secondFrequencyHz
				}
			},
			expectedAnswer: {
				type: 'pitch-comparison',
				value: relation
			},
			representations: { default: 'audio', allowed: ['audio'] },
			parameters: {
				firstFrequencyHz: pair.firstFrequencyHz,
				secondFrequencyHz: pair.secondFrequencyHz,
				relation
			}
		};
	});
};

registerQuestionGenerator(COMPARE_PITCH_GENERATOR_KEY, generateComparePitchQuestions);

/**
 * Builds a Topic quiz generator from the Topic's regular quiz Activities.
 *
 * Sources with `recap: true` are ignored, so a Topic quiz never recurses into
 * itself or into another recap. Selection is deterministic for a given seed:
 * sources are shuffled, each source receives its own derived seed, and the
 * selected Questions are drawn round-robin from the shuffled source order.
 */
export function createTopicRecapQuestionGenerator(
	getSourceQuizzes: () => QuizActivity[]
): QuestionGenerator {
	return (context: QuestionGeneratorContext): Question[] => {
		const seed = normalizeSeed(context.seed);
		const count = Math.max(1, Math.floor(context.count ?? DEFAULT_QUIZ_QUESTION_COUNT));
		const sources = getSourceQuizzes().filter((activity) => activity.recap !== true);
		if (sources.length === 0) return [];

		const random = createSeededRandom(seed);
		const order = sources.map((_, index) => index);
		for (let index = order.length - 1; index > 0; index -= 1) {
			const swapIndex = Math.floor(random() * (index + 1));
			[order[index], order[swapIndex]] = [order[swapIndex], order[index]];
		}

		const pools = sources.map((source, sourceIndex) => {
			const sourceSeed = (seed ^ Math.imul(sourceIndex + 1, 0x9e3779b9)) >>> 0;
			return source.generator({
				topicId: source.topicId,
				skill: source.skill,
				level: source.level,
				seed: sourceSeed,
				count
			});
		});

		const selected: Question[] = [];
		const cursors = new Array<number>(sources.length).fill(0);
		let madeProgress = true;
		while (selected.length < count && madeProgress) {
			madeProgress = false;
			for (const sourceIndex of order) {
				if (selected.length >= count) break;
				const pool = pools[sourceIndex];
				const cursor = cursors[sourceIndex];
				if (cursor < pool.length) {
					selected.push(pool[cursor]);
					cursors[sourceIndex] = cursor + 1;
					madeProgress = true;
				}
			}
		}
		return selected;
	};
}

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

export const NOTE_NAMES_IDENTIFY_GENERATOR_KEY = quizGeneratorKey('note-names', 'identify', 1);
export const NOTE_NAMES_IDENTIFY_LEVEL_TWO_GENERATOR_KEY = quizGeneratorKey(
	'note-names',
	'identify',
	2
);
export const NOTE_NAMES_CONSTRUCT_GENERATOR_KEY = quizGeneratorKey('note-names', 'construct', 1);

function pickNote(random: SeededRandom, notes: NoteInfo[], previousId?: string): NoteInfo {
	const choices = notes.length > 1 ? notes.filter((note) => note.id !== previousId) : notes;
	return choices[Math.floor(random() * choices.length)] ?? notes[0];
}

function noteNamesQuestionRepresentations(level: number | undefined, skill: Skill | undefined) {
	if (skill === 'identify' && level === 2) {
		return { default: 'staff' as const, allowed: ['staff' as const] };
	}
	return {
		default: 'keyboard' as const,
		allowed: ['keyboard' as const, 'staff' as const, 'degrees' as const]
	};
}

export const generateNoteNamesIdentifyQuestions: QuestionGenerator = (
	context: QuestionGeneratorContext
): Question[] => {
	const seed = normalizeSeed(context.seed);
	const count = Math.max(1, Math.floor(context.count ?? DEFAULT_QUIZ_QUESTION_COUNT));
	const random = createSeededRandom(seed);
	const notes = notesInOctave(4);
	const skill = context.skill ?? 'identify';
	const representations = noteNamesQuestionRepresentations(context.level, skill);
	const options: ChoiceOption[] = NOTE_NAMES.map((name) => ({ id: name, text: name }));
	let previousId: string | undefined;

	return Array.from({ length: count }, (_, index) => {
		const note = pickNote(random, notes, previousId);
		previousId = note.id;
		const payload: IdentifyNotePayload = { kind: 'identify-note', note, options };
		return {
			id: `note-names-identify-${seed}-${index}`,
			topicId: context.topicId,
			layer: 'cultural',
			tradition: 'western-common-practice',
			skill,
			statement: {
				text: 'What is the name of the note shown?',
				representation: representations.default,
				payload
			},
			expectedAnswer: {
				type: 'note-name',
				value: note.name
			},
			representations,
			parameters: {
				noteId: note.id,
				noteName: note.name,
				octave: note.octave
			}
		};
	});
};

export const generateNoteNamesConstructQuestions: QuestionGenerator = (
	context: QuestionGeneratorContext
): Question[] => {
	const seed = normalizeSeed(context.seed);
	const count = Math.max(1, Math.floor(context.count ?? DEFAULT_QUIZ_QUESTION_COUNT));
	const random = createSeededRandom(seed);
	const notes = notesInOctave(4);
	const skill = context.skill ?? 'construct';
	const representations = noteNamesQuestionRepresentations(context.level, skill);
	let previousId: string | undefined;

	return Array.from({ length: count }, (_, index) => {
		const target = pickNote(random, notes, previousId);
		previousId = target.id;
		const payload: ConstructNotePayload = {
			kind: 'construct-note',
			target,
			choices: notes
		};
		return {
			id: `note-names-construct-${seed}-${index}`,
			topicId: context.topicId,
			layer: 'cultural',
			tradition: 'western-common-practice',
			skill,
			statement: {
				text: `Find and click ${target.name}${target.octave} on the representation.`,
				representation: representations.default,
				payload
			},
			expectedAnswer: {
				type: 'note-position',
				value: target.id
			},
			representations,
			parameters: {
				targetId: target.id,
				noteName: target.name,
				octave: target.octave
			}
		};
	});
};

registerQuestionGenerator(NOTE_NAMES_IDENTIFY_GENERATOR_KEY, generateNoteNamesIdentifyQuestions);
registerQuestionGenerator(
	NOTE_NAMES_IDENTIFY_LEVEL_TWO_GENERATOR_KEY,
	generateNoteNamesIdentifyQuestions
);
registerQuestionGenerator(NOTE_NAMES_CONSTRUCT_GENERATOR_KEY, generateNoteNamesConstructQuestions);

export const CHORDS_IDENTIFY_LEVEL_ONE_GENERATOR_KEY = quizGeneratorKey('chords', 'identify', 1);
export const CHORDS_IDENTIFY_LEVEL_TWO_GENERATOR_KEY = quizGeneratorKey('chords', 'identify', 2);
export const CHORDS_CONSTRUCT_LEVEL_ONE_GENERATOR_KEY = quizGeneratorKey('chords', 'construct', 1);
export const CHORDS_CONSTRUCT_LEVEL_TWO_GENERATOR_KEY = quizGeneratorKey('chords', 'construct', 2);
export const CHORDS_FIX_LEVEL_ONE_GENERATOR_KEY = quizGeneratorKey('chords', 'fix', 1);
export const CHORDS_FIX_LEVEL_TWO_GENERATOR_KEY = quizGeneratorKey('chords', 'fix', 2);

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

const CHORD_QUESTION_REPRESENTATIONS: RepresentationSpec = {
	default: 'keyboard',
	allowed: ['keyboard', 'staff', 'degrees', 'audio']
};

const TRIAD_TYPES: ChordType[] = ['major', 'minor', 'diminished', 'augmented'];
const SEVENTH_TYPES: ChordType[] = ['major7', 'dominant7', 'minor7', 'half-diminished7'];

const CHORD_TYPE_ENGLISH_LABEL: Record<ChordType, string> = {
	major: 'major',
	minor: 'minor',
	diminished: 'diminished',
	augmented: 'augmented',
	major7: 'major 7',
	dominant7: 'dominant 7',
	minor7: 'minor 7',
	'half-diminished7': 'half-diminished 7'
};

function shuffle<T>(items: T[], random: SeededRandom): T[] {
	const copy = [...items];
	for (let index = copy.length - 1; index > 0; index -= 1) {
		const swapIndex = Math.floor(random() * (index + 1));
		[copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
	}
	return copy;
}

function inversionEnglishLabel(inversion: number): string {
	if (inversion === 0) return 'root position';
	if (inversion === 1) return 'first inversion';
	if (inversion === 2) return 'second inversion';
	return 'third inversion';
}

function describeChordEnglish(chord: Chord): string {
	return `${chord.rootSpelling} ${CHORD_TYPE_ENGLISH_LABEL[chord.type]}, ${inversionEnglishLabel(chord.inversion)}`;
}

function chordFamilyConfig(level: number): {
	family: 'triad' | 'seventh';
	types: ChordType[];
	inversions: number[];
} {
	if (level >= 2) {
		return { family: 'seventh', types: SEVENTH_TYPES, inversions: [0, 1, 2, 3] };
	}
	return { family: 'triad', types: TRIAD_TYPES, inversions: [0, 1, 2] };
}

function pickChordSequence(
	count: number,
	family: 'triad' | 'seventh',
	types: ChordType[],
	inversions: number[],
	random: SeededRandom
): Chord[] {
	const shuffledTypes = shuffle(types, random);
	const shuffledRoots = shuffle([...CHORD_ROOTS], random);
	const shuffledInversions = shuffle(inversions, random);
	return Array.from({ length: count }, (_, index) => {
		const type = shuffledTypes[index % shuffledTypes.length];
		const root = shuffledRoots[index % shuffledRoots.length];
		const chordNotes = family === 'triad' ? 3 : 4;
		const inversion = shuffledInversions[index % shuffledInversions.length] % chordNotes;
		return buildChord(root, type, inversion);
	});
}

function identifyChordOptions(target: Chord, random: SeededRandom): ChoiceOption[] {
	const targetKey = chordAnswerKey(target);
	const seen = new Set<string>([targetKey]);
	const candidates: Chord[] = [];
	const addCandidate = (root: string, type: ChordType, inversion: number) => {
		try {
			const chord = buildChord(root, type, inversion);
			const key = chordAnswerKey(chord);
			if (seen.has(key)) return;
			seen.add(key);
			candidates.push(chord);
		} catch {
			// Inversion does not exist for this chord size; skip.
		}
	};

	const typePool = target.family === 'triad' ? TRIAD_TYPES : SEVENTH_TYPES;
	for (const type of typePool) {
		addCandidate(target.root, type, target.inversion);
	}
	for (const root of CHORD_ROOTS) {
		if (root !== target.root) addCandidate(root, target.type, target.inversion);
	}
	for (let inversion = 0; inversion < target.notes.length; inversion += 1) {
		addCandidate(target.root, target.type, inversion);
	}
	const distractors = shuffle(candidates, random).slice(0, 3);
	return shuffle([target, ...distractors], random).map((chord) => ({
		id: chordAnswerKey(chord),
		text: describeChordEnglish(chord)
	}));
}

function wrongNoteVariants(note: ChordNote, forbiddenIds: Set<string>): ChordNote[] {
	const variants: ChordNote[] = [];
	for (const delta of [1, -1, 2, -2]) {
		const accidental = note.accidental + delta;
		if (Math.abs(accidental) > 2) continue;
		const candidate = chordNoteFromParts(note.letter, accidental, note.octave, note.chordDegree);
		if (forbiddenIds.has(candidate.id)) continue;
		if (variants.some((variant) => variant.id === candidate.id)) continue;
		variants.push(candidate);
	}
	return variants;
}

function constructChordChoices(target: Chord, random: SeededRandom): ChordNote[] {
	const targetIds = new Set(target.inversionNotes.map((note) => note.id));
	const candidates: ChordNote[] = [];
	for (const note of target.inversionNotes) {
		candidates.push(...wrongNoteVariants(note, targetIds));
	}
	const distractors = shuffle(candidates, random).slice(0, 3);
	return shuffle([...target.inversionNotes, ...distractors], random);
}

type FixChordPlan = {
	presentedNotes: ChordNote[];
	wrongNoteId: string;
	correctReplacement: ChordNote;
	choices: ChordNote[];
};

function planFixChord(target: Chord, random: SeededRandom): FixChordPlan {
	const wrongIndex = Math.floor(random() * target.inversionNotes.length);
	const targetNote = target.inversionNotes[wrongIndex];
	const deltas = [...shuffle([1, -1], random), 2, -2];
	let wrongNote: ChordNote | undefined;
	for (const delta of deltas) {
		const accidental = targetNote.accidental + delta;
		if (Math.abs(accidental) > 2) continue;
		const candidate = chordNoteFromParts(
			targetNote.letter,
			accidental,
			targetNote.octave,
			targetNote.chordDegree
		);
		if (candidate.id !== targetNote.id) {
			wrongNote = candidate;
			break;
		}
	}
	if (!wrongNote) {
		throw new Error(`Cannot build a wrong note for chord ${target.symbol}`);
	}
	const presentedNotes = target.inversionNotes.map((note, index) =>
		index === wrongIndex ? wrongNote : note
	);
	const forbiddenIds = new Set([
		targetNote.id,
		...target.inversionNotes.map((note) => note.id),
		...presentedNotes.map((note) => note.id)
	]);
	const candidateChoices: ChordNote[] = [wrongNote];
	for (const note of target.inversionNotes) {
		candidateChoices.push(...wrongNoteVariants(note, forbiddenIds));
	}
	const uniqueChoices: ChordNote[] = [];
	const seenChoiceIds = new Set<string>([targetNote.id]);
	for (const choice of candidateChoices) {
		if (seenChoiceIds.has(choice.id)) continue;
		seenChoiceIds.add(choice.id);
		uniqueChoices.push(choice);
	}
	const distractors = shuffle(uniqueChoices, random).slice(0, 3);
	const choices = shuffle([targetNote, ...distractors], random);
	return {
		presentedNotes,
		wrongNoteId: wrongNote.id,
		correctReplacement: targetNote,
		choices
	};
}

function chordQuestionRepresentations(): RepresentationSpec {
	return {
		default: CHORD_QUESTION_REPRESENTATIONS.default,
		allowed: [...CHORD_QUESTION_REPRESENTATIONS.allowed]
	};
}

function createChordIdentifyGenerator(level: number): QuestionGenerator {
	return (context: QuestionGeneratorContext): Question[] => {
		const seed = normalizeSeed(context.seed);
		const count = Math.max(1, Math.floor(context.count ?? DEFAULT_QUIZ_QUESTION_COUNT));
		const random = createSeededRandom(seed);
		const config = chordFamilyConfig(level);
		const chords = pickChordSequence(count, config.family, config.types, config.inversions, random);
		return chords.map((chord, index) => {
			const payload: IdentifyChordPayload = {
				kind: 'identify-chord',
				chord,
				options: identifyChordOptions(chord, random)
			};
			return {
				id: `chords-identify-${level}-${seed}-${index}`,
				topicId: context.topicId,
				layer: 'cultural',
				tradition: 'western-common-practice',
				skill: context.skill ?? 'identify',
				statement: {
					text: `Identify this chord: ${chord.symbol}`,
					representation: CHORD_QUESTION_REPRESENTATIONS.default,
					payload
				},
				expectedAnswer: {
					type: 'chord-identification',
					value: chordAnswerKey(chord)
				},
				representations: chordQuestionRepresentations(),
				parameters: {
					root: chord.root,
					type: chord.type,
					inversion: chord.inversion,
					symbol: chord.symbol
				}
			};
		});
	};
}

function createChordConstructGenerator(level: number): QuestionGenerator {
	return (context: QuestionGeneratorContext): Question[] => {
		const seed = normalizeSeed(context.seed);
		const count = Math.max(1, Math.floor(context.count ?? DEFAULT_QUIZ_QUESTION_COUNT));
		const random = createSeededRandom(seed);
		const config = chordFamilyConfig(level);
		const chords = pickChordSequence(count, config.family, config.types, config.inversions, random);
		return chords.map((target, index) => {
			const payload: ConstructChordPayload = {
				kind: 'construct-chord',
				target,
				choices: constructChordChoices(target, random)
			};
			return {
				id: `chords-construct-${level}-${seed}-${index}`,
				topicId: context.topicId,
				layer: 'cultural',
				tradition: 'western-common-practice',
				skill: context.skill ?? 'construct',
				statement: {
					text: `Build ${describeChordEnglish(target)}.`,
					representation: CHORD_QUESTION_REPRESENTATIONS.default,
					payload
				},
				expectedAnswer: {
					type: 'chord-notes',
					value: chordNoteSetKey(target.inversionNotes)
				},
				representations: chordQuestionRepresentations(),
				parameters: {
					root: target.root,
					type: target.type,
					inversion: target.inversion,
					symbol: target.symbol
				}
			};
		});
	};
}

function createChordFixGenerator(level: number): QuestionGenerator {
	return (context: QuestionGeneratorContext): Question[] => {
		const seed = normalizeSeed(context.seed);
		const count = Math.max(1, Math.floor(context.count ?? DEFAULT_QUIZ_QUESTION_COUNT));
		const random = createSeededRandom(seed);
		const config = chordFamilyConfig(level);
		const chords = pickChordSequence(count, config.family, config.types, config.inversions, random);
		return chords.map((target, index) => {
			const plan = planFixChord(target, random);
			const payload: FixChordPayload = {
				kind: 'fix-chord',
				target,
				presentedNotes: plan.presentedNotes,
				wrongNoteId: plan.wrongNoteId,
				choices: plan.choices
			};
			return {
				id: `chords-fix-${level}-${seed}-${index}`,
				topicId: context.topicId,
				layer: 'cultural',
				tradition: 'western-common-practice',
				skill: context.skill ?? 'fix',
				statement: {
					text: `One note in this chord is wrong. Fix it so it matches ${describeChordEnglish(target)}.`,
					representation: CHORD_QUESTION_REPRESENTATIONS.default,
					payload
				},
				expectedAnswer: {
					type: 'chord-fix',
					value: plan.correctReplacement.id
				},
				representations: chordQuestionRepresentations(),
				parameters: {
					root: target.root,
					type: target.type,
					inversion: target.inversion,
					symbol: target.symbol,
					wrongNoteId: plan.wrongNoteId
				}
			};
		});
	};
}

export const generateChordIdentifyLevelOneQuestions = createChordIdentifyGenerator(1);
export const generateChordIdentifyLevelTwoQuestions = createChordIdentifyGenerator(2);
export const generateChordConstructLevelOneQuestions = createChordConstructGenerator(1);
export const generateChordConstructLevelTwoQuestions = createChordConstructGenerator(2);
export const generateChordFixLevelOneQuestions = createChordFixGenerator(1);
export const generateChordFixLevelTwoQuestions = createChordFixGenerator(2);

registerQuestionGenerator(
	CHORDS_IDENTIFY_LEVEL_ONE_GENERATOR_KEY,
	generateChordIdentifyLevelOneQuestions
);
registerQuestionGenerator(
	CHORDS_IDENTIFY_LEVEL_TWO_GENERATOR_KEY,
	generateChordIdentifyLevelTwoQuestions
);
registerQuestionGenerator(
	CHORDS_CONSTRUCT_LEVEL_ONE_GENERATOR_KEY,
	generateChordConstructLevelOneQuestions
);
registerQuestionGenerator(
	CHORDS_CONSTRUCT_LEVEL_TWO_GENERATOR_KEY,
	generateChordConstructLevelTwoQuestions
);
registerQuestionGenerator(CHORDS_FIX_LEVEL_ONE_GENERATOR_KEY, generateChordFixLevelOneQuestions);
registerQuestionGenerator(CHORDS_FIX_LEVEL_TWO_GENERATOR_KEY, generateChordFixLevelTwoQuestions);

export const INTERVALS_IDENTIFY_LEVEL_ONE_GENERATOR_KEY = quizGeneratorKey(
	'intervals',
	'identify',
	1
);
export const INTERVALS_IDENTIFY_LEVEL_TWO_GENERATOR_KEY = quizGeneratorKey(
	'intervals',
	'identify',
	2
);
export const INTERVALS_IDENTIFY_LEVEL_THREE_GENERATOR_KEY = quizGeneratorKey(
	'intervals',
	'identify',
	3
);
export const INTERVALS_CONSTRUCT_LEVEL_ONE_GENERATOR_KEY = quizGeneratorKey(
	'intervals',
	'construct',
	1
);
export const INTERVALS_CONSTRUCT_LEVEL_TWO_GENERATOR_KEY = quizGeneratorKey(
	'intervals',
	'construct',
	2
);
export const INTERVALS_CONSTRUCT_LEVEL_THREE_GENERATOR_KEY = quizGeneratorKey(
	'intervals',
	'construct',
	3
);
export const INTERVALS_COMPARE_LEVEL_ONE_GENERATOR_KEY = quizGeneratorKey(
	'intervals',
	'compare',
	1
);
export const INTERVALS_COMPARE_LEVEL_TWO_GENERATOR_KEY = quizGeneratorKey(
	'intervals',
	'compare',
	2
);
export const INTERVALS_COMPARE_LEVEL_THREE_GENERATOR_KEY = quizGeneratorKey(
	'intervals',
	'compare',
	3
);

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

export type IntervalComparison = 'larger' | 'smaller' | 'equal';

const INTERVAL_QUIZ_REPRESENTATIONS: RepresentationSpec = {
	default: 'keyboard',
	allowed: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio']
};

const INTERVAL_COMPARE_REPRESENTATIONS: RepresentationSpec = {
	default: 'audio',
	allowed: ['audio', 'keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege']
};

const INTERVAL_ROOT_NOTES: SpelledNote[] = NOTE_NAMES.map((name) => createSpelledNote(name, 0, 4));

const INTERVAL_THIRDS: IntervalNature[] = INTERVAL_NATURES.filter(
	(nature) => nature.number === 3 && (nature.quality === 'minor' || nature.quality === 'major')
);

const INTERVAL_PERFECT_CONSONANCES: IntervalNature[] = INTERVAL_NATURES.filter(
	(nature) =>
		nature.quality === 'perfect' &&
		(nature.number === 1 || nature.number === 4 || nature.number === 5 || nature.number === 8)
);

function intervalNaturesForLevel(level: number | undefined): IntervalNature[] {
	if (level === 1) return INTERVAL_THIRDS;
	if (level === 2) return INTERVAL_PERFECT_CONSONANCES;
	return [...INTERVAL_NATURES];
}

function intervalQuestionRepresentations(skill: Skill | undefined): RepresentationSpec {
	const spec =
		skill === 'compare' ? INTERVAL_COMPARE_REPRESENTATIONS : INTERVAL_QUIZ_REPRESENTATIONS;
	return { default: spec.default, allowed: [...spec.allowed] };
}

function pickIntervalNature(
	pool: IntervalNature[],
	random: SeededRandom,
	previousId?: string
): IntervalNature {
	const choices =
		pool.length > 1 ? pool.filter((nature) => intervalNatureId(nature) !== previousId) : pool;
	return choices[Math.floor(random() * choices.length)] ?? pool[0];
}

function pickIntervalRoot(random: SeededRandom): SpelledNote {
	return (
		INTERVAL_ROOT_NOTES[Math.floor(random() * INTERVAL_ROOT_NOTES.length)] ?? INTERVAL_ROOT_NOTES[0]
	);
}

function intervalNatureOptions(
	target: IntervalNature,
	pool: IntervalNature[],
	random: SeededRandom
): ChoiceOption[] {
	const targetId = intervalNatureId(target);
	const chosen: IntervalNature[] = [target];
	const selectedIds = new Set<string>([targetId]);
	const addFrom = (candidates: IntervalNature[]) => {
		for (const nature of shuffle(candidates, random)) {
			if (chosen.length >= 4) return;
			const id = intervalNatureId(nature);
			if (selectedIds.has(id)) continue;
			selectedIds.add(id);
			chosen.push(nature);
		}
	};
	addFrom(pool);
	if (chosen.length < 4) addFrom([...INTERVAL_NATURES]);
	return shuffle(chosen, random).map((nature) => ({
		id: intervalNatureId(nature),
		text: intervalNatureLabel(nature)
	}));
}

function constructIntervalChoices(
	root: SpelledNote,
	target: SpelledNote,
	random: SeededRandom
): SpelledNote[] {
	const targetId = target.id;
	const seen = new Set<string>([targetId]);
	const distractors: SpelledNote[] = [];
	const candidates = shuffle(
		INTERVAL_NATURES.map((nature) => constructInterval(root, nature)),
		random
	);
	for (const candidate of candidates) {
		if (distractors.length >= 3) break;
		if (seen.has(candidate.id)) continue;
		seen.add(candidate.id);
		distractors.push(candidate);
	}
	return shuffle([target, ...distractors], random);
}

function compareIntervalRelation(
	first: IntervalNature,
	second: IntervalNature
): IntervalComparison {
	const firstSize = intervalSemitones(first);
	const secondSize = intervalSemitones(second);
	if (secondSize > firstSize) return 'larger';
	if (secondSize < firstSize) return 'smaller';
	return 'equal';
}

function intervalPayloadPair(
	root: SpelledNote,
	nature: IntervalNature
): { pair: IntervalPayloadPair; second: SpelledNote } {
	const second = constructInterval(root, nature);
	return {
		second,
		pair: {
			root,
			second,
			natureId: intervalNatureId(nature),
			semitones: intervalSemitones(nature)
		}
	};
}

function createIntervalIdentifyGenerator(level: number): QuestionGenerator {
	return (context: QuestionGeneratorContext): Question[] => {
		const seed = normalizeSeed(context.seed);
		const count = Math.max(1, Math.floor(context.count ?? DEFAULT_QUIZ_QUESTION_COUNT));
		const random = createSeededRandom(seed);
		const pool = intervalNaturesForLevel(level);
		const representations = intervalQuestionRepresentations(context.skill ?? 'identify');
		let previousNatureId: string | undefined;

		return Array.from({ length: count }, (_, index) => {
			const nature = pickIntervalNature(pool, random, previousNatureId);
			const natureId = intervalNatureId(nature);
			previousNatureId = natureId;
			const root = pickIntervalRoot(random);
			const second = constructInterval(root, nature);
			const payload: IdentifyIntervalPayload = {
				kind: 'identify-interval',
				notes: [root, second],
				options: intervalNatureOptions(nature, pool, random)
			};
			return {
				id: `intervals-identify-${level}-${seed}-${index}`,
				topicId: context.topicId,
				layer: 'cultural',
				tradition: 'western-common-practice',
				skill: context.skill ?? 'identify',
				statement: {
					text: `Identify the interval between ${root.id} and ${second.id}.`,
					representation: representations.default,
					payload
				},
				expectedAnswer: {
					type: 'interval-identification',
					value: natureId
				},
				representations: {
					default: representations.default,
					allowed: [...representations.allowed]
				},
				parameters: {
					level,
					rootNoteId: root.id,
					secondNoteId: second.id,
					natureId,
					semitones: intervalSemitones(nature)
				}
			};
		});
	};
}

function createIntervalConstructGenerator(level: number): QuestionGenerator {
	return (context: QuestionGeneratorContext): Question[] => {
		const seed = normalizeSeed(context.seed);
		const count = Math.max(1, Math.floor(context.count ?? DEFAULT_QUIZ_QUESTION_COUNT));
		const random = createSeededRandom(seed);
		const pool = intervalNaturesForLevel(level);
		const representations = intervalQuestionRepresentations(context.skill ?? 'construct');
		let previousNatureId: string | undefined;

		return Array.from({ length: count }, (_, index) => {
			const nature = pickIntervalNature(pool, random, previousNatureId);
			const natureId = intervalNatureId(nature);
			previousNatureId = natureId;
			const root = pickIntervalRoot(random);
			const target = constructInterval(root, nature);
			const payload: ConstructIntervalPayload = {
				kind: 'construct-interval',
				root,
				natureId,
				target,
				choices: constructIntervalChoices(root, target, random)
			};
			return {
				id: `intervals-construct-${level}-${seed}-${index}`,
				topicId: context.topicId,
				layer: 'cultural',
				tradition: 'western-common-practice',
				skill: context.skill ?? 'construct',
				statement: {
					text: `Build ${intervalNatureLabel(nature)} above ${root.id}.`,
					representation: representations.default,
					payload
				},
				expectedAnswer: {
					type: 'interval-construction',
					value: target.id
				},
				representations: {
					default: representations.default,
					allowed: [...representations.allowed]
				},
				parameters: {
					level,
					rootNoteId: root.id,
					natureId,
					targetNoteId: target.id,
					semitones: intervalSemitones(nature)
				}
			};
		});
	};
}

function createIntervalCompareGenerator(level: number): QuestionGenerator {
	return (context: QuestionGeneratorContext): Question[] => {
		const seed = normalizeSeed(context.seed);
		const count = Math.max(1, Math.floor(context.count ?? DEFAULT_QUIZ_QUESTION_COUNT));
		const random = createSeededRandom(seed);
		const pool = intervalNaturesForLevel(level);
		const representations = intervalQuestionRepresentations(context.skill ?? 'compare');

		return Array.from({ length: count }, (_, index) => {
			const roll = random();
			const relation: IntervalComparison =
				roll < 1 / 3 ? 'equal' : roll < 2 / 3 ? 'larger' : 'smaller';
			const pairs: Array<[IntervalNature, IntervalNature]> = [];
			for (const first of pool) {
				for (const second of pool) {
					if (compareIntervalRelation(first, second) === relation) {
						pairs.push([first, second]);
					}
				}
			}
			const chosenPairs =
				pairs.length > 0 ? pairs : [[pool[0], pool[0]] as [IntervalNature, IntervalNature]];
			const [firstNature, secondNature] =
				chosenPairs[Math.floor(random() * chosenPairs.length)] ?? chosenPairs[0];
			const firstRoot = pickIntervalRoot(random);
			const secondRoot = pickIntervalRoot(random);
			const first = intervalPayloadPair(firstRoot, firstNature);
			const second = intervalPayloadPair(secondRoot, secondNature);
			const options: ChoiceOption[] = [
				{ id: 'larger', text: 'Larger' },
				{ id: 'smaller', text: 'Smaller' },
				{ id: 'equal', text: 'Equal' }
			];
			const payload: CompareIntervalPayload = {
				kind: 'compare-interval',
				first: first.pair,
				second: second.pair,
				options
			};
			return {
				id: `intervals-compare-${level}-${seed}-${index}`,
				topicId: context.topicId,
				layer: 'cultural',
				tradition: 'western-common-practice',
				skill: context.skill ?? 'compare',
				statement: {
					text: 'Compare the second interval with the first.',
					representation: representations.default,
					payload
				},
				expectedAnswer: {
					type: 'interval-comparison',
					value: compareIntervalRelation(firstNature, secondNature)
				},
				representations: {
					default: representations.default,
					allowed: [...representations.allowed]
				},
				parameters: {
					level,
					firstNatureId: intervalNatureId(firstNature),
					secondNatureId: intervalNatureId(secondNature),
					relation: compareIntervalRelation(firstNature, secondNature)
				}
			};
		});
	};
}

export const generateIntervalIdentifyLevelOneQuestions = createIntervalIdentifyGenerator(1);
export const generateIntervalIdentifyLevelTwoQuestions = createIntervalIdentifyGenerator(2);
export const generateIntervalIdentifyLevelThreeQuestions = createIntervalIdentifyGenerator(3);
export const generateIntervalConstructLevelOneQuestions = createIntervalConstructGenerator(1);
export const generateIntervalConstructLevelTwoQuestions = createIntervalConstructGenerator(2);
export const generateIntervalConstructLevelThreeQuestions = createIntervalConstructGenerator(3);
export const generateIntervalCompareLevelOneQuestions = createIntervalCompareGenerator(1);
export const generateIntervalCompareLevelTwoQuestions = createIntervalCompareGenerator(2);
export const generateIntervalCompareLevelThreeQuestions = createIntervalCompareGenerator(3);

registerQuestionGenerator(
	INTERVALS_IDENTIFY_LEVEL_ONE_GENERATOR_KEY,
	generateIntervalIdentifyLevelOneQuestions
);
registerQuestionGenerator(
	INTERVALS_IDENTIFY_LEVEL_TWO_GENERATOR_KEY,
	generateIntervalIdentifyLevelTwoQuestions
);
registerQuestionGenerator(
	INTERVALS_IDENTIFY_LEVEL_THREE_GENERATOR_KEY,
	generateIntervalIdentifyLevelThreeQuestions
);
registerQuestionGenerator(
	INTERVALS_CONSTRUCT_LEVEL_ONE_GENERATOR_KEY,
	generateIntervalConstructLevelOneQuestions
);
registerQuestionGenerator(
	INTERVALS_CONSTRUCT_LEVEL_TWO_GENERATOR_KEY,
	generateIntervalConstructLevelTwoQuestions
);
registerQuestionGenerator(
	INTERVALS_CONSTRUCT_LEVEL_THREE_GENERATOR_KEY,
	generateIntervalConstructLevelThreeQuestions
);
registerQuestionGenerator(
	INTERVALS_COMPARE_LEVEL_ONE_GENERATOR_KEY,
	generateIntervalCompareLevelOneQuestions
);
registerQuestionGenerator(
	INTERVALS_COMPARE_LEVEL_TWO_GENERATOR_KEY,
	generateIntervalCompareLevelTwoQuestions
);
registerQuestionGenerator(
	INTERVALS_COMPARE_LEVEL_THREE_GENERATOR_KEY,
	generateIntervalCompareLevelThreeQuestions
);
