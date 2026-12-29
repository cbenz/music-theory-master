import { createSpelledNote, spelledNoteFromId, type SpelledNote } from './intervals';
import type { NoteName } from './notes';
import type { Question, QuestionDifficulty } from './catalog';
import {
	rhythmValueBeats,
	rhythmValueId,
	type RhythmNoteValue,
	type RhythmValueSpec
} from './rhythm';
import type {
	NoteDictationGeneratorConstraints,
	NoteDictationMusicalObject,
	WrittenRhythmDictationGeneratorConstraints,
	WrittenRhythmDictationMusicalObject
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

export const WRITTEN_RHYTHM_DICTATION_TEMPO = 80;
const WRITTEN_RHYTHM_DICTATION_VALUES: readonly RhythmNoteValue[] = ['quarter', 'half'];
const RHYTHM_EPSILON = 1e-6;

export type WrittenRhythmDictationProfile = {
	beats: number;
};

export const WRITTEN_RHYTHM_DICTATION_DIFFICULTY_PROFILES: Record<
	QuestionDifficulty,
	WrittenRhythmDictationProfile
> = {
	easy: { beats: 4 },
	medium: { beats: 4 },
	hard: { beats: 8 }
};

export type WrittenRhythmDictationEvent = {
	start: number;
	duration: number;
};

export function writtenRhythmDictationProfile(
	difficulty: QuestionDifficulty
): WrittenRhythmDictationProfile {
	return WRITTEN_RHYTHM_DICTATION_DIFFICULTY_PROFILES[difficulty];
}

function isWrittenRhythmValue(value: unknown): value is RhythmNoteValue {
	return (
		typeof value === 'string' &&
		(WRITTEN_RHYTHM_DICTATION_VALUES as readonly string[]).includes(value)
	);
}

export function resolveWrittenRhythmDictationProfile(
	constraints: WrittenRhythmDictationGeneratorConstraints | undefined,
	difficulty: QuestionDifficulty
): WrittenRhythmDictationProfile {
	const base = writtenRhythmDictationProfile(difficulty);
	const beats =
		typeof constraints?.beats === 'number' &&
		Number.isInteger(constraints.beats) &&
		constraints.beats > 0
			? constraints.beats
			: base.beats;
	return { beats };
}

function resolveWrittenRhythmValues(
	constraints: WrittenRhythmDictationGeneratorConstraints | undefined
): RhythmNoteValue[] {
	const configured = Array.isArray(constraints?.values)
		? constraints.values.filter(isWrittenRhythmValue)
		: [];
	const values = configured.length > 0 ? configured : [...WRITTEN_RHYTHM_DICTATION_VALUES];
	return [...new Set(values)];
}

/**
 * Generates one deterministic rhythm made only of quarter and half values
 * whose durations sum exactly to the difficulty beat budget.
 */
export function generateWrittenRhythmDictationObject(
	constraints: WrittenRhythmDictationGeneratorConstraints | undefined,
	difficulty: QuestionDifficulty,
	random: SeededRandom
): WrittenRhythmDictationMusicalObject {
	const { beats } = resolveWrittenRhythmDictationProfile(constraints, difficulty);
	const allowed = resolveWrittenRhythmValues(constraints);
	const values: RhythmValueSpec[] = [];
	let remaining = beats;
	while (remaining > 0) {
		const candidates = allowed.filter((value) => rhythmValueBeats({ value }) <= remaining);
		let chosen: RhythmNoteValue;
		if (candidates.length > 0) {
			chosen = candidates[Math.floor(random() * candidates.length)] ?? candidates[0];
		} else {
			chosen = 'quarter';
		}
		const spec: RhythmValueSpec = { value: chosen };
		const duration = rhythmValueBeats(spec);
		if (duration <= 0 || duration > remaining + RHYTHM_EPSILON) break;
		values.push(spec);
		remaining -= duration;
	}
	return {
		kind: 'written-rhythm-dictation',
		id: values.map((value) => rhythmValueId(value)).join(' '),
		values,
		beats
	};
}

export function validateWrittenRhythmDictationConstraints(
	constraints: WrittenRhythmDictationGeneratorConstraints,
	path: string,
	issues: ValidationIssue[]
): void {
	const beats = constraints.beats;
	if (
		beats !== undefined &&
		(typeof beats !== 'number' || !Number.isInteger(beats) || beats < 1 || beats > 64)
	) {
		issues.push({
			code: 'invalid-dictation-beats',
			message: 'Written rhythm dictation beats must be an integer between 1 and 64',
			path: `${path}.beats`
		});
	}
	if (constraints.values !== undefined) {
		if (!Array.isArray(constraints.values) || constraints.values.length === 0) {
			issues.push({
				code: 'empty-constraint-list',
				message: 'Written rhythm dictation values cannot be empty',
				path: `${path}.values`
			});
		} else {
			for (const value of constraints.values) {
				if (!isWrittenRhythmValue(value)) {
					issues.push({
						code: 'invalid-dictation-values',
						message: `Written rhythm dictation only supports quarter and half values, got ${String(value)}`,
						path: `${path}.values`
					});
				}
			}
			const effective = resolveWrittenRhythmValues(constraints);
			if (
				typeof beats === 'number' &&
				Number.isInteger(beats) &&
				beats > 0 &&
				effective.every((value) => rhythmValueBeats({ value }) === 2) &&
				beats % 2 !== 0
			) {
				issues.push({
					code: 'invalid-dictation-values',
					message: 'Half-note-only written rhythm dictation requires an even beat budget',
					path: `${path}.values`
				});
			}
		}
	}
}

export function validateWrittenRhythmDictationDifficultyConstraints(
	constraints: WrittenRhythmDictationGeneratorConstraints | undefined,
	difficulty: QuestionDifficulty
): ValidationIssue[] {
	const profile = writtenRhythmDictationProfile(difficulty);
	const effective = resolveWrittenRhythmDictationProfile(constraints, difficulty);
	if (effective.beats !== profile.beats) {
		return [
			{
				code: 'incoherent-dictation-difficulty',
				message: `Written rhythm dictation must total ${profile.beats} beats for ${difficulty} difficulty`,
				path: 'constraints.beats'
			}
		];
	}
	return [];
}

export function writtenRhythmDictationValues(
	question: Pick<Question, 'expectedAnswer' | 'generated'>
): RhythmValueSpec[] {
	const object = question.generated?.object;
	if (object?.kind === 'written-rhythm-dictation') return [...object.values];
	const events = writtenRhythmDictationExpectedEvents(question);
	const values: RhythmValueSpec[] = [];
	for (const event of events) {
		const value = rhythmValueForDuration(event.duration);
		if (!value) return [];
		values.push(value);
	}
	return values;
}

export function rhythmValueForDuration(duration: number): RhythmValueSpec | undefined {
	if (Math.abs(duration - 1) <= RHYTHM_EPSILON) return { value: 'quarter' };
	if (Math.abs(duration - 2) <= RHYTHM_EPSILON) return { value: 'half' };
	return undefined;
}

export function rhythmValuesFromDictationEvents(
	events: readonly WrittenRhythmDictationEvent[]
): RhythmValueSpec[] {
	return [...events]
		.sort((left, right) => left.start - right.start)
		.map((event) => rhythmValueForDuration(event.duration))
		.filter((value): value is RhythmValueSpec => value !== undefined);
}

function eventFromValue(value: unknown): WrittenRhythmDictationEvent | undefined {
	const record = recordValue(value);
	if (!record) return undefined;
	const start = record.start;
	const duration = record.duration;
	if (
		typeof start !== 'number' ||
		!Number.isFinite(start) ||
		start < 0 ||
		typeof duration !== 'number' ||
		!Number.isFinite(duration) ||
		duration <= 0
	) {
		return undefined;
	}
	return { start, duration };
}

export function writtenRhythmDictationSequenceFromAnswer(
	answer: unknown
): WrittenRhythmDictationEvent[] | undefined {
	const record = recordValue(answer);
	const items = Array.isArray(answer)
		? answer
		: record && Array.isArray(record.events)
			? record.events
			: undefined;
	if (!items || items.length === 0) return undefined;
	const parsed: WrittenRhythmDictationEvent[] = [];
	for (const item of items) {
		const event = eventFromValue(item);
		if (!event) return undefined;
		parsed.push(event);
	}
	return parsed
		.map((event, index) => ({ event, index }))
		.sort((left, right) => left.event.start - right.event.start || left.index - right.index)
		.map((entry) => entry.event);
}

export function writtenRhythmDictationExpectedEvents(
	question: Pick<Question, 'expectedAnswer'>
): WrittenRhythmDictationEvent[] {
	const value = question.expectedAnswer.value;
	if (!Array.isArray(value)) return [];
	const events: WrittenRhythmDictationEvent[] = [];
	for (const item of value) {
		const event = eventFromValue(item);
		if (!event) return [];
		events.push(event);
	}
	return events;
}

export type WrittenRhythmDictationEvaluation = {
	status: 'unanswered' | 'correct' | 'incorrect';
	correct: boolean | null;
	parts: Array<{ id: string; correct: boolean }>;
};

export function evaluateWrittenRhythmDictation(
	question: Pick<Question, 'expectedAnswer'>,
	answer: unknown
): WrittenRhythmDictationEvaluation {
	const expected = writtenRhythmDictationExpectedEvents(question);
	const actual = writtenRhythmDictationSequenceFromAnswer(answer);
	if (!actual) return { status: 'unanswered', correct: null, parts: [] };
	const correct =
		expected.length === actual.length &&
		expected.every(
			(event, index) =>
				Math.abs(event.start - actual[index].start) <= RHYTHM_EPSILON &&
				Math.abs(event.duration - actual[index].duration) <= RHYTHM_EPSILON
		);
	return {
		status: correct ? 'correct' : 'incorrect',
		correct,
		parts: [{ id: 'rhythm', correct }]
	};
}
