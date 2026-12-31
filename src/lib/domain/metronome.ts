import type { MetronomeSoundId, UserSettings } from './types';

export const METRONOME_SOUND_IDS = ['click', 'wood'] as const satisfies readonly MetronomeSoundId[];
export const DEFAULT_METRONOME_SOUND = 'click' as const;
export const DEFAULT_METRONOME_VOLUME_PERCENT = 80;

export function isMetronomeSoundId(value: unknown): value is MetronomeSoundId {
	return value === 'click' || value === 'wood';
}

export function resolveMetronomeSound(
	settings?: Pick<UserSettings, 'metronomeSound'> | null
): MetronomeSoundId {
	return isMetronomeSoundId(settings?.metronomeSound)
		? settings.metronomeSound
		: DEFAULT_METRONOME_SOUND;
}

export function resolveMetronomeVolumePercent(
	settings?: Pick<UserSettings, 'metronomeVolume'> | null
): number {
	const value = settings?.metronomeVolume;
	if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_METRONOME_VOLUME_PERCENT;
	return Math.min(100, Math.max(0, Math.round(value)));
}

export function resolveMetronomeVolume(
	settings?: Pick<UserSettings, 'metronomeVolume'> | null
): number {
	return resolveMetronomeVolumePercent(settings) / 100;
}

export function metronomeBeatIsAccented(beat: number, beatsPerBar = 4): boolean {
	const bar = Math.max(1, Math.trunc(beatsPerBar));
	return ((Math.trunc(beat) % bar) + bar) % bar === 0;
}
