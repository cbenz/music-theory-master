import {
	buildRhythmTimeline,
	getRhythmPatternDurationSeconds,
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
	options: { startTime?: number; frequencyHz?: number; volume?: number } = {}
): number {
	const timeline = buildRhythmTimeline(values, tempoBpm);
	const startTime = options.startTime ?? context.currentTime + 0.04;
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
	tempoBpm: number
): { durationSeconds: number } | null {
	const context = getSharedAudioContext();
	if (!context) return null;
	try {
		const durationSeconds = scheduleRhythmPattern(context, values, tempoBpm);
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
