import { playPercussion, playTick } from './audio.ts';
import { BEATS, formatBeats } from './rhythm.ts';

export const QUIZ_TARGET = [0, 1, 1.5, 2.5, 3] as const;
export const QUIZ_COUNT_IN_BEATS = BEATS;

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
	playing = $state(false);
	finished = $state(false);
	phase = $state(0);
	attempts = $state<QuizAttempt[]>(createAttempts());
	extraTaps = $state<number[]>([]);
	lastTap = $state('aucune frappe');

	toleranceBeats = $derived(
		QUIZ_TOLERANCES.find((tolerance) => tolerance.id === this.toleranceId)?.beats ?? 0.25
	);
	toleranceMs = $derived((this.toleranceBeats * 60000) / this.tempo);

	private raf: number | undefined;
	private lastFrame = 0;

	resetAttempt(): void {
		this.playing = false;
		if (this.raf !== undefined) {
			cancelAnimationFrame(this.raf);
			this.raf = undefined;
		}
		this.finished = false;
		this.phase = 0;
		this.attempts = createAttempts();
		this.extraTaps = [];
		this.lastTap = 'aucune frappe';
	}

	setTolerance(id: QuizToleranceId): void {
		this.toleranceId = id;
		this.resetAttempt();
	}

	start(): void {
		this.resetAttempt();
		this.phase = -QUIZ_COUNT_IN_BEATS;
		this.playing = true;
		this.lastTap = 'countdown';
		playTick(true);
		this.lastFrame = performance.now();
		this.raf = requestAnimationFrame(this.loop);
	}

	stop(): void {
		this.playing = false;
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
		if (tap < 0) {
			this.lastTap = 'trop tôt, avant le départ';
			playPercussion('wood');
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
			this.phase = BEATS;
			this.finish();
			return;
		}
		this.phase = nextPhase;
		this.raf = requestAnimationFrame(this.loop);
	};

	private finish(): void {
		this.playing = false;
		this.finished = true;
		if (this.raf !== undefined) {
			cancelAnimationFrame(this.raf);
			this.raf = undefined;
		}
		this.attempts = this.attempts.map((attempt) =>
			attempt.status === 'pending' ? { ...attempt, status: 'missed', score: 0 } : attempt
		);
		this.lastTap = 'essai terminé';
	}
}
