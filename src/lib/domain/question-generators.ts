import type {
	Question,
	QuestionGenerator,
	QuestionGeneratorContext,
	QuizActivity,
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
