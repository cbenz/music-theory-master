import { getAudioPort, getClockPort, type AudioPort, type ClockPort } from '#lib/audio/ports.ts';
import {
	RHYTHM_TAPPING_ATTEMPT_OPTIONS,
	RHYTHM_TAPPING_BEATS,
	RHYTHM_TAPPING_COUNT_IN_BEATS,
	createTappingAttempts,
	evaluateTappingHit,
	rhythmTappingToleranceBeats,
	rhythmTappingToleranceMs,
	summarizeTappingRun,
	type RhythmTappingAttempt,
	type RhythmTappingHitStatus,
	type RhythmTappingRun,
	type RhythmTappingToleranceId
} from '#lib/domain/index.ts';

export type TappingLastTap =
	| { kind: 'none' }
	| { kind: 'countdown' }
	| { kind: 'too-early' }
	| { kind: 'out' }
	| { kind: 'run-end' }
	| {
			kind: 'scored';
			target: number;
			status: Extract<RhythmTappingHitStatus, 'hit' | 'early' | 'late'>;
			errorMs: number;
			score: number;
	  };

function normalizeAttempts(limit: number): number {
	const allowed = RHYTHM_TAPPING_ATTEMPT_OPTIONS as readonly number[];
	if (allowed.includes(limit)) return limit;
	return allowed.reduce(
		(best, option) => (Math.abs(option - limit) < Math.abs(best - limit) ? option : best),
		allowed[0] ?? 3
	);
}

export class TappingEngine {
	private readonly audio: AudioPort;
	private readonly clock: ClockPort;

	tempo = $state(96);
	toleranceId = $state<RhythmTappingToleranceId>('normal');
	metronome = $state(true);
	attemptsLimit = $state(3);
	playing = $state(false);
	finished = $state(false);
	phase = $state(0);
	attempts = $state<RhythmTappingAttempt[]>(createTappingAttempts());
	extraTaps = $state<number[]>([]);
	runs = $state<RhythmTappingRun[]>([]);
	lastTap = $state<TappingLastTap>({ kind: 'none' });

	toleranceBeats = $derived(rhythmTappingToleranceBeats(this.toleranceId));
	toleranceMs = $derived(rhythmTappingToleranceMs(this.toleranceId, this.tempo));
	sessionComplete = $derived(this.finished && this.runs.length >= this.attemptsLimit);

	private raf: number | undefined;

	constructor(ports: { audio?: AudioPort; clock?: ClockPort } = {}) {
		this.audio = ports.audio ?? getAudioPort();
		this.clock = ports.clock ?? getClockPort();
	}
	private lastFrame = 0;
	private nextAttempts: RhythmTappingAttempt[] | null = null;
	private nextExtraTaps: number[] = [];

	resetSession(): void {
		this.playing = false;
		if (this.raf !== undefined) {
			this.clock.cancelAnimationFrame(this.raf);
			this.raf = undefined;
		}
		this.finished = false;
		this.phase = 0;
		this.attempts = createTappingAttempts();
		this.extraTaps = [];
		this.runs = [];
		this.nextAttempts = null;
		this.nextExtraTaps = [];
		this.lastTap = { kind: 'none' };
	}

	setTempo(value: number): void {
		this.tempo = Math.round(Math.min(180, Math.max(40, value)));
	}

	setTolerance(id: RhythmTappingToleranceId): void {
		this.toleranceId = id;
		this.resetSession();
	}

	setAttemptsLimit(limit: number): void {
		this.attemptsLimit = normalizeAttempts(Math.round(limit));
		this.resetSession();
	}

	start(): void {
		if (this.playing) return;
		if (this.sessionComplete) {
			this.runs = [];
		}
		this.beginRun();
	}

	stop(): void {
		this.playing = false;
		this.nextAttempts = null;
		this.nextExtraTaps = [];
		if (this.raf !== undefined) {
			this.clock.cancelAnimationFrame(this.raf);
			this.raf = undefined;
		}
	}

	dispose(): void {
		this.stop();
	}

	private scoreAttempt(
		attempt: RhythmTappingAttempt,
		tap: number,
		relativeToBeat: number
	): RhythmTappingAttempt {
		const hit = evaluateTappingHit({
			targetBeats: attempt.target,
			tapBeats: relativeToBeat,
			toleranceBeats: this.toleranceBeats,
			tempoBpm: this.tempo
		});
		this.lastTap = hit.inWindow
			? {
					kind: 'scored',
					target: attempt.target,
					status: hit.status as 'hit' | 'early' | 'late',
					errorMs: hit.errorMs,
					score: hit.score
				}
			: { kind: 'out' };
		void tap;
		return {
			...attempt,
			tap: relativeToBeat,
			errorBeats: hit.errorBeats,
			errorMs: hit.errorMs,
			score: hit.score,
			status: hit.inWindow && hit.status !== 'out' ? hit.status : 'missed'
		};
	}

