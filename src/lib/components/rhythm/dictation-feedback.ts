import type { TappedRhythmDictationTapDetail } from '#lib/domain/index.ts';

const MAX_TAP_ERROR_HUE = 120;

/** Normalises a tap timing error to 0 (on target) through 1 (at the tolerance edge or worse). */
export function normalizedTapError(
	tap: TappedRhythmDictationTapDetail,
	toleranceBeats: number
): number {
	if (tap.extra || tap.errorBeats === null || toleranceBeats <= 0) return 1;
	return Math.min(1, Math.abs(tap.errorBeats) / toleranceBeats);
}

/** Continuous green-to-yellow-to-red colour for a recorded tap's timing accuracy. */
export function tapPrecisionColor(
	tap: TappedRhythmDictationTapDetail,
	toleranceBeats: number
): string {
	const hue = Math.round((1 - normalizedTapError(tap, toleranceBeats)) * MAX_TAP_ERROR_HUE);
	return `hsl(${hue} 82% 42%)`;
}
