import { playPercussion, playTick } from './audio.ts';
import { BEATS, formatBeats } from './rhythm.ts';

export const QUIZ_TARGET = [0, 1, 1.5, 2.5, 3] as const;
export const QUIZ_COUNT_IN_BEATS = BEATS;
export const QUIZ_ATTEMPT_OPTIONS = [1, 2, 3, 4, 5] as const;

export const QUIZ_TOLERANCES = [
	{ id: 'large', label: 'Large', beats: 0.35 },
	{ id: 'normal', label: 'Normale', beats: 0.25 },
	{ id: 'tight', label: 'Serrée', beats: 0.15 }
] as const;

export type QuizToleranceId = (typeof QUIZ_TOLERANCES)[number]['id'];

export type AttemptStatus = 'pending' | 'hit' | 'early' | 'late' | 'missed';

export type QuizAttempt = {
	target: number;
	tap: number | null;
	errorBeats: number | null;
	errorMs: number | null;
	score: number;
	status: AttemptStatus;
};

export type QuizRun = {
	index: number;
	attempts: QuizAttempt[];
	extraTaps: number[];
	score: number;
	inWindowCount: number;
	missedCount: number;
	averageErrorMs: number | null;
};

function createAttempts(): QuizAttempt[] {
	return QUIZ_TARGET.map((target) => ({
		target,
		tap: null,
		errorBeats: null,
		errorMs: null,
		score: 0,
		status: 'pending'
	}));
}

export function quizScoreFor(errorBeats: number, toleranceBeats: number): number {
	const sigma = Math.max(0.03, toleranceBeats / 1.5);
	return Math.round(100 * Math.exp(-0.5 * (errorBeats / sigma) ** 2));
}

export class QuizEngine {
	tempo = $state(96);
	toleranceId = $state<QuizToleranceId>('normal');
	metronome = $state(true);
	attemptsLimit = $state(3);
	playing = $state(false);
	finished = $state(false);
	phase = $state(0);
	attempts = $state<QuizAttempt[]>(createAttempts());
	extraTaps = $state<number[]>([]);
	runs = $state<QuizRun[]>([]);
	lastTap = $state('aucune frappe');

	toleranceBeats = $derived(
		QUIZ_TOLERANCES.find((tolerance) => tolerance.id === this.toleranceId)?.beats ?? 0.25
	);
	toleranceMs = $derived((this.toleranceBeats * 60000) / this.tempo);
	sessionComplete = $derived(this.finished && this.runs.length >= this.attemptsLimit);

	private raf: number | undefined;
	private lastFrame = 0;
	private nextAttempts: QuizAttempt[] | null = null;
	private nextExtraTaps: number[] = [];

	resetSession(): void {
		this.playing = false;
		if (this.raf !== undefined) {
			cancelAnimationFrame(this.raf);
			this.raf = undefined;
		}
		this.finished = false;
		this.phase = 0;
		this.attempts = createAttempts();
		this.extraTaps = [];
		this.runs = [];
		this.nextAttempts = null;
		this.nextExtraTaps = [];
		this.lastTap = 'aucune frappe';
	}

	setTolerance(id: QuizToleranceId): void {
		this.toleranceId = id;
		this.resetSession();
	}

