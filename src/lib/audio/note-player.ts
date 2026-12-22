import { parseQuestionPayload } from '#lib/domain/index.ts';
import type { Question } from '#lib/domain/index.ts';
import { tryPlaySampledPiano } from './sampled-piano.ts';

let sharedContext: AudioContext | null = null;

export function getSharedAudioContext(): AudioContext | null {
	if (typeof window === 'undefined') return null;
	if (!sharedContext) {
		const AudioContextConstructor =
			window.AudioContext ??
			(window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
		if (!AudioContextConstructor) return null;
		sharedContext = new AudioContextConstructor();
	}
	if (sharedContext.state === 'suspended') void sharedContext.resume();
	return sharedContext;
}

export type OscillatorWaveform = OscillatorType;

export function scheduleOscillatorTone(
	context: AudioContext,
	options: {
		frequencyHz: number;
		start: number;
		duration: number;
		volume?: number;
		waveform?: OscillatorWaveform;
	}
): void {
	const { frequencyHz, start, duration } = options;
	const volume = options.volume ?? 0.16;
	const oscillator = context.createOscillator();
	const gain = context.createGain();
	oscillator.type = options.waveform ?? 'sine';
	oscillator.frequency.value = frequencyHz;
	gain.gain.setValueAtTime(0.0001, start);
	gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
	gain.gain.setValueAtTime(volume, start + Math.max(0.03, duration - 0.05));
	gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
	oscillator.connect(gain);
	gain.connect(context.destination);
	oscillator.start(start);
	oscillator.stop(start + duration + 0.02);
	oscillator.onended = () => {
		oscillator.disconnect();
		gain.disconnect();
	};
}

export function playFrequencyHz(
	frequencyHz: number,
	options: {
		duration?: number;
		startDelay?: number;
		volume?: number;
		waveform?: OscillatorWaveform;
	} = {}
): boolean {
	const context = getSharedAudioContext();
	if (!context) return false;
	try {
		scheduleOscillatorTone(context, {
			frequencyHz,
			start: context.currentTime + (options.startDelay ?? 0.04),
			duration: options.duration ?? 0.55,
			volume: options.volume,
			waveform: options.waveform
		});
		return true;
	} catch {
		return false;
	}
}

function frequencyToMidi(frequencyHz: number): number {
	return Math.round(69 + 12 * Math.log2(frequencyHz / 440));
}

function midiToFrequency(midi: number): number {
	return 440 * 2 ** ((midi - 69) / 12);
}

function playPitch(
	pitch: { frequencyHz: number; midi?: number },
	options: { duration?: number; startDelay?: number; volume?: number } = {}
): boolean {
	const context = getSharedAudioContext();
	if (!context) return false;
	const midi = pitch.midi ?? frequencyToMidi(pitch.frequencyHz);
	const duration = options.duration ?? 0.55;
	const startDelay = options.startDelay ?? 0.04;
	if (
		tryPlaySampledPiano(context, midi, {
			duration,
			time: context.currentTime + startDelay
		})
	) {
		return true;
	}
	return playFrequencyHz(pitch.frequencyHz, { duration, startDelay, volume: options.volume });
}

export function playNoteInfo(note: { frequencyHz: number; midi?: number }): boolean {
	return playPitch(note);
}

export function playFrequencySequence(frequencies: number[]): boolean {
	let played = false;
	frequencies.forEach((frequency, index) => {
		played =
			playFrequencyHz(frequency, {
				duration: 0.55,
				startDelay: 0.05 + index * 0.7
			}) || played;
	});
	return played;
}

export function playPitchSequence(pitches: Array<{ frequencyHz: number; midi?: number }>): boolean {
	let played = false;
	pitches.forEach((pitch, index) => {
		played =
			playPitch(pitch, {
				duration: 0.55,
				startDelay: 0.05 + index * 0.7
			}) || played;
	});
	return played;
}

export function playChordNotes(notes: Array<{ frequencyHz: number; midi?: number }>): boolean {
	if (notes.length === 0) return false;
	const volume = Math.min(0.16, 0.4 / notes.length);
	let played = false;
	for (const note of notes) {
		played =
			playPitch(note, {
				duration: 0.9,
				startDelay: 0.04,
				volume
			}) || played;
	}
	return played;
}

export type QuestionAudioEvent = {
	frequencyHz: number;
	midi?: number;
	start: number;
	duration: number;
	volume: number;
};

function eventFor(
	pitch: { frequencyHz: number; midi?: number },
	start: number,
	duration: number,
	volume = 0.16
): QuestionAudioEvent {
	return {
		frequencyHz: pitch.frequencyHz,
		...(pitch.midi !== undefined ? { midi: pitch.midi } : {}),
		start,
		duration,
		volume
	};
}

/**
 * Pure playback plan for every frozen Question type. Tests assert that note,
 * chord, interval and compare questions all schedule audible events.
 */
export function planQuestionAudio(question: Question | undefined): QuestionAudioEvent[] {
	const payload = parseQuestionPayload(question);
	if (!payload) return [];
	const sequence = (pitches: Array<{ frequencyHz: number; midi?: number }>): QuestionAudioEvent[] =>
		pitches.map((pitch, index) => eventFor(pitch, index * 0.7, 0.55));
	const chord = (pitches: Array<{ frequencyHz: number; midi?: number }>): QuestionAudioEvent[] => {
		const volume = Math.min(0.16, 0.4 / Math.max(1, pitches.length));
		return pitches.map((pitch) => eventFor(pitch, 0, 0.9, volume));
	};

	switch (payload.kind) {
		case 'compare-pitch':
			return sequence([
				{ frequencyHz: payload.firstFrequencyHz, midi: frequencyToMidi(payload.firstFrequencyHz) },
				{ frequencyHz: payload.secondFrequencyHz, midi: frequencyToMidi(payload.secondFrequencyHz) }
			]);
		case 'identify-note':
			return sequence([payload.note]);
		case 'construct-note':
			return sequence([payload.target]);
		case 'identify-interval':
			return sequence(payload.notes);
		case 'construct-interval':
			return sequence([payload.root, payload.target]);
		case 'compare-interval':
			return sequence([
				payload.first.root,
				payload.first.second,
				payload.second.root,
				payload.second.second
			]);
		case 'identify-chord':
			return chord(payload.chord.inversionNotes);
		case 'construct-chord':
			return chord(payload.target.inversionNotes);
		case 'fix-chord':
			return chord(payload.presentedNotes);
		case 'concept-choice':
			return [];
	}
}

export function playQuestionAudio(question: Question | undefined): boolean {
	const events = planQuestionAudio(question);
	if (events.length === 0) return false;
	const context = getSharedAudioContext();
	if (!context) return false;
	let played = false;
	for (const event of events) {
		const midi = event.midi ?? frequencyToMidi(event.frequencyHz);
		if (
			tryPlaySampledPiano(context, midi, {
				duration: event.duration,
				time: context.currentTime + 0.05 + event.start
			})
		) {
			played = true;
			continue;
		}
		played =
			playFrequencyHz(event.frequencyHz, {
				duration: event.duration,
				startDelay: 0.05 + event.start,
				volume: event.volume
			}) || played;
	}
	return played;
}

export function playComparePitch(payload: {
	firstFrequencyHz: number;
	secondFrequencyHz: number;
}): boolean {
	const context = getSharedAudioContext();
	if (!context) return false;
	try {
		const start = context.currentTime + 0.05;
		scheduleOscillatorTone(context, {
			frequencyHz: payload.firstFrequencyHz,
			start,
			duration: 0.55
		});
		scheduleOscillatorTone(context, {
			frequencyHz: payload.secondFrequencyHz,
			start: start + 0.7,
			duration: 0.55
		});
		return true;
	} catch {
		return false;
	}
}

export { frequencyToMidi, midiToFrequency };