	tap(): void {
		if (!this.playing) return;
		const tap = this.phase;
		if (tap < -this.toleranceBeats) {
			this.lastTap = { kind: 'too-early' };
			this.audio.playMetronomeClick(false);
			return;
		}

		const nextRunExists = this.runs.length + 1 < this.attemptsLimit;
		if (nextRunExists && tap >= RHYTHM_TAPPING_BEATS - this.toleranceBeats) {
			const relativeTap = tap - RHYTHM_TAPPING_BEATS;
			this.nextAttempts ??= createTappingAttempts();
			this.audio.playMetronomeClick(false);
			const firstAttempt = this.nextAttempts[0];
			if (firstAttempt && firstAttempt.status === 'pending') {
				const hit = evaluateTappingHit({
					targetBeats: firstAttempt.target,
					tapBeats: relativeTap,
					toleranceBeats: this.toleranceBeats,
					tempoBpm: this.tempo
				});
				if (hit.inWindow) {
					const nextAttempts = [...this.nextAttempts];
					nextAttempts[0] = this.scoreAttempt(firstAttempt, tap, relativeTap);
					this.nextAttempts = nextAttempts;
				} else {
					this.nextExtraTaps = [...this.nextExtraTaps, relativeTap];
					this.lastTap = { kind: 'out' };
				}
			} else {
				this.nextExtraTaps = [...this.nextExtraTaps, relativeTap];
				this.lastTap = { kind: 'out' };
			}
			return;
		}

		let bestIndex = -1;
		let bestDistance = Number.POSITIVE_INFINITY;
		this.attempts.forEach((attempt, index) => {
			if (attempt.status !== 'pending') return;
			const distance = Math.abs(tap - attempt.target);
			if (distance < bestDistance) {
				bestDistance = distance;
				bestIndex = index;
			}
		});

		this.audio.playMetronomeClick(false);

		if (bestIndex === -1 || bestDistance > this.toleranceBeats) {
			this.extraTaps = [...this.extraTaps, tap];
			this.lastTap = { kind: 'out' };
			return;
		}

		const attempt = this.attempts[bestIndex];
		if (!attempt) return;
		const scored = this.scoreAttempt(attempt, tap, tap);
		const nextAttempts = [...this.attempts];
		nextAttempts[bestIndex] = scored;
		this.attempts = nextAttempts;
	}

	private loop = (now: number): void => {
		if (!this.playing) return;
		const deltaSeconds = Math.min((now - this.lastFrame) / 1000, 0.12);
		this.lastFrame = now;
		const previousPhase = this.phase;
		const nextPhase = previousPhase + (deltaSeconds * this.tempo) / 60;

		if (previousPhase < 0) {
			for (let beat = -RHYTHM_TAPPING_COUNT_IN_BEATS + 1; beat < 0; beat += 1) {
				if (previousPhase < beat && nextPhase >= beat) this.audio.playMetronomeClick(false);
			}
		}

		if (this.metronome) {
			for (let beat = 0; beat < RHYTHM_TAPPING_BEATS; beat += 1) {
				if (previousPhase < beat && nextPhase >= beat) this.audio.playMetronomeClick(beat === 0);
			}
		}

		if (nextPhase >= RHYTHM_TAPPING_BEATS) {
			this.recordRun();
			if (this.runs.length < this.attemptsLimit) {
				this.attempts = this.nextAttempts ?? createTappingAttempts();
				this.extraTaps = this.nextExtraTaps;
				this.nextAttempts = null;
				this.nextExtraTaps = [];
				this.phase = nextPhase - RHYTHM_TAPPING_BEATS;
				if (this.metronome) this.audio.playMetronomeClick(true);
				this.raf = this.clock.requestAnimationFrame(this.loop);
			} else {
				this.phase = RHYTHM_TAPPING_BEATS;
				this.playing = false;
				this.finished = true;
				if (this.raf !== undefined) {
					this.clock.cancelAnimationFrame(this.raf);
					this.raf = undefined;
				}
				this.lastTap = { kind: 'run-end' };
			}
			return;
		}
		this.phase = nextPhase;
		this.raf = this.clock.requestAnimationFrame(this.loop);
	};

	private beginRun(): void {
		this.finished = false;
		this.attempts = createTappingAttempts();
		this.extraTaps = [];
		this.nextAttempts = null;
		this.nextExtraTaps = [];
		this.phase = -RHYTHM_TAPPING_COUNT_IN_BEATS;
		this.playing = true;
		this.lastTap = { kind: 'countdown' };
		this.audio.playMetronomeClick(true);
		this.lastFrame = this.clock.now();
		this.raf = this.clock.requestAnimationFrame(this.loop);
	}

	private recordRun(): void {
		const run = summarizeTappingRun(this.runs.length + 1, this.attempts, this.extraTaps);
		this.attempts = run.attempts;
		this.runs = [...this.runs, run];
		this.lastTap = { kind: 'run-end' };
	}
}
