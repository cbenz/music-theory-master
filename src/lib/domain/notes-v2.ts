import { spelledNoteFromId, type SpelledNote } from './intervals';
import { createSeededRandom } from './question-generators';
import { stableQuestionId, uniqueQuestionId } from './questions';
import type { V2Question } from './v2';

export const A4_FREQUENCY_HZ = 440;
export const A4_NOTE_ID = 'A4';
export const FREQUENCY_NOTE_MIN_HZ = 110;
export const FREQUENCY_NOTE_MAX_HZ = 880;
export const NOTE_LENGTH_MIN_SECONDS = 0.1;
export const NOTE_LENGTH_MAX_SECONDS = 4;
export const LONG_DURATION_THRESHOLD_SECONDS = 1;

export const NUANCE_IDS = ['pp', 'p', 'mp', 'mf', 'f', 'ff'] as const;
export type NuanceId = (typeof NUANCE_IDS)[number];

export const NUANCE_AMPLITUDES: Record<NuanceId, number> = {
	pp: 0.15,
	p: 0.28,
	mp: 0.42,
	mf: 0.58,
	f: 0.78,
	ff: 1
};

export type FrequencyNoteMatch = {
	note: SpelledNote;
	/** Signed distance in cents from the exact note frequency. */
	cents: number;
	/** Exact frequency of the nearest note, used when snapping is on. */
	snappedFrequencyHz: number;
};

const CHROMATIC_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Nearest chromatic note for a frequency, with A4 = 440 Hz as reference. */
export function nearestNoteForFrequency(frequencyHz: number): FrequencyNoteMatch | undefined {
	if (!Number.isFinite(frequencyHz) || frequencyHz <= 0) return undefined;
	const midiFloat = 69 + 12 * Math.log2(frequencyHz / A4_FREQUENCY_HZ);
	const midi = Math.round(midiFloat);
	const pitchClass = ((midi % 12) + 12) % 12;
	const octave = Math.floor(midi / 12) - 1;
	const note = spelledNoteFromId(`${CHROMATIC_NAMES[pitchClass]}${octave}`);
	if (!note) return undefined;
	return {
		note,
		cents: 1200 * Math.log2(frequencyHz / note.frequencyHz),
		snappedFrequencyHz: note.frequencyHz
	};
}

export function noteFrequencyHz(noteId: string): number | undefined {
	return spelledNoteFromId(noteId)?.frequencyHz;
}

export function clampFrequencyToRange(frequencyHz: number, min: number, max: number): number {
	if (!Number.isFinite(frequencyHz)) return min;
	return Math.min(max, Math.max(min, frequencyHz));
}

