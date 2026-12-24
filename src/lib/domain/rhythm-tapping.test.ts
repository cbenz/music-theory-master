import { describe, expect, it } from 'vitest';
import {
	RHYTHM_TAPPING_ATTEMPT_OPTIONS,
	RHYTHM_TAPPING_BEATS,
	RHYTHM_TAPPING_COUNT_IN_BEATS,
	RHYTHM_TAPPING_TARGET_BEATS,
	RHYTHM_TAPPING_TOLERANCES,
	classifyTappingError,
	contentCatalogV2,
	createDefaultUserData,
	createTappingAttempts,
	evaluateTappingHit,
	finalizeTappingAttempts,
	gaussianTappingScore,
	getTappingBestScore,
	getTappingTrend,
	isRhythmTappingToleranceId,
	recordRhythmTappingSession,
	rhythmTappingToleranceBeats,
	rhythmTappingToleranceMs,
	summarizeTappingRun,
	summarizeTappingSession,
	type RhythmTappingAttempt,
	type RhythmTappingRun
} from './index';

function attempt(
	target: number,
	tap: number | null,
	toleranceBeats = 0.25,
	tempoBpm = 60
): RhythmTappingAttempt {
	if (tap === null) {
		return {
			target,
			tap: null,
			errorBeats: null,
			errorMs: null,
			score: 0,
			status: 'pending'
		};
	}
	const hit = evaluateTappingHit({ targetBeats: target, tapBeats: tap, toleranceBeats, tempoBpm });
	return {
		target,
		tap,
		errorBeats: hit.errorBeats,
		errorMs: hit.errorMs,
		score: hit.score,
		status: hit.inWindow && hit.status !== 'out' ? hit.status : 'missed'
	};
}

describe('rhythm tapping configuration and tolerance', () => {
	it('exposes the 4-beat target, 4-beat count-in, attempts and tolerance presets', () => {
		expect(RHYTHM_TAPPING_BEATS).toBe(4);
		expect(RHYTHM_TAPPING_COUNT_IN_BEATS).toBe(4);
		expect(RHYTHM_TAPPING_TARGET_BEATS).toEqual([0, 1, 1.5, 2.5, 3]);
		expect(RHYTHM_TAPPING_ATTEMPT_OPTIONS).toEqual([1, 2, 3, 4, 5]);
		expect(RHYTHM_TAPPING_TOLERANCES.map((item) => item.id)).toEqual(['large', 'normal', 'tight']);
		expect(isRhythmTappingToleranceId('normal')).toBe(true);
		expect(isRhythmTappingToleranceId('precise')).toBe(false);
		expect(rhythmTappingToleranceBeats('large')).toBe(0.35);
		expect(rhythmTappingToleranceBeats('normal')).toBe(0.25);
		expect(rhythmTappingToleranceBeats('tight')).toBe(0.15);
	});

	it('converts a tolerance in beats to milliseconds at the current tempo', () => {
		expect(rhythmTappingToleranceMs('normal', 60)).toBe(250);
		expect(rhythmTappingToleranceMs('normal', 120)).toBe(125);
		expect(rhythmTappingToleranceMs('large', 60)).toBe(350);
		expect(rhythmTappingToleranceMs('tight', 60)).toBe(150);
		expect(() => rhythmTappingToleranceMs('normal', 0)).toThrow();
	});
});

