export const RHYTHM_TAPPING_BEATS = 4;
export const RHYTHM_TAPPING_COUNT_IN_BEATS = 4;
export const RHYTHM_TAPPING_TARGET_BEATS = [0, 1, 1.5, 2.5, 3] as const;
export const RHYTHM_TAPPING_ATTEMPT_OPTIONS = [1, 2, 3, 4, 5] as const;
export const RHYTHM_TAPPING_DEFAULT_TEMPO = 96;
export const RHYTHM_TAPPING_MIN_TEMPO = 40;
export const RHYTHM_TAPPING_MAX_TEMPO = 180;

export const RHYTHM_TAPPING_TOLERANCES = [
	{ id: 'large', beats: 0.35, labelKey: 'rhythm_tapping_tolerance_large' },
	{ id: 'normal', beats: 0.25, labelKey: 'rhythm_tapping_tolerance_normal' },
	{ id: 'tight', beats: 0.15, labelKey: 'rhythm_tapping_tolerance_tight' }
] as const;

export type RhythmTappingToleranceId = (typeof RHYTHM_TAPPING_TOLERANCES)[number]['id'];

export type RhythmTappingHitStatus = 'hit' | 'early' | 'late' | 'out';

export type RhythmTappingAttemptStatus = 'pending' | 'hit' | 'early' | 'late' | 'missed';

export type RhythmTappingAttempt = {
	target: number;
	tap: number | null;
	errorBeats: number | null;
	errorMs: number | null;
	score: number;
	status: RhythmTappingAttemptStatus;
};

export type RhythmTappingHitEvaluation = {
	target: number;
	inWindow: boolean;
	status: RhythmTappingHitStatus;
	errorBeats: number;
	errorMs: number;
	score: number;
};

export type RhythmTappingRun = {
	index: number;
	attempts: RhythmTappingAttempt[];
	extraTaps: number[];
	score: number;
	inWindowCount: number;
	missedCount: number;
	averageErrorMs: number | null;
};

export type RhythmTappingTrend = {
	averageErrorMs: number | null;
	direction: 'on-time' | 'early' | 'late' | 'none';
};

export type RhythmTappingSummary = {
	runs: RhythmTappingRun[];
	attempts: number;
	successes: number;
	bestScore: number | null;
	averageScore: number;
	trend: RhythmTappingTrend;
};

const HIT_THRESHOLD_RATIO = 0.15;

export function isRhythmTappingToleranceId(value: unknown): value is RhythmTappingToleranceId {
	return (
		typeof value === 'string' &&
		RHYTHM_TAPPING_TOLERANCES.some((tolerance) => tolerance.id === value)
	);
}

export function rhythmTappingToleranceBeats(id: RhythmTappingToleranceId): number {
	const tolerance = RHYTHM_TAPPING_TOLERANCES.find((item) => item.id === id);
	if (!tolerance) {
		throw new RangeError(`Unknown tapping tolerance: ${String(id)}`);
	}
	return tolerance.beats;
}

export function rhythmTappingToleranceMs(id: RhythmTappingToleranceId, tempoBpm: number): number {
	if (!Number.isFinite(tempoBpm) || tempoBpm <= 0) {
		throw new RangeError(`Invalid tempo: ${String(tempoBpm)}`);
	}
	return (rhythmTappingToleranceBeats(id) * 60000) / tempoBpm;
}

/**
 * Gaussian precision score (0-100) around a target beat. The tolerance width
 * sets sigma so the edge of the required window still earns about a third of
 * the points, and errors symmetrically lose points early or late.
 */
export function gaussianTappingScore(errorBeats: number, toleranceBeats: number): number {
	if (!Number.isFinite(toleranceBeats) || toleranceBeats <= 0) {
		throw new RangeError(`Invalid tolerance: ${String(toleranceBeats)}`);
	}
	if (!Number.isFinite(errorBeats)) return 0;
	const sigma = Math.max(0.03, toleranceBeats / 1.5);
	return Math.round(100 * Math.exp(-0.5 * (errorBeats / sigma) ** 2));
}

export function classifyTappingError(
	errorBeats: number,
	toleranceBeats: number
): RhythmTappingHitStatus {
	if (!Number.isFinite(errorBeats) || Math.abs(errorBeats) > toleranceBeats) return 'out';
	const hitThreshold = toleranceBeats * HIT_THRESHOLD_RATIO;
	if (errorBeats < -hitThreshold) return 'early';
	if (errorBeats > hitThreshold) return 'late';
	return 'hit';
}

