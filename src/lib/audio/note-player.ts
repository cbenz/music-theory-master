import { tryStartSampledPiano } from './sampled-piano.ts';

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

type ScheduledVoice = {
	stop: () => void;
};

function scheduleOscillatorVoice(
	context: AudioContext,
	options: {
		frequencyHz: number;
		start: number;
		duration: number;
		volume?: number;
		waveform?: OscillatorWaveform;
	}
): ScheduledVoice | null {
	const { frequencyHz, start, duration } = options;
	const volume = options.volume ?? 0.16;
	try {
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
		let stopped = false;
		return {
			stop() {
				if (stopped) return;
				stopped = true;
				const now = context.currentTime;
				try {
					gain.gain.cancelScheduledValues(now);
					gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
					gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
					oscillator.stop(now + 0.03);
				} catch {
					// the voice may already have stopped
				}
			}
		};
	} catch {
		return null;
	}
}

function schedulePitchVoice(
	context: AudioContext,
	pitch: { frequencyHz: number; midi?: number },
	options: { duration?: number; startDelay?: number; volume?: number } = {}
): ScheduledVoice | null {
	const midi = pitch.midi ?? frequencyToMidi(pitch.frequencyHz);
	const duration = options.duration ?? 0.55;
	const start = context.currentTime + (options.startDelay ?? 0.04);
	const sampled = tryStartSampledPiano(context, midi, { duration, time: start });
	if (sampled) return { stop: () => sampled.stop?.() };
	return scheduleOscillatorVoice(context, {
		frequencyHz: pitch.frequencyHz,
		start,
		duration,
		volume: options.volume
	});
}

function playPitch(
	pitch: { frequencyHz: number; midi?: number },
	options: { duration?: number; startDelay?: number; volume?: number } = {}
): boolean {
	const context = getSharedAudioContext();
	if (!context) return false;
	return schedulePitchVoice(context, pitch, options) !== null;
}

export type HeldNote = {
	release(): void;
};

const HELD_RELEASE_SECONDS = 0.08;

/**
 * Starts a note held until release: the sampled piano when available, cut on
 * release, or an oscillator that sustains and fades out on release.
 */
export function startHeldNote(
	pitch: { frequencyHz: number; midi?: number },
	options: { volume?: number; waveform?: OscillatorWaveform; startDelay?: number } = {}
): HeldNote | null {
	const context = getSharedAudioContext();
	if (!context) return null;
	const midi = pitch.midi ?? frequencyToMidi(pitch.frequencyHz);
	const start = context.currentTime + (options.startDelay ?? 0.02);
	const sampled = tryStartSampledPiano(context, midi, { time: start });
	if (sampled) return { release: () => sampled.stop?.() };
	try {
		const oscillator = context.createOscillator();
		const gain = context.createGain();
		oscillator.type = options.waveform ?? 'sine';
		oscillator.frequency.value = pitch.frequencyHz;
		const volume = options.volume ?? 0.16;
		gain.gain.setValueAtTime(0.0001, start);
		gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
		oscillator.connect(gain);
		gain.connect(context.destination);
		oscillator.start(start);
		let released = false;
		return {
			release() {
				if (released) return;
				released = true;
				const releaseTime = Math.max(context.currentTime, start);
				try {
					gain.gain.cancelScheduledValues(releaseTime);
					gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), releaseTime);
					gain.gain.exponentialRampToValueAtTime(0.0001, releaseTime + HELD_RELEASE_SECONDS);
					oscillator.stop(releaseTime + HELD_RELEASE_SECONDS + 0.02);
					oscillator.onended = () => {
						oscillator.disconnect();
						gain.disconnect();
					};
				} catch {
					// the voice may already have stopped
				}
			}
		};
	} catch {
		return null;
	}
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

export type PitchSequenceHandle = {
	played: boolean;
	stop: () => void;
};

export function startPitchSequence(
	pitches: Array<{ frequencyHz: number; midi?: number }>
): PitchSequenceHandle {
	const context = getSharedAudioContext();
	if (!context) return { played: false, stop: () => {} };
	const voices: ScheduledVoice[] = [];
	pitches.forEach((pitch, index) => {
		const voice = schedulePitchVoice(context, pitch, {
			duration: 0.55,
			startDelay: 0.05 + index * 0.7
		});
		if (voice) voices.push(voice);
	});
	let stopped = false;
	return {
		played: voices.length > 0,
		stop() {
			if (stopped) return;
			stopped = true;
			for (const voice of voices) voice.stop();
		}
	};
}

export function playPitchSequence(pitches: Array<{ frequencyHz: number; midi?: number }>): boolean {
	return startPitchSequence(pitches).played;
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

export type ContinuousTone = {
	stop: () => void;
	setFrequency: (frequencyHz: number) => void;
	setVolume: (volume: number) => void;
};

/**
 * Starts a sustained oscillator tone on the shared context. Callers own the
 * returned handle and stop it; they never close the shared AudioContext.
 */
export function startContinuousTone(
	context: AudioContext,
	options: {
		frequencyHz: number;
		volume?: number;
		waveform?: OscillatorWaveform;
	}
): ContinuousTone {
	if (context.state === 'suspended') void context.resume();
	const oscillator = context.createOscillator();
	const gain = context.createGain();
	oscillator.type = options.waveform ?? 'sine';
	oscillator.frequency.value = options.frequencyHz;
	gain.gain.value = Math.max(0.0001, options.volume ?? 0.12);
	oscillator.connect(gain);
	gain.connect(context.destination);
	oscillator.start();
	return {
		stop() {
			try {
				oscillator.stop();
				oscillator.disconnect();
			} catch {
				// already stopped
			}
			try {
				gain.disconnect();
			} catch {
				// already disconnected
			}
		},
		setFrequency(frequencyHz: number) {
			oscillator.frequency.setTargetAtTime(frequencyHz, context.currentTime, 0.02);
		},
		setVolume(volume: number) {
			gain.gain.setTargetAtTime(Math.max(0.0001, volume), context.currentTime, 0.02);
		}
	};
}

export function playSeparateClicks(
	plan: ReadonlyArray<{ atMs: number; frequencyHz: number; durationMs: number }>
): boolean {
	const context = getSharedAudioContext();
	if (!context) return false;
	try {
		const start = context.currentTime + 0.03;
		for (const click of plan) {
			const clickOscillator = context.createOscillator();
			const clickGain = context.createGain();
			clickOscillator.type = 'square';
			clickOscillator.frequency.value = click.frequencyHz;
			const at = start + click.atMs / 1000;
			clickGain.gain.setValueAtTime(0.0001, at);
			clickGain.gain.linearRampToValueAtTime(0.12, at + 0.002);
			clickGain.gain.linearRampToValueAtTime(0.0001, at + click.durationMs / 1000);
			clickOscillator.connect(clickGain);
			clickGain.connect(context.destination);
			clickOscillator.start(at);
			clickOscillator.stop(at + click.durationMs / 1000 + 0.02);
			clickOscillator.onended = () => {
				clickOscillator.disconnect();
				clickGain.disconnect();
			};
		}
		return true;
	} catch {
		return false;
	}
}

export { frequencyToMidi, midiToFrequency };
