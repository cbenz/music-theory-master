import {
	buildRhythmTimeline,
	getRhythmPatternDurationSeconds,
	type RhythmTimbreId,
	type RhythmValueSpec
} from '#lib/domain/index.ts';
import { getSharedAudioContext } from './note-player.ts';

export type EnvelopeFreeToneOptions = {
	frequencyHz: number;
	start: number;
	duration: number;
	volume?: number;
	waveform?: OscillatorType;
};

/**
 * Schedules a constant-amplitude oscillator tone with no attack or release
 * envelope. Used for rhythm playback so each rhythmic value is heard as a
 * plain, envelope-free pulse of its exact duration.
 */
export function scheduleEnvelopeFreeTone(
	context: AudioContext,
	options: EnvelopeFreeToneOptions
): void {
	const { frequencyHz, start, duration } = options;
	const volume = options.volume ?? 0.16;
	const oscillator = context.createOscillator();
	const gain = context.createGain();
	oscillator.type = options.waveform ?? 'sine';
	oscillator.frequency.value = frequencyHz;
	gain.gain.value = volume;
	oscillator.connect(gain);
	gain.connect(context.destination);
	const safeDuration = Math.max(0.01, duration);
	oscillator.start(start);
	oscillator.stop(start + safeDuration);
	oscillator.onended = () => {
		oscillator.disconnect();
		gain.disconnect();
	};
}

export function scheduleRhythmPattern(
	context: AudioContext,
	values: readonly RhythmValueSpec[],
	tempoBpm: number,
	options: {
		startTime?: number;
		frequencyHz?: number;
		volume?: number;
		timbre?: RhythmTimbreId;
	} = {}
): number {
	const timeline = buildRhythmTimeline(values, tempoBpm);
	const startTime = options.startTime ?? context.currentTime + 0.04;
	if (options.timbre) {
		for (const segment of timeline) {
			scheduleRhythmPercussion(
				context,
				options.timbre,
				startTime + segment.startSeconds,
				options.volume ?? 1
			);
		}
		return getRhythmPatternDurationSeconds(values, tempoBpm);
	}
	const frequencyHz = options.frequencyHz ?? 440;
	const volume = options.volume ?? 0.16;
	for (const segment of timeline) {
		scheduleEnvelopeFreeTone(context, {
			frequencyHz,
			start: startTime + segment.startSeconds,
			duration: segment.durationSeconds,
			volume
		});
	}
	return getRhythmPatternDurationSeconds(values, tempoBpm);
}

export function playRhythmPattern(
	values: readonly RhythmValueSpec[],
	tempoBpm: number,
	options: { timbre?: RhythmTimbreId } = {}
): { durationSeconds: number } | null {
	const context = getSharedAudioContext();
	if (!context) return null;
	try {
		const durationSeconds = scheduleRhythmPattern(context, values, tempoBpm, options);
		return { durationSeconds };
	} catch {
		return null;
	}
}

export function playMetronomeClick(accent = false): boolean {
	const context = getSharedAudioContext();
	if (!context) return false;
	try {
		scheduleEnvelopeFreeTone(context, {
			frequencyHz: accent ? 880 : 440,
			start: context.currentTime + 0.01,
			duration: 0.05,
			volume: accent ? 0.18 : 0.12,
			waveform: 'square'
		});
		return true;
	} catch {
		return false;
	}
}

let percussionNoiseBuffer: AudioBuffer | null = null;

function getPercussionNoise(context: AudioContext): AudioBuffer {
	if (percussionNoiseBuffer) return percussionNoiseBuffer;
	const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
	const data = buffer.getChannelData(0);
	for (let index = 0; index < data.length; index += 1) {
		data[index] = Math.random() * 2 - 1;
	}
	percussionNoiseBuffer = buffer;
	return buffer;
}

