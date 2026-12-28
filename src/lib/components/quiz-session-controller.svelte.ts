import {
	canAdvanceQuiz,
	getCurrentQuestion,
	getQuestionState,
	goToNextQuestion,
	goToPreviousQuestion,
	submitQuizAnswer,
	useHint,
	type Question,
	type QuizQuestionState,
	type QuizSession
} from '#lib/domain/index.ts';
import { m } from '#lib/paraglide/messages.js';
import { answerFeedbackTextClass } from './answer-button-tone.ts';

export type QuizSessionPersistence = {
	setActive: (session: QuizSession) => void | Promise<void>;
	clearActive?: () => void | Promise<void>;
	onComplete?: (session: QuizSession) => void | Promise<void>;
	clearOnComplete?: boolean;
};

/**
 * Shared state and transitions for every Quiz surface. Components only supply
 * persistence and completion side effects.
 */
export class QuizSessionController {
	session = $state<QuizSession | null>(null);
	hintOpen = $state(false);
	currentQuestion = $derived(
		this.session ? getCurrentQuestion(this.session) : (undefined as Question | undefined)
	);
	currentState = $derived(
		this.session ? getQuestionState(this.session) : (undefined as QuizQuestionState | undefined)
	);
	canAdvance = $derived(this.session ? canAdvanceQuiz(this.session) : false);
	isLastQuestion = $derived(
		this.session ? this.session.currentIndex >= this.session.questions.length - 1 : false
	);

	#persistence: QuizSessionPersistence;

	constructor(persistence: QuizSessionPersistence) {
		this.#persistence = persistence;
	}

	restore(session: QuizSession): void {
		this.session = session;
		this.hintOpen = false;
	}

	start(session: QuizSession): void {
		this.session = session;
		this.hintOpen = false;
		void this.#persistence.setActive(session);
	}

	clear(): void {
		this.session = null;
		this.hintOpen = false;
		void this.#persistence.clearActive?.();
	}

	answer(value: unknown): void {
		if (!this.session || !this.currentQuestion) return;
		const state = this.session.states[this.currentQuestion.id];
		if (state?.firstEvaluation?.correct === true || state?.evaluation.correct === true) return;
		const nextSession = submitQuizAnswer(this.session, value);
		this.session = nextSession;
		void this.#persistence.setActive(nextSession);
	}

	handleHintOpen(open: boolean): void {
		this.hintOpen = open;
		if (open && this.session) {
			const nextSession = useHint(this.session);
			this.session = nextSession;
			void this.#persistence.setActive(nextSession);
		}
	}

	previous(): void {
		if (!this.session) return;
		const nextSession = goToPreviousQuestion(this.session);
		this.session = nextSession;
		this.hintOpen = false;
		void this.#persistence.setActive(nextSession);
	}

	async next(): Promise<void> {
		if (!this.session) return;
		const nextSession = goToNextQuestion(this.session);
		this.session = nextSession;
		this.hintOpen = false;
		if (nextSession.completed) {
			await this.#persistence.onComplete?.(nextSession);
			if (this.#persistence.clearOnComplete) {
				await this.#persistence.clearActive?.();
				return;
			}
		}
		await this.#persistence.setActive(nextSession);
	}

	gateHint(): string {
		if (!this.currentState) return '';
		const first = this.currentState.firstEvaluation;
		const isCorrect = first?.correct === true;
		const isIncorrect = first?.correct === false;
		const kind = this.currentQuestion ? this.currentQuestion.expectedAnswer.type : 'choice';
		if (isCorrect) {
			return this.isLastQuestion ? m.quiz_gate_finish() : m.quiz_gate_next();
		}
		if (isIncorrect) return m.quiz_gate_retry();
		if (
			kind === 'number' ||
			kind === 'note-set' ||
			this.currentQuestion?.parameters?.kind === 'note-construction'
		) {
			return m.quiz_gate_validate();
		}
		return m.quiz_gate_choose();
	}

	gateTone(): string {
		const first = this.currentState?.firstEvaluation;
		if (first?.correct === true) return answerFeedbackTextClass(true);
		if (first?.correct === false) return answerFeedbackTextClass(false);
		return 'text-muted-foreground';
	}
}
