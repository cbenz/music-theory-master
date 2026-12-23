import {
	NOTE_NAMES,
	QUESTIONS,
	findOptionLabel,
	getQuestion,
	type NoteName,
	type QuestionDef
} from './mock-questions';

// Throwaway in-memory state shared by the three answer-input variants.

export type AnswerDraft = string | string[] | number;

export class AnswerTypesPrototypeState {
	currentId = $state<string>(QUESTIONS[0].id);
	answers = $state<Record<string, AnswerDraft>>({});
	verdicts = $state<Record<string, boolean>>({});
	attempts = $state<Record<string, number>>({});
	explanationOpen = $state<Record<string, boolean>>({});
	finished = $state(false);
	lastAction = $state<string>('initial');

	get currentQuestion(): QuestionDef {
		return getQuestion(this.currentId) ?? QUESTIONS[0];
	}

	get currentIndex(): number {
		return QUESTIONS.findIndex((question) => question.id === this.currentId);
	}

	get total(): number {
		return QUESTIONS.length;
	}

	get correctCount(): number {
		return QUESTIONS.filter((question) => this.verdicts[question.id] === true).length;
	}

	get allCorrect(): boolean {
		return QUESTIONS.every((question) => this.verdicts[question.id] === true);
	}

	selectedAnswer(id: string): AnswerDraft | undefined {
		return this.answers[id];
	}

	verdict(id: string): boolean | undefined {
		return this.verdicts[id];
	}

	attemptCount(id: string): number {
		return this.attempts[id] ?? 0;
	}

	isExplanationOpen(id: string): boolean {
		return this.explanationOpen[id] === true;
	}

	setExplanationOpen(id: string, open: boolean): void {
		this.explanationOpen = { ...this.explanationOpen, [id]: open };
		this.lastAction = `explication ${id} ${open ? 'ouverte' : 'fermée'}`;
	}

	answerLabel(id: string): string {
		const question = getQuestion(id);
		const answer = this.answers[id];
		if (!question || answer === undefined) return '∅';
		if (question.kind === 'choice' && typeof answer === 'string') {
			return findOptionLabel(question, answer);
		}
		if (question.kind === 'construct' && Array.isArray(answer)) {
			return answer.length > 0 ? answer.join(' · ') : '∅';
		}
		if (question.kind === 'slider' && typeof answer === 'number') {
			return `${answer} ${question.slider?.unit ?? ''}`.trim();
		}
		return String(answer);
	}

	verdictLabel(id: string): 'en attente' | 'correct' | 'incorrect' {
		const value = this.verdicts[id];
		if (value === true) return 'correct';
		if (value === false) return 'incorrect';
		return 'en attente';
	}

	constructSelection(id: string): NoteName[] {
		const answer = this.answers[id];
		if (!Array.isArray(answer)) return [];
		return NOTE_NAMES.filter((note) => answer.includes(note));
	}

	setCurrent(id: string): void {
		if (this.currentId === id && !this.finished) return;
		this.currentId = id;
		this.finished = false;
		this.lastAction = `question courante ${id}`;
	}

	selectChoice(id: string, optionId: string): void {
		const question = getQuestion(id);
		if (!question || question.kind !== 'choice') return;
		const correct = question.correctOptionId === optionId;
		this.currentId = id;
		this.finished = false;
		this.answers = { ...this.answers, [id]: optionId };
		this.verdicts = { ...this.verdicts, [id]: correct };
		this.attempts = { ...this.attempts, [id]: (this.attempts[id] ?? 0) + 1 };
		this.lastAction = `choix ${id}=${optionId} → ${correct ? 'correct' : 'incorrect'}`;
	}

	toggleConstructNote(id: string, note: NoteName): void {
		const current = this.constructSelection(id);
		const next = current.includes(note)
			? current.filter((item) => item !== note)
			: [...current, note];
		const sorted = NOTE_NAMES.filter((item) => next.includes(item));
		this.currentId = id;
		this.finished = false;
		this.answers = { ...this.answers, [id]: [...sorted] };
		if (this.verdicts[id] !== undefined) {
			const nextVerdicts = { ...this.verdicts };
			delete nextVerdicts[id];
			this.verdicts = nextVerdicts;
		}
		this.lastAction = `sélection ${id}=[${sorted.join(', ')}]`;
	}

	setSlider(id: string, value: number): void {
		this.currentId = id;
		this.finished = false;
		this.answers = { ...this.answers, [id]: value };
		if (this.verdicts[id] !== undefined) {
			const nextVerdicts = { ...this.verdicts };
			delete nextVerdicts[id];
			this.verdicts = nextVerdicts;
		}
		this.lastAction = `curseur ${id}=${value}`;
	}

	canSubmit(id: string): boolean {
		const question = getQuestion(id);
		if (!question) return false;
		const answer = this.answers[id];
		if (question.kind === 'construct') {
			return Array.isArray(answer) && answer.length > 0;
		}
		if (question.kind === 'slider') {
			return typeof answer === 'number';
		}
		return false;
	}

	submitAnswer(id: string): void {
		const question = getQuestion(id);
		if (!question) return;
		let correct = false;
		if (question.kind === 'construct' && question.construct) {
			const selected = this.constructSelection(id);
			const target = question.construct.target;
			correct =
				selected.length === target.length && target.every((note) => selected.includes(note));
		} else if (question.kind === 'slider' && question.slider) {
			const value = this.answers[id];
			correct = typeof value === 'number' && value === question.slider.correct;
		}
		this.currentId = id;
		this.finished = false;
		this.verdicts = { ...this.verdicts, [id]: correct };
		this.attempts = { ...this.attempts, [id]: (this.attempts[id] ?? 0) + 1 };
		this.lastAction = `validation ${id} → ${correct ? 'correct' : 'incorrect'}`;
	}

	nextQuestion(): void {
		const index = this.currentIndex;
		if (index < QUESTIONS.length - 1) {
			this.currentId = QUESTIONS[index + 1].id;
			this.finished = false;
			this.lastAction = `question courante ${this.currentId}`;
		} else {
			this.finished = true;
			this.lastAction = 'flux terminé';
		}
	}

	previousQuestion(): void {
		if (this.finished) {
			this.finished = false;
			this.lastAction = `retour à ${this.currentId}`;
			return;
		}
		const index = this.currentIndex;
		if (index > 0) {
			this.currentId = QUESTIONS[index - 1].id;
			this.lastAction = `question courante ${this.currentId}`;
		}
	}

	resetAll(): void {
		this.currentId = QUESTIONS[0].id;
		this.answers = {};
		this.verdicts = {};
		this.attempts = {};
		this.explanationOpen = {};
		this.finished = false;
		this.lastAction = 'réinitialisé';
	}
}