describe('rhythm tapping Gaussian precision scoring', () => {
	it('peaks at 100 on the target and decreases symmetrically with the error', () => {
		expect(gaussianTappingScore(0, 0.25)).toBe(100);
		expect(gaussianTappingScore(0.1, 0.25)).toBe(84);
		expect(gaussianTappingScore(-0.1, 0.25)).toBe(84);
		expect(gaussianTappingScore(0.25, 0.25)).toBe(32);
		expect(gaussianTappingScore(0.5, 0.25)).toBe(1);
		expect(gaussianTappingScore(0.05, 0.25)).toBeGreaterThan(gaussianTappingScore(0.2, 0.25));
	});

	it('classifies on-time, early and late taps and rejects out-of-window taps', () => {
		expect(classifyTappingError(0, 0.25)).toBe('hit');
		expect(classifyTappingError(0.03, 0.25)).toBe('hit');
		expect(classifyTappingError(-0.05, 0.25)).toBe('early');
		expect(classifyTappingError(0.05, 0.25)).toBe('late');
		expect(classifyTappingError(-0.3, 0.25)).toBe('out');
		expect(classifyTappingError(0.3, 0.25)).toBe('out');
	});

	it('scores early and late taps within the tolerance window and rejects taps beyond it', () => {
		const early = evaluateTappingHit({
			targetBeats: 0,
			tapBeats: -0.2,
			toleranceBeats: 0.25,
			tempoBpm: 60
		});
		expect(early).toMatchObject({
			inWindow: true,
			status: 'early',
			errorBeats: -0.2,
			errorMs: -200,
			score: 49
		});

		const late = evaluateTappingHit({
			targetBeats: 1,
			tapBeats: 1.1,
			toleranceBeats: 0.25,
			tempoBpm: 60
		});
		expect(late).toMatchObject({
			inWindow: true,
			status: 'late',
			errorMs: 100,
			score: 84
		});

		const onTime = evaluateTappingHit({
			targetBeats: 1.5,
			tapBeats: 1.52,
			toleranceBeats: 0.25,
			tempoBpm: 120
		});
		expect(onTime).toMatchObject({ inWindow: true, status: 'hit', errorMs: 10 });

		const out = evaluateTappingHit({
			targetBeats: 2,
			tapBeats: 1.7,
			toleranceBeats: 0.25,
			tempoBpm: 60
		});
		expect(out).toMatchObject({
			inWindow: false,
			status: 'out',
			errorMs: -300,
			score: 0
		});
	});

	it('allows an early hit on the first beat inside the window that extends before beat 1', () => {
		const attempt = evaluateTappingHit({
			targetBeats: 0,
			tapBeats: -0.35,
			toleranceBeats: 0.35,
			tempoBpm: 60
		});
		expect(attempt.inWindow).toBe(true);
		expect(attempt.status).toBe('early');
		expect(attempt.score).toBeGreaterThan(0);
	});
});

describe('rhythm tapping run and session summaries', () => {
	it('creates pending attempts for every target and marks unfilled ones as missed', () => {
		const created = createTappingAttempts();
		expect(created).toHaveLength(RHYTHM_TAPPING_TARGET_BEATS.length);
		expect(created.every((item) => item.status === 'pending' && item.score === 0)).toBe(true);
		const finalized = finalizeTappingAttempts(created);
		expect(finalized.every((item) => item.status === 'missed')).toBe(true);
	});

	it('summarizes a run with average score, in-window count, missed count and average error', () => {
		const attempts = [
			attempt(0, 0),
			attempt(1, 1.1),
			attempt(1.5, null),
			attempt(2.5, 2.5),
			attempt(3, null)
		];
		const run = summarizeTappingRun(1, attempts, [0.9]);
		expect(run.index).toBe(1);
		expect(run.score).toBe(57);
		expect(run.inWindowCount).toBe(3);
		expect(run.missedCount).toBe(2);
		expect(run.averageErrorMs).toBeCloseTo(100 / 3, 6);
		expect(run.extraTaps).toEqual([0.9]);
	});

	it('derives best score and an early/late/on-time accuracy trend', () => {
		const earlyRun = summarizeTappingRun(1, [attempt(0, -0.1), attempt(1, 0.9)], []);
		const lateRun = summarizeTappingRun(2, [attempt(0, 0.05), attempt(1, 1.05)], []);

		expect(getTappingBestScore([earlyRun, lateRun])).toBe(Math.max(earlyRun.score, lateRun.score));
		expect(getTappingBestScore([])).toBeNull();
		expect(getTappingTrend([earlyRun, lateRun], 250).direction).toBe('early');
		expect(getTappingTrend([], 250)).toEqual({ averageErrorMs: null, direction: 'none' });

		const onTime = summarizeTappingRun(1, [attempt(0, 0.01)], []);
		expect(getTappingTrend([onTime], 250).direction).toBe('on-time');

		const summary = summarizeTappingSession([earlyRun, lateRun], 250);
		expect(summary.attempts).toBe(4);
		expect(summary.successes).toBe(4);
		expect(summary.bestScore).toBe(Math.max(earlyRun.score, lateRun.score));
		expect(summary.runs).toHaveLength(2);
	});
});

