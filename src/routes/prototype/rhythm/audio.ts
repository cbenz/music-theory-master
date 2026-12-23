// Best-effort WebAudio percussion for the rhythm prototype.
// A missing or blocked AudioContext never prevents tapping or playback.

import type { TimbreId } from './rhythm.ts';

let audioContext: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function ensureAudioContext(): AudioContext | null {
	if (typeof window === 'undefined') return null;
	try {
		if (!audioContext) {
			const Constructor =
				window.AudioContext ??
				(window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
			if (!Constructor) return null;
			audioContext = new Constructor();
		}
		if (audioContext.state === 'suspended') void audioContext.resume();
		return audioContext;
	} catch {
		return null;
	}
}

function ensureNoiseBuffer(context: AudioContext): AudioBuffer {
	if (noiseBuffer) return noiseBuffer;
	const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
	const data = buffer.getChannelData(0);
	for (let index = 0; index < data.length; index += 1) {
		data[index] = Math.random() * 2 - 1;
	}
	noiseBuffer = buffer;
	return buffer;
}

function playTone(
	context: AudioContext,
	options: {
		frequency: number;
		duration: number;
		volume: number;
		waveform?: OscillatorType;
		endFrequency?: number;
		delay?: number;
	}
): void {
	try {
		const start = context.currentTime + (options.delay ?? 0);
		const oscillator = context.createOscillator();
		const gain = context.createGain();
		oscillator.type = options.waveform ?? 'sine';
		oscillator.frequency.setValueAtTime(options.frequency, start);
		if (options.endFrequency) {
			oscillator.frequency.exponentialRampToValueAtTime(
				Math.max(20, options.endFrequency),
				start + options.duration
			);
		}
		gain.gain.setValueAtTime(0.0001, start);
		gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.volume), start + 0.008);
		gain.gain.exponentialRampToValueAtTime(0.0001, start + options.duration);
		oscillator.connect(gain);
		gain.connect(context.destination);
		oscillator.start(start);
		oscillator.stop(start + options.duration + 0.02);
		oscillator.onended = () => {
			oscillator.disconnect();
			gain.disconnect();
		};
	} catch {
		// Audio feedback is best effort.
	}
}

function playNoise(
	context: AudioContext,
	options: {
		duration: number;
		volume: number;
		filterType: BiquadFilterType;
		frequency: number;
	}
): void {
	try {
		const start = context.currentTime;
		const source = context.createBufferSource();
		source.buffer = ensureNoiseBuffer(context);
		const filter = context.createBiquadFilter();
		filter.type = options.filterType;
		filter.frequency.value = options.frequency;
		const gain = context.createGain();
		gain.gain.setValueAtTime(options.volume, start);
		gain.gain.exponentialRampToValueAtTime(0.0001, start + options.duration);
		source.connect(filter);
		filter.connect(gain);
		gain.connect(context.destination);
		source.start(start);
		source.stop(start + options.duration + 0.01);
		source.onended = () => {
			source.disconnect();
			filter.disconnect();
			gain.disconnect();
		};
	} catch {
		// Audio feedback is best effort.
	}
}

export function playPercussion(timbre: TimbreId, volume = 1): void {
	const context = ensureAudioContext();
	if (!context) return;

	switch (timbre) {
		case 'wood':
			playTone(context, {
				frequency: 1150,
				endFrequency: 780,
				duration: 0.055,
				volume: 0.13 * volume,
				waveform: 'triangle'
			});
			break;
		case 'bell':
			playTone(context, {
				frequency: 1320,
				duration: 0.35,
				volume: 0.08 * volume,
				waveform: 'sine'
			});
			playTone(context, {
				frequency: 1980,
				duration: 0.22,
				volume: 0.035 * volume,
				waveform: 'sine'
			});
			break;
		case 'kick':
			playTone(context, {
				frequency: 150,
				endFrequency: 48,
				duration: 0.22,
				volume: 0.24 * volume,
				waveform: 'sine'
			});
			break;
		case 'snare':
			playNoise(context, {
				duration: 0.12,
				volume: 0.11 * volume,
				filterType: 'highpass',
				frequency: 1400
			});
			playTone(context, {
				frequency: 190,
				endFrequency: 140,
				duration: 0.07,
				volume: 0.06 * volume,
				waveform: 'triangle'
			});
			break;
		case 'hat':
			playNoise(context, {
				duration: 0.045,
				volume: 0.07 * volume,
				filterType: 'highpass',
				frequency: 7000
			});
			break;
	}
}

export function playTick(accent = false): void {
	const context = ensureAudioContext();
	if (!context) return;
	playTone(context, {
		frequency: accent ? 1320 : 880,
		duration: 0.045,
		volume: accent ? 0.09 : 0.055,
		waveform: 'triangle'
	});
}
