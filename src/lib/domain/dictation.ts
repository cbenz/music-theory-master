import { createSpelledNote, spelledNoteFromId, type SpelledNote } from './intervals';
import type { NoteName } from './notes';
import type { Question, QuestionDifficulty } from './catalog';
import type {
	NoteDictationGeneratorConstraints,
	NoteDictationMusicalObject
} from './object-generators';
import type { SeededRandom } from './random';
import type { ValidationIssue } from './types';

export type NoteDictationProfile = {
	minNotes: number;
	maxNotes: number;
	octaves: number;
	maxJumpDegrees: number;
	startOctave: number;
};

export const NOTE_DICTATION_DIFFICULTY_PROFILES: Record<QuestionDifficulty, NoteDictationProfile> =
	{
		easy: { minNotes: 4, maxNotes: 6, octaves: 1, maxJumpDegrees: 2, startOctave: 4 },
		medium: { minNotes: 7, maxNotes: 8, octaves: 1, maxJumpDegrees: 4, startOctave: 4 },
		hard: { minNotes: 9, maxNotes: 10, octaves: 2, maxJumpDegrees: 7, startOctave: 4 }
	};

export function noteDictationProfile(difficulty: QuestionDifficulty): NoteDictationProfile {
	return NOTE_DICTATION_DIFFICULTY_PROFILES[difficulty];
}

export function resolveNoteDictationProfile(
	constraints: NoteDictationGeneratorConstraints | undefined,
	difficulty: QuestionDifficulty
): NoteDictationProfile {
	const base = noteDictationProfile(difficulty);
	const octaves =
		typeof constraints?.octaves === 'number' && constraints.octaves > 0
			? Math.trunc(constraints.octaves)
			: base.octaves;
	const minNotes =
		typeof constraints?.minNotes === 'number' && constraints.minNotes > 0
			? Math.trunc(constraints.minNotes)
			: base.minNotes;
	const maxNotes =
		typeof constraints?.maxNotes === 'number' && constraints.maxNotes > 0
			? Math.trunc(constraints.maxNotes)
			: base.maxNotes;
	const maxJumpDegrees =
		typeof constraints?.maxJumpDegrees === 'number' && constraints.maxJumpDegrees >= 0
			? Math.trunc(constraints.maxJumpDegrees)
			: base.maxJumpDegrees;
	const startOctave =
		typeof constraints?.startOctave === 'number' && Number.isInteger(constraints.startOctave)
			? constraints.startOctave
			: base.startOctave;
	return {
		minNotes: Math.min(minNotes, maxNotes),
		maxNotes: Math.max(minNotes, maxNotes),
		octaves,
		maxJumpDegrees,
		startOctave
	};
}