	setAttemptsLimit(limit: number): void {
		const clamped = Math.min(5, Math.max(1, Math.round(limit)));
		this.attemptsLimit = clamped;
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
			cancelAnimationFrame(this.raf);
			this.raf = undefined;
		}
	}

	dispose(): void {
		this.stop();
	}

	tap(): void {
		if (!this.playing) return;
		const tap = this.phase;
		if (tap < -this.toleranceBeats) {
			this.lastTap = 'trop tôt, avant la fenêtre';
			playPercussion('wood');
			return;
		}

		const nextRunExists = this.runs.length + 1 < this.attemptsLimit;
		if (nextRunExists && tap >= BEATS - this.toleranceBeats) {
			const relativeTap = tap - BEATS;
			this.nextAttempts ??= createAttempts();
			playPercussion('wood');
			const nextAttempts = [...this.nextAttempts];
			const firstAttempt = nextAttempts[0];
			if (firstAttempt && firstAttempt.status === 'pending') {
				const errorBeats = relativeTap;
				if (Math.abs(errorBeats) <= this.toleranceBeats) {
					const errorMs = (errorBeats * 60000) / this.tempo;
					const score = quizScoreFor(errorBeats, this.toleranceBeats);
					const hitThreshold = this.toleranceBeats * 0.15;
					const status: AttemptStatus =
						errorBeats < -hitThreshold ? 'early' : errorBeats > hitThreshold ? 'late' : 'hit';
					nextAttempts[0] = {
						...firstAttempt,
						tap: relativeTap,
						errorBeats,
						errorMs,
						score,
						status
					};
					this.nextAttempts = nextAttempts;
					const label =
						status === 'early'
							? `en avance de ${Math.abs(Math.round(errorMs))} ms`
							: status === 'late'
								? `en retard de ${Math.round(errorMs)} ms`
								: 'à l’heure';
					this.lastTap = `${label} · ${score} % (cible ${formatBeats(firstAttempt.target)})`;
				} else {
					this.nextExtraTaps = [...this.nextExtraTaps, relativeTap];
					this.lastTap = 'hors fenêtre';
				}
			} else {
				this.nextExtraTaps = [...this.nextExtraTaps, relativeTap];
				this.lastTap = 'hors fenêtre';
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

		playPercussion('wood');

		if (bestIndex === -1 || bestDistance > this.toleranceBeats) {
			this.extraTaps = [...this.extraTaps, tap];
			this.lastTap = 'hors fenêtre';
			return;
		}

		const attempt = this.attempts[bestIndex];
		const errorBeats = tap - attempt.target;
		const errorMs = (errorBeats * 60000) / this.tempo;
		const score = quizScoreFor(errorBeats, this.toleranceBeats);
		const hitThreshold = this.toleranceBeats * 0.15;
		const status: AttemptStatus =
			errorBeats < -hitThreshold ? 'early' : errorBeats > hitThreshold ? 'late' : 'hit';
		const nextAttempts = [...this.attempts];
		nextAttempts[bestIndex] = {
			...attempt,
			tap,
			errorBeats,
			errorMs,
			score,
			status
		};
		this.attempts = nextAttempts;

		const label =
			status === 'early'
				? `en avance de ${Math.abs(Math.round(errorMs))} ms`
				: status === 'late'
					? `en retard de ${Math.round(errorMs)} ms`
					: 'à l’heure';
		this.lastTap = `${label} · ${score} % (cible ${formatBeats(attempt.target)})`;
	}

	private loop = (now: number): void => {
		if (!this.playing) return;
		const deltaSeconds = Math.min((now - this.lastFrame) / 1000, 0.12);
		this.lastFrame = now;
		const previousPhase = this.phase;
		const nextPhase = previousPhase + (deltaSeconds * this.tempo) / 60;

		if (previousPhase < 0) {
			for (let beat = -QUIZ_COUNT_IN_BEATS + 1; beat < 0; beat += 1) {
				if (previousPhase < beat && nextPhase >= beat) playTick(false);
			}
		}

		if (this.metronome) {
			for (let beat = 0; beat < BEATS; beat += 1) {
				if (previousPhase < beat && nextPhase >= beat) playTick(beat === 0);
			}
		}

		if (nextPhase >= BEATS) {
			this.recordRun();
			if (this.runs.length < this.attemptsLimit) {
				this.attempts = this.nextAttempts ?? createAttempts();
				this.extraTaps = this.nextExtraTaps;
				this.nextAttempts = null;
				this.nextExtraTaps = [];
				this.phase = nextPhase - BEATS;
				if (this.metronome) playTick(true);
				this.raf = requestAnimationFrame(this.loop);
			} else {
				this.phase = BEATS;
				this.playing = false;
				this.finished = true;
				if (this.raf !== undefined) {
					cancelAnimationFrame(this.raf);
					this.raf = undefined;
				}
				this.lastTap = 'quiz terminé';
			}
			return;
		}
		this.phase = nextPhase;
		this.raf = requestAnimationFrame(this.loop);
	};

	private beginRun(): void {
		this.finished = false;
		this.attempts = createAttempts();
		this.extraTaps = [];
		this.nextAttempts = null;
		this.nextExtraTaps = [];
		this.phase = -QUIZ_COUNT_IN_BEATS;
		this.playing = true;
		this.lastTap = 'countdown';
		playTick(true);
		this.lastFrame = performance.now();
		this.raf = requestAnimationFrame(this.loop);
	}

	private recordRun(): void {
		const finalAttempts = this.attempts.map((attempt) =>
			attempt.status === 'pending' ? { ...attempt, status: 'missed' as const, score: 0 } : attempt
		);
		this.attempts = finalAttempts;

		const score =
			finalAttempts.length === 0
				? 0
				: Math.round(
						finalAttempts.reduce((sum, attempt) => sum + attempt.score, 0) / finalAttempts.length
					);
		const errors = finalAttempts
			.filter((attempt) => attempt.errorMs !== null)
			.map((attempt) => attempt.errorMs as number);
		const averageErrorMs =
			errors.length === 0 ? null : errors.reduce((sum, error) => sum + error, 0) / errors.length;
		const inWindowCount = finalAttempts.filter(
			(attempt) =>
				attempt.status === 'hit' || attempt.status === 'early' || attempt.status === 'late'
		).length;
		const missedCount = finalAttempts.filter((attempt) => attempt.status === 'missed').length;

		this.runs = [
			...this.runs,
			{
				index: this.runs.length + 1,
				attempts: finalAttempts,
				extraTaps: [...this.extraTaps],
				score,
				inWindowCount,
				missedCount,
				averageErrorMs
			}
		];
		this.lastTap = 'essai terminé';
	}
}