export function evaluateTappingHit(input: {
	targetBeats: number;
	tapBeats: number;
	toleranceBeats: number;
	tempoBpm: number;
}): RhythmTappingHitEvaluation {
	const { targetBeats, tapBeats, toleranceBeats, tempoBpm } = input;
	if (!Number.isFinite(tempoBpm) || tempoBpm <= 0) {
		throw new RangeError(`Invalid tempo: ${String(tempoBpm)}`);
	}
	if (!Number.isFinite(toleranceBeats) || toleranceBeats <= 0) {
		throw new RangeError(`Invalid tolerance: ${String(toleranceBeats)}`);
	}
	const errorBeats = Math.round((tapBeats - targetBeats) * 1e9) / 1e9;
	const errorMs = Math.round(((errorBeats * 60000) / tempoBpm) * 1000) / 1000;
	const status = classifyTappingError(errorBeats, toleranceBeats);
	if (status === 'out') {
		return {
			target: targetBeats,
			inWindow: false,
			status,
			errorBeats,
			errorMs,
			score: 0
		};
	}
	return {
		target: targetBeats,
		inWindow: true,
		status,
		errorBeats,
		errorMs,
		score: gaussianTappingScore(errorBeats, toleranceBeats)
	};
}

export function createTappingAttempts(
	targets: readonly number[] = RHYTHM_TAPPING_TARGET_BEATS
): RhythmTappingAttempt[] {
	return targets.map((target) => ({
		target,
		tap: null,
		errorBeats: null,
		errorMs: null,
		score: 0,
		status: 'pending'
	}));
}

export function finalizeTappingAttempts(
	attempts: readonly RhythmTappingAttempt[]
): RhythmTappingAttempt[] {
	return attempts.map((attempt) =>
		attempt.status === 'pending'
			? { ...attempt, status: 'missed' as const, score: 0 }
			: { ...attempt }
	);
}

export function summarizeTappingRun(
	index: number,
	attempts: readonly RhythmTappingAttempt[],
	extraTaps: readonly number[] = []
): RhythmTappingRun {
	const finalized = finalizeTappingAttempts(attempts);
	const score =
		finalized.length === 0
			? 0
			: Math.round(finalized.reduce((sum, item) => sum + item.score, 0) / finalized.length);
	const errors = finalized
		.filter((item) => item.errorMs !== null)
		.map((item) => item.errorMs as number);
	const averageErrorMs =
		errors.length === 0 ? null : errors.reduce((sum, error) => sum + error, 0) / errors.length;
	const inWindowCount = finalized.filter(
		(item) => item.status === 'hit' || item.status === 'early' || item.status === 'late'
	).length;
	const missedCount = finalized.filter((item) => item.status === 'missed').length;
	return {
		index,
		attempts: finalized,
		extraTaps: [...extraTaps],
		score,
		inWindowCount,
		missedCount,
		averageErrorMs
	};
}

export function getTappingBestScore(runs: readonly RhythmTappingRun[]): number | null {
	if (runs.length === 0) return null;
	return runs.reduce((best, run) => Math.max(best, run.score), runs[0].score);
}

export function getTappingTrend(
	runs: readonly RhythmTappingRun[],
	toleranceMs = 0
): RhythmTappingTrend {
	const errors: number[] = [];
	for (const run of runs) {
		for (const attempt of run.attempts) {
			if (attempt.errorMs !== null) errors.push(attempt.errorMs);
		}
	}
	if (errors.length === 0) return { averageErrorMs: null, direction: 'none' };
	const averageErrorMs = errors.reduce((sum, error) => sum + error, 0) / errors.length;
	const threshold = Math.max(8, toleranceMs * 0.08);
	const direction =
		Math.abs(averageErrorMs) < threshold ? 'on-time' : averageErrorMs < 0 ? 'early' : 'late';
	return { averageErrorMs, direction };
}

export function summarizeTappingSession(
	runs: readonly RhythmTappingRun[],
	toleranceMs = 0
): RhythmTappingSummary {
	const attempts = runs.reduce((sum, run) => sum + run.attempts.length, 0);
	const successes = runs.reduce((sum, run) => sum + run.inWindowCount, 0);
	const averageScore =
		runs.length === 0 ? 0 : Math.round(runs.reduce((sum, run) => sum + run.score, 0) / runs.length);
	return {
		runs: [...runs],
		attempts,
		successes,
		bestScore: getTappingBestScore(runs),
		averageScore,
		trend: getTappingTrend(runs, toleranceMs)
	};
}