const NATURAL_BY_INDEX: readonly NoteName[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

function naturalNoteAtDegree(degreeIndex: number): SpelledNote {
	const octave = Math.floor(degreeIndex / 7);
	const letter = NATURAL_BY_INDEX[degreeIndex - octave * 7] ?? 'C';
	return createSpelledNote(letter, 0, octave);
}

/**
 * Generates one deterministic natural-note melody as a bounded random walk
 * whose steps are scale degrees. Repeated notes are allowed; the walk reverses
 * direction after at most two consecutive moves in the same direction.
 */
export function generateNoteDictationObject(
	constraints: NoteDictationGeneratorConstraints | undefined,
	difficulty: QuestionDifficulty,
	random: SeededRandom
): NoteDictationMusicalObject {
	const profile = resolveNoteDictationProfile(constraints, difficulty);
	const count = profile.minNotes + Math.floor(random() * (profile.maxNotes - profile.minNotes + 1));
	const registerStart = profile.startOctave * 7;
	const registerEnd = registerStart + profile.octaves * 7 - 1;
	let index = registerStart + Math.floor(random() * (registerEnd - registerStart + 1));
	const notes: SpelledNote[] = [naturalNoteAtDegree(index)];
	let lastDirection = 0;
	let sameDirectionRun = 0;

	while (notes.length < count) {
		const deltas: number[] = [];
		for (let delta = -profile.maxJumpDegrees; delta <= profile.maxJumpDegrees; delta += 1) {
			const target = index + delta;
			if (target < registerStart || target > registerEnd) continue;
			if (delta === 0) {
				deltas.push(0);
				continue;
			}
			const direction = Math.sign(delta);
			if (sameDirectionRun >= 2 && direction === lastDirection) continue;
			deltas.push(delta);
		}
		const delta = deltas[Math.floor(random() * deltas.length)] ?? 0;
		index += delta;
		if (delta !== 0) {
			const direction = Math.sign(delta);
			if (direction === lastDirection) sameDirectionRun += 1;
			else {
				lastDirection = direction;
				sameDirectionRun = 1;
			}
		}
		notes.push(naturalNoteAtDegree(index));
	}

	return {
		kind: 'note-dictation',
		id: notes.map((note) => note.id).join(' '),
		notes
	};
}

export function validateNoteDictationDifficultyConstraints(
	constraints: NoteDictationGeneratorConstraints | undefined,
	difficulty: QuestionDifficulty
): ValidationIssue[] {
	const profile = noteDictationProfile(difficulty);
	const effective = resolveNoteDictationProfile(constraints, difficulty);
	const issues: ValidationIssue[] = [];
	if (
		effective.minNotes < profile.minNotes ||
		effective.maxNotes > profile.maxNotes ||
		effective.minNotes > effective.maxNotes
	) {
		issues.push({
			code: 'incoherent-dictation-difficulty',
			message: `Note dictation note count must stay within ${profile.minNotes}–${profile.maxNotes} for ${difficulty} difficulty`,
			path: 'constraints.minNotes'
		});
	}
	if (effective.octaves !== profile.octaves) {
		issues.push({
			code: 'incoherent-dictation-difficulty',
			message: `Note dictation must span ${profile.octaves} octave(s) for ${difficulty} difficulty`,
			path: 'constraints.octaves'
		});
	}
	if (effective.maxJumpDegrees > profile.maxJumpDegrees) {
		issues.push({
			code: 'incoherent-dictation-difficulty',
			message: `Note dictation jumps must not exceed ${profile.maxJumpDegrees} scale degrees for ${difficulty} difficulty`,
			path: 'constraints.maxJumpDegrees'
		});
	}
	return issues;
}

export function noteDictationExpectedIds(question: Pick<Question, 'expectedAnswer'>): string[] {
	const value = question.expectedAnswer.value;
	if (!Array.isArray(value)) return [];
	const ids: string[] = [];
	for (const item of value) {
		if (typeof item !== 'string') return [];
		const spelled = spelledNoteFromId(item.trim());
		if (!spelled) return [];
		ids.push(spelled.id);
	}
	return ids;
}

export function noteDictationPromptNotes(
	question: Pick<Question, 'expectedAnswer' | 'generated'>
): SpelledNote[] {
	const object = question.generated?.object;
	if (object?.kind === 'note-dictation') return [...object.notes];
	return noteDictationExpectedIds(question)
		.map((id) => spelledNoteFromId(id))
		.filter((note): note is SpelledNote => note !== undefined);
}

function recordValue(value: unknown): Record<string, unknown> | undefined {
	return value && typeof value === 'object' && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: undefined;
}

function noteIdFromValue(value: unknown): string | undefined {
	if (typeof value === 'string') return spelledNoteFromId(value.trim())?.id;
	const record = recordValue(value);
	if (!record) return undefined;
	if (typeof record.noteId === 'string') return spelledNoteFromId(record.noteId.trim())?.id;
	if (typeof record.pitchId === 'string') return spelledNoteFromId(record.pitchId.trim())?.id;
	if (typeof record.id === 'string') return spelledNoteFromId(record.id.trim())?.id;
	if (typeof record.note === 'string') return spelledNoteFromId(record.note.trim())?.id;
	if (record.note !== undefined) return noteIdFromValue(record.note);
	if (typeof record.name === 'string' && typeof record.octave === 'number') {
		const parsed = /^([A-G])(#*|b*)$/.exec(record.name);
		if (!parsed) return undefined;
		const letter = parsed[1] as NoteName;
		const accidental = parsed[2]?.startsWith('#')
			? parsed[2].length
			: parsed[2]?.startsWith('b')
				? -parsed[2].length
				: 0;
		if (!Number.isInteger(record.octave)) return undefined;
		return createSpelledNote(letter, accidental, record.octave).id;
	}
	return undefined;
}

/**
 * Extracts the ordered pitched sequence from a note-dictation answer.
 * String arrays keep their order; event records are ordered by start when all
 * carry one. Durations and positions never enter the comparison.
 */
export function noteDictationSequenceFromAnswer(answer: unknown): string[] | undefined {
	const record = recordValue(answer);
	const items = Array.isArray(answer)
		? answer
		: record && Array.isArray(record.events)
			? record.events
			: record && Array.isArray(record.notes)
				? record.notes
				: undefined;
	if (!items || items.length === 0) return undefined;
	const parsed: Array<{ id: string; start: number | undefined; index: number }> = [];
	for (const [index, item] of items.entries()) {
		const id = noteIdFromValue(item);
		if (!id) return undefined;
		const itemRecord = recordValue(item);
		const start =
			typeof item === 'string'
				? undefined
				: typeof itemRecord?.start === 'number' && Number.isFinite(itemRecord.start)
					? itemRecord.start
					: undefined;
		parsed.push({ id, start, index });
	}
	if (parsed.every((entry) => entry.start !== undefined)) {
		parsed.sort(
			(left, right) => (left.start ?? 0) - (right.start ?? 0) || left.index - right.index
		);
	}
	return parsed.map((entry) => entry.id);
}

export type NoteDictationEvaluation = {
	status: 'unanswered' | 'correct' | 'incorrect';
	correct: boolean | null;
	parts: Array<{ id: string; correct: boolean }>;
};

export function evaluateNoteDictation(
	question: Pick<Question, 'expectedAnswer'>,
	answer: unknown
): NoteDictationEvaluation {
	const expected = noteDictationExpectedIds(question);
	const actual = noteDictationSequenceFromAnswer(answer);
	if (!actual) return { status: 'unanswered', correct: null, parts: [] };
	const correct =
		expected.length === actual.length && expected.every((id, index) => actual[index] === id);
	return {
		status: correct ? 'correct' : 'incorrect',
		correct,
		parts: [{ id: 'pitches', correct }]
	};
}

export function noteDictationPitchesForPrompt(
	question: Pick<Question, 'expectedAnswer' | 'generated'>
): Array<{ frequencyHz: number; midi: number }> {
	return noteDictationPromptNotes(question).map((note) => ({
		frequencyHz: note.frequencyHz,
		midi: note.midi
	}));
}