export function formatFrequencyHz(frequencyHz: number): string {
	if (!Number.isFinite(frequencyHz)) return '';
	const rounded = Math.round(frequencyHz * 10) / 10;
	return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function beatsToSeconds(beats: number, bpm: number): number {
	if (!Number.isFinite(beats) || beats < 0) {
		throw new RangeError(`Invalid beat count: ${beats}`);
	}
	if (!Number.isFinite(bpm) || bpm <= 0) {
		throw new RangeError(`Invalid tempo: ${bpm}`);
	}
	return (beats * 60) / bpm;
}

export function isLongNoteDuration(seconds: number): boolean {
	return seconds >= LONG_DURATION_THRESHOLD_SECONDS;
}

export function clampNoteLengthSeconds(seconds: number): number {
	if (!Number.isFinite(seconds)) return NOTE_LENGTH_MIN_SECONDS;
	return Math.min(NOTE_LENGTH_MAX_SECONDS, Math.max(NOTE_LENGTH_MIN_SECONDS, seconds));
}

export function clampAmplitude(amplitude: number): number {
	if (!Number.isFinite(amplitude)) return 0;
	return Math.min(1, Math.max(0, amplitude));
}

export function amplitudeForNuance(nuance: string): number | undefined {
	return (NUANCE_IDS as readonly string[]).includes(nuance)
		? NUANCE_AMPLITUDES[nuance as NuanceId]
		: undefined;
}

export function nearestNuanceForAmplitude(amplitude: number): NuanceId {
	const clamped = clampAmplitude(amplitude);
	let best: NuanceId = 'pp';
	let bestDistance = Number.POSITIVE_INFINITY;
	for (const id of NUANCE_IDS) {
		const distance = Math.abs(NUANCE_AMPLITUDES[id] - clamped);
		if (distance < bestDistance) {
			best = id;
			bestDistance = distance;
		}
	}
	return best;
}

export type NotesQuestionGeneratorOptions = {
	topicId: string;
	seed?: number;
	count?: number;
};

function normalizeSeed(seed: number | undefined): number {
	return typeof seed === 'number' && Number.isFinite(seed) ? Math.trunc(seed) : 0;
}

function normalizeCount(count: number | undefined, fallback = 4): number {
	return Math.max(1, Math.floor(count ?? fallback));
}

function shuffled<T>(items: T[], seed: number): T[] {
	const random = createSeededRandom(seed);
	const copy = [...items];
	for (let index = copy.length - 1; index > 0; index -= 1) {
		const swapIndex = Math.floor(random() * (index + 1));
		const current = copy[index];
		copy[index] = copy[swapIndex];
		copy[swapIndex] = current;
	}
	return copy;
}

function choiceOptions(options: Array<{ id: string; text?: string; messageKey?: string }>) {
	return options.map((option) => ({
		id: option.id,
		text: option.text ?? option.id,
		...(option.messageKey ? { messageKey: option.messageKey } : {})
	}));
}

const FREQUENCY_BANK = ['A3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'] as const;

function frequencyQuestion(topicId: string, noteId: string): V2Question {
	const note = spelledNoteFromId(noteId);
	if (!note) throw new Error(`Invalid note id: ${noteId}`);
	const bankIndex = FREQUENCY_BANK.indexOf(noteId as (typeof FREQUENCY_BANK)[number]);
	const lower = FREQUENCY_BANK[Math.max(0, bankIndex - 1)];
	const upper = FREQUENCY_BANK[Math.min(FREQUENCY_BANK.length - 1, bankIndex + 1)];
	const distractors = [...new Set([lower, upper, bankIndex === 0 ? 'C5' : 'A3'])]
		.filter((id) => id !== noteId)
		.slice(0, 2);
	const optionIds = [noteId, ...distractors];
	const frequency = formatFrequencyHz(note.frequencyHz);
	return {
		id: stableQuestionId('frequency-to-note', note.id),
		topicId,
		layer: 'psychoacoustic',
		perception: 'hear',
		production: 'name',
		format: 'identify',
		statement: {
			messageKey: 'notes_frequency_to_note_prompt',
			payload: { frequencyHz: note.frequencyHz }
		},
		expectedAnswer: { type: 'choice', value: note.id },
		representations: ['keyboard', 'grid', 'audio'],
		hint: { messageKey: 'notes_frequency_to_note_hint' },
		parameters: {
			kind: 'choice',
			frequencyHz: note.frequencyHz,
			noteId: note.id,
			noteNameOptions: true,
			messageParams: { frequency },
			options: choiceOptions(optionIds.map((id) => ({ id, text: id })))
		}
	};
}

export function generateFrequencyToNoteQuestions(
	options: NotesQuestionGeneratorOptions
): V2Question[] {
	const seed = normalizeSeed(options.seed);
	const count = normalizeCount(options.count);
	const rest = shuffled(
		FREQUENCY_BANK.filter((noteId) => noteId !== A4_NOTE_ID),
		seed
	);
	const ordered = [A4_NOTE_ID, ...rest];
	const unique: V2Question[] = [];
	const used = new Set<string>();
	for (const noteId of ordered) {
		const base = frequencyQuestion(options.topicId, noteId);
		const question = {
			...base,
			id: uniqueQuestionId(base.id, used, unique.length)
		};
		unique.push(question);
		if (unique.length >= count) break;
	}
	return unique;
}

const NOTE_TO_FREQUENCY_BANK = ['A4', 'A3', 'A5', 'C4', 'D4', 'E4', 'G4', 'B4'] as const;

function noteToFrequencyQuestion(topicId: string, noteId: string): V2Question {
	const note = spelledNoteFromId(noteId);
	if (!note) throw new Error(`Invalid note id: ${noteId}`);
	const correct = formatFrequencyHz(note.frequencyHz);
	const bank = [A3Frequency(), A4_FREQUENCY_HZ, 880];
	const candidateFrequencies = [
		correct,
		...bank.map((value) => formatFrequencyHz(value)),
		...NOTE_TO_FREQUENCY_BANK.map(
			(id) => spelledNoteFromId(id)?.frequencyHz ?? A4_FREQUENCY_HZ
		).map((value) => formatFrequencyHz(value))
	];
	const distractors = [...new Set(candidateFrequencies)]
		.filter((value) => value !== correct)
		.slice(0, 2);
	const optionIds = [correct, ...distractors];
	return {
		id: stableQuestionId('note-to-frequency', note.id),
		topicId,
		layer: 'psychoacoustic',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { messageKey: 'notes_note_to_frequency_prompt' },
		expectedAnswer: { type: 'choice', value: correct },
		representations: ['keyboard', 'grid', 'audio'],
		hint: { messageKey: 'notes_note_to_frequency_hint' },
		parameters: {
			kind: 'choice',
			promptNotes: [note.id],
			noteId: note.id,
			options: choiceOptions(optionIds.map((id) => ({ id, text: `${id} Hz` })))
		}
	};
}

function A3Frequency(): number {
	return 220;
}

export function generateNoteToFrequencyQuestions(
	options: NotesQuestionGeneratorOptions
): V2Question[] {
	const seed = normalizeSeed(options.seed);
	const count = normalizeCount(options.count);
	const rest = shuffled(
		NOTE_TO_FREQUENCY_BANK.filter((noteId) => noteId !== A4_NOTE_ID),
		seed
	);
	const unique: V2Question[] = [];
	const used = new Set<string>();
	for (const noteId of [A4_NOTE_ID, ...rest]) {
		const base = noteToFrequencyQuestion(options.topicId, noteId);
		unique.push({ ...base, id: uniqueQuestionId(base.id, used, unique.length) });
		if (unique.length >= count) break;
	}
	return unique;
}

type LengthPrompt = { id: string; beats: number; bpm: number };

const LENGTH_BANK: LengthPrompt[] = [
	{ id: '1-60', beats: 1, bpm: 60 },
	{ id: '2-60', beats: 2, bpm: 60 },
	{ id: '3-60', beats: 3, bpm: 60 },
	{ id: '4-60', beats: 4, bpm: 60 },
	{ id: '1-30', beats: 1, bpm: 30 },
	{ id: '2-30', beats: 2, bpm: 30 },
	{ id: '2-120', beats: 2, bpm: 120 },
	{ id: '4-120', beats: 4, bpm: 120 }
];

export function generateNoteLengthQuestions(options: NotesQuestionGeneratorOptions): V2Question[] {
	const seed = normalizeSeed(options.seed);
	const count = normalizeCount(options.count);
	const bank = shuffled(LENGTH_BANK, seed);
	const unique: V2Question[] = [];
	const used = new Set<string>();
	for (let index = 0; unique.length < count; index += 1) {
		const prompt = bank[index % bank.length];
		const seconds = Math.round(beatsToSeconds(prompt.beats, prompt.bpm));
		const base: V2Question = {
			id: stableQuestionId('note-length', prompt.id),
			topicId: options.topicId,
			layer: 'psychoacoustic',
			perception: 'read',
			production: 'name',
			format: 'identify',
			statement: {
				messageKey: 'notes_note_length_seconds_prompt',
				payload: { beats: prompt.beats, bpm: prompt.bpm }
			},
			expectedAnswer: { type: 'number', value: seconds },
			representations: ['keyboard', 'audio'],
			hint: { messageKey: 'notes_note_length_seconds_hint' },
			parameters: {
				kind: 'number',
				min: 0,
				max: 16,
				unit: 's',
				beats: prompt.beats,
				bpm: prompt.bpm,
				messageParams: { beats: prompt.beats, bpm: prompt.bpm }
			}
		};
		unique.push({ ...base, id: uniqueQuestionId(base.id, used, unique.length) });
	}
	return unique;
}

function volumeNuanceBank(topicId: string): V2Question[] {
	const base = {
		topicId,
		layer: 'psychoacoustic' as const,
		perception: 'hear' as const,
		production: 'name' as const,
		format: 'identify' as const,
		representations: ['audio', 'waveform'] as V2Question['representations']
	};
	return [
		{
			...base,
			id: 'volume-nuances-softest',
			statement: { messageKey: 'notes_volume_softest_prompt' },
			expectedAnswer: { type: 'choice', value: 'pp' },
			hint: { messageKey: 'notes_volume_softest_hint' },
			parameters: {
				kind: 'choice',
				options: choiceOptions([
					{ id: 'pp', messageKey: 'notes_volume_nuance_pp' },
					{ id: 'p', messageKey: 'notes_volume_nuance_p' },
					{ id: 'mf', messageKey: 'notes_volume_nuance_mf' },
					{ id: 'ff', messageKey: 'notes_volume_nuance_ff' }
				])
			}
		},
		{
			...base,
			id: 'volume-nuances-amplitude',
			statement: { messageKey: 'notes_volume_amplitude_prompt' },
			expectedAnswer: { type: 'choice', value: 'louder' },
			hint: { messageKey: 'notes_volume_amplitude_hint' },
			parameters: {
				kind: 'choice',
				options: choiceOptions([
					{ id: 'louder', messageKey: 'notes_volume_option_louder' },
					{ id: 'quieter', messageKey: 'notes_volume_option_quieter' },
					{ id: 'higher', messageKey: 'notes_volume_option_higher' },
					{ id: 'lower', messageKey: 'notes_volume_option_lower' }
				])
			}
		},
		{
			...base,
			id: 'volume-nuances-louder-than-mf',
			statement: { messageKey: 'notes_volume_louder_mf_prompt' },
			expectedAnswer: { type: 'choice', value: 'f' },
			hint: { messageKey: 'notes_volume_louder_mf_hint' },
			parameters: {
				kind: 'choice',
				options: choiceOptions([
					{ id: 'pp', messageKey: 'notes_volume_nuance_pp' },
					{ id: 'p', messageKey: 'notes_volume_nuance_p' },
					{ id: 'mp', messageKey: 'notes_volume_nuance_mp' },
					{ id: 'f', messageKey: 'notes_volume_nuance_f' }
				])
			}
		},
		{
			...base,
			id: 'volume-nuances-ff',
			statement: { messageKey: 'notes_volume_ff_prompt' },
			expectedAnswer: { type: 'choice', value: 'very-loud' },
			hint: { messageKey: 'notes_volume_ff_hint' },
			parameters: {
				kind: 'choice',
				options: choiceOptions([
					{ id: 'very-soft', messageKey: 'notes_volume_option_very_soft' },
					{ id: 'soft', messageKey: 'notes_volume_option_soft' },
					{ id: 'moderate', messageKey: 'notes_volume_option_moderate' },
					{ id: 'very-loud', messageKey: 'notes_volume_option_very_loud' }
				])
			}
		}
	];
}

export function generateVolumeNuanceQuestions(
	options: NotesQuestionGeneratorOptions
): V2Question[] {
	const seed = normalizeSeed(options.seed);
	const count = normalizeCount(options.count);
	const bank = shuffled(volumeNuanceBank(options.topicId), seed);
	const unique: V2Question[] = [];
	const used = new Set<string>();
	for (let index = 0; unique.length < count; index += 1) {
		const base = bank[index % bank.length];
		unique.push({ ...base, id: uniqueQuestionId(base.id, used, unique.length) });
	}
	return unique;
}

function worldBank(topicId: string): V2Question[] {
	const base = {
		topicId,
		layer: 'cultural' as const,
		tradition: 'western-common-practice',
		perception: 'read' as const,
		production: 'name' as const,
		format: 'identify' as const,
		representations: ['keyboard', 'grid', 'solfege'] as V2Question['representations']
	};
	return [
		{
			...base,
			id: 'note-names-world-do-c',
			statement: { messageKey: 'notes_world_do_c_prompt' },
			expectedAnswer: { type: 'choice', value: 'C' },
			hint: { messageKey: 'notes_world_do_c_hint' },
			parameters: {
				kind: 'choice',
				options: choiceOptions([
					{ id: 'C', messageKey: 'notes_world_letter_c' },
					{ id: 'D', messageKey: 'notes_world_letter_d' },
					{ id: 'E', messageKey: 'notes_world_letter_e' },
					{ id: 'F', messageKey: 'notes_world_letter_f' }
				])
			}
		},
		{
			...base,
			id: 'note-names-world-sol-g',
			statement: { messageKey: 'notes_world_sol_g_prompt' },
			expectedAnswer: { type: 'choice', value: 'sol' },
			hint: { messageKey: 'notes_world_sol_g_hint' },
			parameters: {
				kind: 'choice',
				options: choiceOptions([
					{ id: 'fa', messageKey: 'notes_world_syllable_fa' },
					{ id: 'sol', messageKey: 'notes_world_syllable_sol' },
					{ id: 'la', messageKey: 'notes_world_syllable_la' },
					{ id: 'si', messageKey: 'notes_world_syllable_si' }
				])
			}
		},
		{
			...base,
			id: 'note-names-world-si-b',
			statement: { messageKey: 'notes_world_si_b_prompt' },
			expectedAnswer: { type: 'choice', value: 'B' },
			hint: { messageKey: 'notes_world_si_b_hint' },
			parameters: {
				kind: 'choice',
				options: choiceOptions([
					{ id: 'A', messageKey: 'notes_world_letter_a' },
					{ id: 'B', messageKey: 'notes_world_letter_b' },
					{ id: 'G', messageKey: 'notes_world_letter_g' },
					{ id: 'E', messageKey: 'notes_world_letter_e' }
				])
			}
		},
		{
			...base,
			id: 'note-names-world-d-re',
			statement: { messageKey: 'notes_world_d_re_prompt' },
			expectedAnswer: { type: 'choice', value: 're' },
			hint: { messageKey: 'notes_world_d_re_hint' },
			parameters: {
				kind: 'choice',
				options: choiceOptions([
					{ id: 'do', messageKey: 'notes_world_syllable_do' },
					{ id: 're', messageKey: 'notes_world_syllable_re' },
					{ id: 'mi', messageKey: 'notes_world_syllable_mi' },
					{ id: 'fa', messageKey: 'notes_world_syllable_fa' }
				])
			}
		}
	];
}

export function generateNoteNamesWorldQuestions(
	options: NotesQuestionGeneratorOptions
): V2Question[] {
	const seed = normalizeSeed(options.seed);
	const count = normalizeCount(options.count);
	const bank = shuffled(worldBank(options.topicId), seed);
	const unique: V2Question[] = [];
	const used = new Set<string>();
	for (let index = 0; unique.length < count; index += 1) {
		const base = bank[index % bank.length];
		unique.push({ ...base, id: uniqueQuestionId(base.id, used, unique.length) });
	}
	return unique;
}