describe('rhythm tapping progress persistence', () => {
	it('records attempts, successes, best score and a recent session on the Topic', () => {
		const data = createDefaultUserData('en');
		const first = summarizeTappingRun(
			1,
			[attempt(0, 0), attempt(1, 1), attempt(1.5, 1.5), attempt(2.5, 2.5), attempt(3, 3)],
			[]
		);
		const second = summarizeTappingRun(
			2,
			[attempt(0, 0), attempt(1, 1.1), attempt(1.5, null), attempt(2.5, 2.5), attempt(3, null)],
			[]
		);
		const at = '2026-01-02T10:00:00.000Z';
		const updated = recordRhythmTappingSession(contentCatalogV2, data, 'tapping-accuracy', {
			runs: [first, second],
			at
		});
		const progress = updated.topicProgress['tapping-accuracy'];
		expect(progress.tutorial).toEqual(
			data.topicProgress['tapping-accuracy']?.tutorial ?? {
				status: 'not-started',
				steps: {},
				completedAtLeastOnce: false
			}
		);
		expect(progress.quiz.status).toBe('done');
		expect(progress.quiz.completedAtLeastOnce).toBe(true);
		expect(progress.quiz.attempts).toBe(10);
		expect(progress.quiz.successes).toBe(8);
		expect(progress.quiz.bestScore).toBe(100);
		expect(progress.quiz.lastPracticedAt).toBe(at);
		expect(progress.quiz.recentSessions).toEqual([
			{ at, score: Math.round((first.score + second.score) / 2), total: 100 }
		]);
	});

	it('keeps the best score across later sessions and rejects invalid input', () => {
		const data = createDefaultUserData('en');
		const best = summarizeTappingRun(
			1,
			[attempt(0, 0), attempt(1, 1), attempt(1.5, 1.5), attempt(2.5, 2.5), attempt(3, 3)],
			[]
		);
		const weaker = summarizeTappingRun(
			1,
			[attempt(0, 0.2), attempt(1, null), attempt(1.5, null), attempt(2.5, null), attempt(3, null)],
			[]
		);
		const withBest = recordRhythmTappingSession(contentCatalogV2, data, 'tapping-accuracy', {
			runs: [best],
			at: '2026-01-02T10:00:00.000Z'
		});
		const afterWeaker = recordRhythmTappingSession(contentCatalogV2, withBest, 'tapping-accuracy', {
			runs: [weaker],
			at: '2026-01-03T10:00:00.000Z'
		});
		const quiz = afterWeaker.topicProgress['tapping-accuracy'].quiz;
		expect(quiz.bestScore).toBe(100);
		expect(quiz.recentSessions).toHaveLength(2);
		expect(quiz.attempts).toBe(10);
		expect(quiz.successes).toBe(6);
		expect(() =>
			recordRhythmTappingSession(contentCatalogV2, data, 'missing-topic', { runs: [best] })
		).toThrow();
		expect(() =>
			recordRhythmTappingSession(contentCatalogV2, data, 'tapping-accuracy', { runs: [] })
		).toThrow();
	});
});

describe('rhythm tapping run typing', () => {
	it('retains a run shape with a numeric index', () => {
		const run: RhythmTappingRun = summarizeTappingRun(0, [], []);
		expect(run.index).toBe(0);
		expect(run.score).toBe(0);
	});
});
