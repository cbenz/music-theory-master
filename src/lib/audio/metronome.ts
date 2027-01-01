import {
	DEFAULT_METRONOME_SOUND,
	DEFAULT_METRONOME_VOLUME_PERCENT,
	type MetronomeSoundId
} from '#lib/domain/index.ts';
import { getSharedAudioContext } from './audio-context.ts';

export type MetronomeClickOptions = {
	sound?: MetronomeSoundId;
	/** Volume multiplier from 0 to 1. Defaults to the configured preference. */
	volume?: number;
};

type MetronomeTickDefinition = {
	frequencyHz: number;
	volume: number;
	duration: number;
	waveform: OscillatorType;
};

type MetronomeSoundDefinition = {
	accent: MetronomeTickDefinition;
	neutral: MetronomeTickDefinition;
};

/**
 * Single source of truth for metronome ticks: a higher accented tick for the
 * first beat of a measure and a lower neutral tick for the other beats.
 */
export const METRONOME_SOUNDS: Record<MetronomeSoundId, MetronomeSoundDefinition> = {
	click: {
		accent: { frequencyHz: 880, volume: 0.18, duration: 0.05, waveform: 'square' },
		neutral: { frequencyHz: 440, volume: 0.12, duration: 0.045, waveform: 'square' }
	},
	wood: {
		accent: { frequencyHz: 1250, volume: 0.17, duration: 0.055, waveform: 'triangle' },
		neutral: { frequencyHz: 760, volume: 0.12, duration: 0.045, waveform: 'triangle' }
	}
};

let configuredSound: MetronomeSoundId = DEFAULT_METRONOME_SOUND;
let configuredVolume = DEFAULT_METRONOME_VOLUME_PERCENT / 100;

export function configureMetronomePreferences(preferences: {
	sound?: MetronomeSoundId;
	volume?: number;
}): void {
	if (preferences.sound === 'click' || preferences.sound === 'wood') {
		configuredSound = preferences.sound;
	}
	if (typeof preferences.volume === 'number' && Number.isFinite(preferences.volume)) {
		configuredVolume = Math.min(1, Math.max(0, preferences.volume));
	}
}

export function getMetronomePreferences(): { sound: MetronomeSoundId; volume: number } {
	return { sound: configuredSound, volume: configuredVolume };
}

export type ScheduledMetronomeTick = {
	stop: () => void;
};

export function scheduleMetronomeTick(
	context: AudioContext,
	options: MetronomeClickOptions & { accent: boolean; startTime?: number }
): ScheduledMetronomeTick | null {
	const sound =
		options.sound === 'click' || options.sound === 'wood' ? options.sound : configuredSound;
	const volume =
		typeof options.volume === 'number' && Number.isFinite(options.volume)
			? Math.min(1, Math.max(0, options.volume))
			: configuredVolume;
	if (volume <= 0) return null;
	const definition = METRONOME_SOUNDS[sound][options.accent ? 'accent' : 'neutral'];
	const at = options.startTime ?? context.currentTime + 0.01;
	const oscillator = context.createOscillator();
	const gain = context.createGain();
	oscillator.type = definition.waveform;
	oscillator.frequency.value = definition.frequencyHz;
	const peak = Math.max(0.0002, definition.volume * volume);
	gain.gain.setValueAtTime(0.0001, at);
	gain.gain.linearRampToValueAtTime(peak, at + 0.002);
	gain.gain.exponentialRampToValueAtTime(0.0001, at + definition.duration);
	oscillator.connect(gain);
	gain.connect(context.destination);
	oscillator.start(at);
	oscillator.stop(at + definition.duration + 0.02);
	oscillator.onended = () => {
		oscillator.disconnect();
		gain.disconnect();
	};
	let stopped = false;
	return {
		stop() {
			if (stopped) return;
			stopped = true;
			try {
				const now = context.currentTime;
				gain.gain.cancelScheduledValues(now);
				gain.gain.setValueAtTime(0.0001, now);
				oscillator.stop(now);
			} catch {
				// the tick may already have stopped
			}
		}
	};
}

export function playMetronomeTick(
	options: MetronomeClickOptions & { accent?: boolean } = {}
): boolean {
	const context = getSharedAudioContext();
	if (!context) return false;
	try {
		return scheduleMetronomeTick(context, { ...options, accent: options.accent === true }) !== null;
	} catch {
		return false;
	}
}
