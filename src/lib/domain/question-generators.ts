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
import {
	stableQuestionId,
	uniqueQuestionId,
	type CompareIntervalPayload,
	type ConceptChoicePayload,
	type ConstructChordPayload,
	type ConstructIntervalPayload,
	type ConstructNotePayload,
	type FixChordPayload,
	type IdentifyChordPayload,
	type IdentifyIntervalPayload,
	type IdentifyNotePayload,
	type IntervalPayloadPair
} from './questions';
import type {
	ChoiceOption,
	Layer,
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

	const used = new Set<string>();
	return Array.from({ length: count }, (_, index) => {
		let relation = pickRelation(random);
		let pair = pickPitchPair(random, relation);
		let baseId = stableQuestionId('compare-pitch', pair.firstFrequencyHz, pair.secondFrequencyHz);
		let attempts = 0;
		while (used.has(baseId) && attempts < 200) {
			relation = pickRelation(random);
			pair = pickPitchPair(random, relation);
			baseId = stableQuestionId('compare-pitch', pair.firstFrequencyHz, pair.secondFrequencyHz);
			attempts += 1;
		}
		return {
			id: uniqueQuestionId(baseId, used, index),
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
		const shuffledSources = shuffle(sources, random);

		// Group sources by Skill, preserving the seeded source order.
		const skillGroups = new Map<string, QuizActivity[]>();
		for (const source of shuffledSources) {
			const key = source.skill ?? 'general';
			const group = skillGroups.get(key);
			if (group) group.push(source);
			else skillGroups.set(key, [source]);
		}

		const poolsBySource = new Map<QuizActivity, Question[]>();
		shuffledSources.forEach((source, sourceIndex) => {
			const sourceSeed = (seed ^ Math.imul(sourceIndex + 1, 0x9e3779b9)) >>> 0;
			poolsBySource.set(
				source,
				source.generator({
					topicId: source.topicId,
					skill: source.skill,
					level: source.level,
					seed: sourceSeed,
					count
				})
			);
		});

		// Interleave each Skill's sources into one queue, then draw round-robin
		// across Skill queues so the first cycle covers every distinct Skill.
		const skillQueues: Question[][] = [];
		for (const group of skillGroups.values()) {
			const cursors = new Array<number>(group.length).fill(0);
			const queue: Question[] = [];
			let madeProgress = true;
			while (madeProgress) {
				madeProgress = false;
				for (let index = 0; index < group.length; index += 1) {
					const pool = poolsBySource.get(group[index]) ?? [];
					if (cursors[index] < pool.length) {
						queue.push(pool[cursors[index]]);
						cursors[index] += 1;
						madeProgress = true;
					}
				}
			}
			if (queue.length > 0) skillQueues.push(queue);
		}

		const selected: Question[] = [];
		const skillCursors = new Array<number>(skillQueues.length).fill(0);
		let madeProgress = true;
		while (selected.length < count && madeProgress) {
			madeProgress = false;
			for (let index = 0; index < skillQueues.length; index += 1) {
				if (selected.length >= count) break;
				const queue = skillQueues[index];
				const cursor = skillCursors[index];
				if (cursor < queue.length) {
					selected.push(queue[cursor]);
					skillCursors[index] = cursor + 1;
					madeProgress = true;
				}
			}
		}
		return selected;
	};
}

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
		allowed: [
			'keyboard' as const,
			'staff' as const,
			'degrees' as const,
			'piano-roll' as const,
			'fretboard' as const
		]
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
	const used = new Set<string>();
	let previousId: string | undefined;

	return Array.from({ length: count }, (_, index) => {
		let note = pickNote(random, notes, previousId);
		let baseId = stableQuestionId('note-names-identify', context.level ?? 1, note.id);
		let attempts = 0;
		while (used.has(baseId) && attempts < 200) {
			note = pickNote(random, notes, previousId);
			baseId = stableQuestionId('note-names-identify', context.level ?? 1, note.id);
			attempts += 1;
		}
		previousId = note.id;
		const payload: IdentifyNotePayload = { kind: 'identify-note', note, options };
		return {
			id: uniqueQuestionId(baseId, used, index),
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
	const used = new Set<string>();
	let previousId: string | undefined;

	return Array.from({ length: count }, (_, index) => {
		let target = pickNote(random, notes, previousId);
		let baseId = stableQuestionId('note-names-construct', context.level ?? 1, target.id);
		let attempts = 0;
		while (used.has(baseId) && attempts < 200) {
			target = pickNote(random, notes, previousId);
			baseId = stableQuestionId('note-names-construct', context.level ?? 1, target.id);
			attempts += 1;
		}
		previousId = target.id;
		const payload: ConstructNotePayload = {
			kind: 'construct-note',
			target,
			choices: notes
		};
		return {
			id: uniqueQuestionId(baseId, used, index),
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
		const used = new Set<string>();
		return chords.map((chord, index) => {
			const payload: IdentifyChordPayload = {
				kind: 'identify-chord',
				chord,
				options: identifyChordOptions(chord, random)
			};
			return {
				id: uniqueQuestionId(
					stableQuestionId('chords-identify', level, chordAnswerKey(chord)),
					used,
					index
				),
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
		const used = new Set<string>();
		return chords.map((target, index) => {
			const payload: ConstructChordPayload = {
				kind: 'construct-chord',
				target,
				choices: constructChordChoices(target, random)
			};
			return {
				id: uniqueQuestionId(
					stableQuestionId('chords-construct', level, chordAnswerKey(target)),
					used,
					index
				),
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
		const used = new Set<string>();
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
				id: uniqueQuestionId(
					stableQuestionId('chords-fix', level, chordAnswerKey(target), plan.wrongNoteId),
					used,
					index
				),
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
		const used = new Set<string>();
		let previousNatureId: string | undefined;

		return Array.from({ length: count }, (_, index) => {
			let nature = pickIntervalNature(pool, random, previousNatureId);
			let root = pickIntervalRoot(random);
			let second = constructInterval(root, nature);
			let baseId = stableQuestionId('intervals-identify', level, root.id, intervalNatureId(nature));
			let attempts = 0;
			while (used.has(baseId) && attempts < 200) {
				nature = pickIntervalNature(pool, random, previousNatureId);
				root = pickIntervalRoot(random);
				second = constructInterval(root, nature);
				baseId = stableQuestionId('intervals-identify', level, root.id, intervalNatureId(nature));
				attempts += 1;
			}
			const natureId = intervalNatureId(nature);
			previousNatureId = natureId;
			const payload: IdentifyIntervalPayload = {
				kind: 'identify-interval',
				notes: [root, second],
				options: intervalNatureOptions(nature, pool, random)
			};
			return {
				id: uniqueQuestionId(baseId, used, index),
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
		const used = new Set<string>();
		let previousNatureId: string | undefined;

		return Array.from({ length: count }, (_, index) => {
			let nature = pickIntervalNature(pool, random, previousNatureId);
			let root = pickIntervalRoot(random);
			let target = constructInterval(root, nature);
			let baseId = stableQuestionId(
				'intervals-construct',
				level,
				root.id,
				intervalNatureId(nature)
			);
			let attempts = 0;
			while (used.has(baseId) && attempts < 200) {
				nature = pickIntervalNature(pool, random, previousNatureId);
				root = pickIntervalRoot(random);
				target = constructInterval(root, nature);
				baseId = stableQuestionId('intervals-construct', level, root.id, intervalNatureId(nature));
				attempts += 1;
			}
			const natureId = intervalNatureId(nature);
			previousNatureId = natureId;
			const payload: ConstructIntervalPayload = {
				kind: 'construct-interval',
				root,
				natureId,
				target,
				choices: constructIntervalChoices(root, target, random)
			};
			return {
				id: uniqueQuestionId(baseId, used, index),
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
		const used = new Set<string>();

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

			let firstNature: IntervalNature;
			let secondNature: IntervalNature;
			let firstRoot: SpelledNote;
			let secondRoot: SpelledNote;
			let first: { pair: IntervalPayloadPair; second: SpelledNote };
			let second: { pair: IntervalPayloadPair; second: SpelledNote };
			let baseId: string;
			let attempts = 0;
			do {
				[firstNature, secondNature] =
					chosenPairs[Math.floor(random() * chosenPairs.length)] ?? chosenPairs[0];
				firstRoot = pickIntervalRoot(random);
				secondRoot = pickIntervalRoot(random);
				first = intervalPayloadPair(firstRoot, firstNature);
				second = intervalPayloadPair(secondRoot, secondNature);
				baseId = stableQuestionId(
					'intervals-compare',
					level,
					firstRoot.id,
					intervalNatureId(firstNature),
					secondRoot.id,
					intervalNatureId(secondNature)
				);
				attempts += 1;
			} while (used.has(baseId) && attempts < 200);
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
				id: uniqueQuestionId(baseId, used, index),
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

export type ConceptBankOption = {
	id: string;
	messageKey: string;
	text: string;
};

export type ConceptBankEntry = {
	id: string;
	promptKey: string;
	promptText: string;
	options: ConceptBankOption[];
	answer: string;
};

export type ConceptQuizOptions = {
	topicId: string;
	layer: Layer;
	skill: Skill;
	level?: number;
	tradition?: string;
	representations: RepresentationSpec;
};

function createConceptQuizGenerator(
	bank: readonly ConceptBankEntry[],
	options: ConceptQuizOptions
): QuestionGenerator {
	return (context: QuestionGeneratorContext): Question[] => {
		const seed = normalizeSeed(context.seed);
		const count = Math.max(1, Math.floor(context.count ?? DEFAULT_QUIZ_QUESTION_COUNT));
		const random = createSeededRandom(seed);
		let ordered = shuffle([...bank], random);
		while (ordered.length < count) {
			ordered = [...ordered, ...shuffle([...bank], random)];
		}
		const used = new Set<string>();
		return Array.from({ length: count }, (_, index) => {
			const entry = ordered[index % ordered.length];
			const payload: ConceptChoicePayload = {
				kind: 'concept-choice',
				promptKey: entry.promptKey,
				options: entry.options.map((option) => ({
					id: option.id,
					text: option.text,
					messageKey: option.messageKey
				}))
			};
			const representations: RepresentationSpec = {
				default: options.representations.default,
				allowed: [...options.representations.allowed]
			};
			return {
				id: uniqueQuestionId(stableQuestionId(entry.id), used, index),
				topicId: context.topicId || options.topicId,
				layer: options.layer,
				...(options.tradition ? { tradition: options.tradition } : {}),
				skill: context.skill ?? options.skill,
				statement: {
					text: entry.promptText,
					messageKey: entry.promptKey,
					representation: representations.default,
					payload
				},
				expectedAnswer: { type: 'choice', value: entry.answer },
				representations,
				parameters: {
					conceptId: entry.id,
					...(options.level !== undefined ? { level: options.level } : {})
				}
			};
		});
	};
}

const SOUND_CONCEPT_BANK: readonly ConceptBankEntry[] = [
	{
		id: 'sound-amplitude-louder',
		promptKey: 'quiz_sound_amplitude_louder_prompt',
		promptText: 'You increase the amplitude of a sound wave. What do you hear?',
		options: [
			{
				id: 'louder',
				messageKey: 'quiz_sound_amplitude_louder_option_louder',
				text: 'It sounds louder'
			},
			{
				id: 'higher',
				messageKey: 'quiz_sound_amplitude_louder_option_higher',
				text: 'It sounds higher'
			},
			{
				id: 'lower',
				messageKey: 'quiz_sound_amplitude_louder_option_lower',
				text: 'It sounds lower'
			}
		],
		answer: 'louder'
	},
	{
		id: 'sound-timbre-same-pitch',
		promptKey: 'quiz_sound_timbre_same_pitch_prompt',
		promptText:
			'Two instruments play the same frequency. What differs when their waveforms differ?',
		options: [
			{
				id: 'timbre',
				messageKey: 'quiz_sound_timbre_same_pitch_option_timbre',
				text: 'Their timbre'
			},
			{ id: 'pitch', messageKey: 'quiz_sound_timbre_same_pitch_option_pitch', text: 'Their pitch' },
			{
				id: 'duration',
				messageKey: 'quiz_sound_timbre_same_pitch_option_duration',
				text: 'Their duration'
			}
		],
		answer: 'timbre'
	},
	{
		id: 'sound-harmonics-multiples',
		promptKey: 'quiz_sound_harmonics_multiples_prompt',
		promptText: 'What are the harmonics of a periodic sound?',
		options: [
			{
				id: 'multiples',
				messageKey: 'quiz_sound_harmonics_multiples_option_multiples',
				text: 'Whole-number multiples of the fundamental'
			},
			{
				id: 'random',
				messageKey: 'quiz_sound_harmonics_multiples_option_random',
				text: 'Random unrelated frequencies'
			},
			{
				id: 'below',
				messageKey: 'quiz_sound_harmonics_multiples_option_below',
				text: 'Frequencies below the fundamental'
			}
		],
		answer: 'multiples'
	},
	{
		id: 'sound-interference-beating',
		promptKey: 'quiz_sound_interference_beating_prompt',
		promptText: 'Two sine waves at slightly different frequencies play together. What do you hear?',
		options: [
			{
				id: 'beating',
				messageKey: 'quiz_sound_interference_beating_option_beating',
				text: 'Beating from interference'
			},
			{
				id: 'pure',
				messageKey: 'quiz_sound_interference_beating_option_pure',
				text: 'One pure steady pitch'
			},
			{
				id: 'silence',
				messageKey: 'quiz_sound_interference_beating_option_silence',
				text: 'Silence'
			}
		],
		answer: 'beating'
	},
	{
		id: 'sound-waveform-time',
		promptKey: 'quiz_sound_waveform_time_prompt',
		promptText: 'Which view shows how a sound wave changes over time?',
		options: [
			{
				id: 'waveform',
				messageKey: 'quiz_sound_waveform_time_option_waveform',
				text: 'The waveform'
			},
			{
				id: 'spectrum',
				messageKey: 'quiz_sound_waveform_time_option_spectrum',
				text: 'The spectrum'
			},
			{ id: 'staff', messageKey: 'quiz_sound_waveform_time_option_staff', text: 'The staff' }
		],
		answer: 'waveform'
	},
	{
		id: 'sound-spectrum-frequency',
		promptKey: 'quiz_sound_spectrum_frequency_prompt',
		promptText: 'Which view shows the frequencies contained in a sound?',
		options: [
			{
				id: 'spectrum',
				messageKey: 'quiz_sound_spectrum_frequency_option_spectrum',
				text: 'The spectrum'
			},
			{
				id: 'waveform',
				messageKey: 'quiz_sound_spectrum_frequency_option_waveform',
				text: 'The waveform'
			},
			{
				id: 'keyboard',
				messageKey: 'quiz_sound_spectrum_frequency_option_keyboard',
				text: 'The keyboard'
			}
		],
		answer: 'spectrum'
	}
];

const INTERVAL_RATIO_BANK: readonly ConceptBankEntry[] = [
	{
		id: 'intervals-ratio-octave',
		promptKey: 'quiz_intervals_ratio_octave_prompt',
		promptText: 'Which simple ratio corresponds to an octave?',
		options: [
			{ id: '2:1', messageKey: 'quiz_intervals_ratio_octave_option_2_1', text: '2:1' },
			{ id: '3:2', messageKey: 'quiz_intervals_ratio_octave_option_3_2', text: '3:2' },
			{ id: '4:3', messageKey: 'quiz_intervals_ratio_octave_option_4_3', text: '4:3' }
		],
		answer: '2:1'
	},
	{
		id: 'intervals-ratio-fifth',
		promptKey: 'quiz_intervals_ratio_fifth_prompt',
		promptText: 'Which simple ratio corresponds to a perfect fifth?',
		options: [
			{ id: '3:2', messageKey: 'quiz_intervals_ratio_fifth_option_3_2', text: '3:2' },
			{ id: '2:1', messageKey: 'quiz_intervals_ratio_fifth_option_2_1', text: '2:1' },
			{ id: '5:4', messageKey: 'quiz_intervals_ratio_fifth_option_5_4', text: '5:4' }
		],
		answer: '3:2'
	},
	{
		id: 'intervals-ratio-fourth',
		promptKey: 'quiz_intervals_ratio_fourth_prompt',
		promptText: 'Which simple ratio corresponds to a perfect fourth?',
		options: [
			{ id: '4:3', messageKey: 'quiz_intervals_ratio_fourth_option_4_3', text: '4:3' },
			{ id: '3:2', messageKey: 'quiz_intervals_ratio_fourth_option_3_2', text: '3:2' },
			{ id: '5:4', messageKey: 'quiz_intervals_ratio_fourth_option_5_4', text: '5:4' }
		],
		answer: '4:3'
	},
	{
		id: 'intervals-ratio-major-third',
		promptKey: 'quiz_intervals_ratio_major_third_prompt',
		promptText: 'Which simple ratio corresponds to a just major third?',
		options: [
			{ id: '5:4', messageKey: 'quiz_intervals_ratio_major_third_option_5_4', text: '5:4' },
			{ id: '4:3', messageKey: 'quiz_intervals_ratio_major_third_option_4_3', text: '4:3' },
			{ id: '2:1', messageKey: 'quiz_intervals_ratio_major_third_option_2_1', text: '2:1' }
		],
		answer: '5:4'
	}
];

const INTERVAL_CONSONANCE_BANK: readonly ConceptBankEntry[] = [
	{
		id: 'intervals-consonance-beating',
		promptKey: 'quiz_intervals_consonance_beating_prompt',
		promptText: 'Two close frequencies played together produce slow beats. Why?',
		options: [
			{
				id: 'interference',
				messageKey: 'quiz_intervals_consonance_beating_option_interference',
				text: 'Their waves interfere constructively and destructively'
			},
			{
				id: 'louder',
				messageKey: 'quiz_intervals_consonance_beating_option_louder',
				text: 'The second wave simply adds volume'
			},
			{
				id: 'pitch',
				messageKey: 'quiz_intervals_consonance_beating_option_pitch',
				text: 'The pitch drops by an octave'
			}
		],
		answer: 'interference'
	},
	{
		id: 'intervals-consonance-roughness',
		promptKey: 'quiz_intervals_consonance_roughness_prompt',
		promptText: 'Which interval is generally heard as most consonant in isolation?',
		options: [
			{
				id: 'octave',
				messageKey: 'quiz_intervals_consonance_roughness_option_octave',
				text: 'An octave'
			},
			{
				id: 'second',
				messageKey: 'quiz_intervals_consonance_roughness_option_second',
				text: 'A minor second'
			},
			{
				id: 'tritone',
				messageKey: 'quiz_intervals_consonance_roughness_option_tritone',
				text: 'A tritone'
			}
		],
		answer: 'octave'
	}
];

const CHORD_SERIES_BANK: readonly ConceptBankEntry[] = [
	{
		id: 'chords-series-octave',
		promptKey: 'quiz_chords_series_octave_prompt',
		promptText:
			'In the harmonic series, which interval is the second partial above the fundamental?',
		options: [
			{ id: 'octave', messageKey: 'quiz_chords_series_octave_option_octave', text: 'An octave' },
			{
				id: 'fifth',
				messageKey: 'quiz_chords_series_octave_option_fifth',
				text: 'A perfect fifth'
			},
			{ id: 'third', messageKey: 'quiz_chords_series_octave_option_third', text: 'A major third' }
		],
		answer: 'octave'
	},
	{
		id: 'chords-series-triads',
		promptKey: 'quiz_chords_series_triads_prompt',
		promptText: 'A major triad approximates which simple frequency ratios above its root?',
		options: [
			{ id: '4-5-6', messageKey: 'quiz_chords_series_triads_option_4_5_6', text: '4 : 5 : 6' },
			{ id: '1-2-3', messageKey: 'quiz_chords_series_triads_option_1_2_3', text: '1 : 2 : 3' },
			{ id: '2-3-4', messageKey: 'quiz_chords_series_triads_option_2_3_4', text: '2 : 3 : 4' }
		],
		answer: '4-5-6'
	}
];

const CHORD_CONSONANCE_BANK: readonly ConceptBankEntry[] = [
	{
		id: 'chords-consonance-triad',
		promptKey: 'quiz_chords_consonance_triad_prompt',
		promptText: 'Why does a major triad sound consonant?',
		options: [
			{
				id: 'overtones',
				messageKey: 'quiz_chords_consonance_triad_option_overtones',
				text: 'Its notes share many overtones'
			},
			{
				id: 'loudness',
				messageKey: 'quiz_chords_consonance_triad_option_loudness',
				text: 'Its notes are equally loud'
			},
			{
				id: 'duration',
				messageKey: 'quiz_chords_consonance_triad_option_duration',
				text: 'Its notes have the same duration'
			}
		],
		answer: 'overtones'
	},
	{
		id: 'chords-consonance-roughness',
		promptKey: 'quiz_chords_consonance_roughness_prompt',
		promptText: 'Which chord quality contains a clashing tritone between root and fifth?',
		options: [
			{
				id: 'diminished',
				messageKey: 'quiz_chords_consonance_roughness_option_diminished',
				text: 'A diminished triad'
			},
			{
				id: 'major',
				messageKey: 'quiz_chords_consonance_roughness_option_major',
				text: 'A major triad'
			},
			{
				id: 'minor',
				messageKey: 'quiz_chords_consonance_roughness_option_minor',
				text: 'A minor triad'
			}
		],
		answer: 'diminished'
	}
];

export const generateSoundAcousticsIdentifyQuestions = createConceptQuizGenerator(
	SOUND_CONCEPT_BANK,
	{
		topicId: 'sound-acoustics',
		layer: 'physical',
		skill: 'identify',
		level: 1,
		representations: { default: 'audio', allowed: ['audio', 'waveform', 'spectrum'] }
	}
);

export const generateIntervalsRatioQuestions = createConceptQuizGenerator(INTERVAL_RATIO_BANK, {
	topicId: 'intervals',
	layer: 'physical',
	skill: 'identify',
	level: 4,
	representations: { default: 'keyboard', allowed: ['keyboard', 'degrees', 'audio'] }
});

export const generateIntervalsConsonanceQuestions = createConceptQuizGenerator(
	INTERVAL_CONSONANCE_BANK,
	{
		topicId: 'intervals',
		layer: 'psychoacoustic',
		skill: 'compare',
		level: 4,
		representations: { default: 'audio', allowed: ['audio', 'keyboard', 'degrees'] }
	}
);

export const generateChordsSeriesQuestions = createConceptQuizGenerator(CHORD_SERIES_BANK, {
	topicId: 'chords',
	layer: 'physical',
	skill: 'identify',
	level: 3,
	representations: { default: 'keyboard', allowed: ['keyboard', 'degrees', 'audio'] }
});

export const generateChordsConsonanceQuestions = createConceptQuizGenerator(CHORD_CONSONANCE_BANK, {
	topicId: 'chords',
	layer: 'psychoacoustic',
	skill: 'identify',
	level: 4,
	representations: { default: 'audio', allowed: ['audio', 'keyboard', 'degrees'] }
});

export const SOUND_ACOUSTICS_IDENTIFY_LEVEL_ONE_GENERATOR_KEY = quizGeneratorKey(
	'sound-acoustics',
	'identify',
	1
);
export const INTERVALS_IDENTIFY_LEVEL_FOUR_GENERATOR_KEY = quizGeneratorKey(
	'intervals',
	'identify',
	4
);
export const INTERVALS_COMPARE_LEVEL_FOUR_GENERATOR_KEY = quizGeneratorKey(
	'intervals',
	'compare',
	4
);
export const CHORDS_IDENTIFY_LEVEL_THREE_GENERATOR_KEY = quizGeneratorKey('chords', 'identify', 3);
export const CHORDS_IDENTIFY_LEVEL_FOUR_GENERATOR_KEY = quizGeneratorKey('chords', 'identify', 4);

registerQuestionGenerator(
	SOUND_ACOUSTICS_IDENTIFY_LEVEL_ONE_GENERATOR_KEY,
	generateSoundAcousticsIdentifyQuestions
);
registerQuestionGenerator(
	INTERVALS_IDENTIFY_LEVEL_FOUR_GENERATOR_KEY,
	generateIntervalsRatioQuestions
);
registerQuestionGenerator(
	INTERVALS_COMPARE_LEVEL_FOUR_GENERATOR_KEY,
	generateIntervalsConsonanceQuestions
);
registerQuestionGenerator(CHORDS_IDENTIFY_LEVEL_THREE_GENERATOR_KEY, generateChordsSeriesQuestions);
registerQuestionGenerator(
	CHORDS_IDENTIFY_LEVEL_FOUR_GENERATOR_KEY,
	generateChordsConsonanceQuestions
);