function schedulePercussionTone(
	context: AudioContext,
	options: {
		frequencyHz: number;
		endFrequencyHz?: number;
		start: number;
		duration: number;
		volume: number;
		waveform?: OscillatorType;
	}
): void {
	const oscillator = context.createOscillator();
	const gain = context.createGain();
	oscillator.type = options.waveform ?? 'sine';
	oscillator.frequency.setValueAtTime(options.frequencyHz, options.start);
	if (options.endFrequencyHz) {
		oscillator.frequency.exponentialRampToValueAtTime(
			Math.max(20, options.endFrequencyHz),
			options.start + options.duration
		);
	}
	gain.gain.setValueAtTime(0.0001, options.start);
	gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.volume), options.start + 0.008);
	gain.gain.exponentialRampToValueAtTime(0.0001, options.start + options.duration);
	oscillator.connect(gain);
	gain.connect(context.destination);
	oscillator.start(options.start);
	oscillator.stop(options.start + options.duration + 0.02);
	oscillator.onended = () => {
		oscillator.disconnect();
		gain.disconnect();
	};
}

function schedulePercussionNoise(
	context: AudioContext,
	options: {
		start: number;
		duration: number;
		volume: number;
		frequencyHz: number;
		filterType: BiquadFilterType;
	}
): void {
	const source = context.createBufferSource();
	source.buffer = getPercussionNoise(context);
	const filter = context.createBiquadFilter();
	filter.type = options.filterType;
	filter.frequency.value = options.frequencyHz;
	const gain = context.createGain();
	gain.gain.setValueAtTime(options.volume, options.start);
	gain.gain.exponentialRampToValueAtTime(0.0001, options.start + options.duration);
	source.connect(filter);
	filter.connect(gain);
	gain.connect(context.destination);
	source.start(options.start);
	source.stop(options.start + options.duration + 0.01);
	source.onended = () => {
		source.disconnect();
		filter.disconnect();
		gain.disconnect();
	};
}

export function scheduleRhythmPercussion(
	context: AudioContext,
	timbre: RhythmTimbreId,
	start: number = context.currentTime + 0.01,
	volume = 1
): void {
	try {
		switch (timbre) {
			case 'wood':
				schedulePercussionTone(context, {
					frequencyHz: 1150,
					endFrequencyHz: 780,
					start,
					duration: 0.055,
					volume: 0.13 * volume,
					waveform: 'triangle'
				});
				break;
			case 'bell':
				schedulePercussionTone(context, {
					frequencyHz: 1320,
					start,
					duration: 0.35,
					volume: 0.08 * volume,
					waveform: 'sine'
				});
				schedulePercussionTone(context, {
					frequencyHz: 1980,
					start,
					duration: 0.22,
					volume: 0.035 * volume,
					waveform: 'sine'
				});
				break;
			case 'kick':
				schedulePercussionTone(context, {
					frequencyHz: 150,
					endFrequencyHz: 48,
					start,
					duration: 0.22,
					volume: 0.24 * volume,
					waveform: 'sine'
				});
				break;
			case 'snare':
				schedulePercussionNoise(context, {
					start,
					duration: 0.12,
					volume: 0.11 * volume,
					filterType: 'highpass',
					frequencyHz: 1400
				});
				schedulePercussionTone(context, {
					frequencyHz: 190,
					endFrequencyHz: 140,
					start,
					duration: 0.07,
					volume: 0.06 * volume,
					waveform: 'triangle'
				});
				break;
			case 'hat':
				schedulePercussionNoise(context, {
					start,
					duration: 0.045,
					volume: 0.07 * volume,
					filterType: 'highpass',
					frequencyHz: 7000
				});
				break;
		}
	} catch {
		// Audio feedback is best effort.
	}
}

export function playRhythmPercussion(timbre: RhythmTimbreId, volume = 1): boolean {
	const context = getSharedAudioContext();
	if (!context) return false;
	try {
		scheduleRhythmPercussion(context, timbre, context.currentTime + 0.01, volume);
		return true;
	} catch {
		return false;
	}
}

export function playRhythmTick(accent = false): boolean {
	const context = getSharedAudioContext();
	if (!context) return false;
	try {
		scheduleEnvelopeFreeTone(context, {
			frequencyHz: accent ? 1320 : 880,
			start: context.currentTime + 0.005,
			duration: 0.045,
			volume: accent ? 0.09 : 0.055,
			waveform: 'triangle'
		});
		return true;
	} catch {
		return false;
	}
}
