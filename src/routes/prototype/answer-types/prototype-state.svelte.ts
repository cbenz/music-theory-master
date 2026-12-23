import {
	NOTE_NAMES,
	QUESTIONS,
	findOptionLabel,
	findQualityLabel,
	getQuestion,
	type NoteName,
	type QuestionDef
} from './mock-questions';

// Throwaway in-memory state for the answer-types prototype.

export interface ChordDraft {
	root?: string;
	rootComplete?: boolean;
	quality?: string;
}

export type AnswerDraft = string | string[] | number | ChordDraft;

export const POINTS_PER_QUESTION = 100;
export const HINT_PENALTY = 10;

function isChordDraft(value: unknown): value is ChordDraft {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export class AnswerTypesPrototypeState {
	currentId = $state<string>(QUESTIONS[0].id);
	answers = $state<Record<string, AnswerDraft>>({});
	verdicts = $state<Record<string, boolean>>({});
	attempts = $state<Record<string, number>>({});
	explanationOpen = $state<Record<string, boolean>>({});
	hintUsed = $state<Record<string, boolean>>({});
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

	get maxScore(): number {
		return QUESTIONS.length * POINTS_PER_QUESTION;
	}

	get totalScore(): number {
		return QUESTIONS.reduce((sum, question) => sum + this.questionScore(question.id), 0);
	}

	get correctCount(): number {
		return QUESTIONS.filter((question) => this.verdicts[question.id] === true).length;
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

	hintUsedFor(id: string): boolean {
		return this.hintUsed[id] === true;
	}

	questionScore(id: string): number {
		if (this.verdicts[id] !== true) return 0;
		return this.hintUsed[id] === true ? POINTS_PER_QUESTION - HINT_PENALTY : POINTS_PER_QUESTION;
	}

	questionPotentialScore(id: string): number {
		return this.hintUsed[id] === true ? POINTS_PER_QUESTION - HINT_PENALTY : POINTS_PER_QUESTION;
	}

	isExplanationOpen(id: string): boolean {
		return this.explanationOpen[id] === true;
	}

	setExplanationOpen(id: string, open: boolean): void {
		this.explanationOpen = { ...this.explanationOpen, [id]: open };
		if (open && !this.hintUsed[id]) {
			this.hintUsed = { ...this.hintUsed, [id]: true };
			this.lastAction = `indice ${id} utilisé (−${HINT_PENALTY} pts)`;
		} else {
			this.lastAction = `explication ${id} ${open ? 'ouverte' : 'fermée'}`;
		}
	}

	chordDraft(id: string): ChordDraft {
		const answer = this.answers[id];
		return isChordDraft(answer) ? answer : {};
	}

	answerLabel(id: string): string {
		const question = getQuestion(id);
		const answer = this.answers[id];
		if (!question || answer === undefined) return '∅';
		if (question.kind === 'choice' && typeof answer === 'string') {
			return findOptionLabel(question, answer);
		}
		if (question.kind === 'note' && typeof answer === 'string') {
			return answer;
		}
		if (question.kind === 'chord' && isChordDraft(answer)) {
			const quality = answer.quality
				? findQualityLabel(question, answer.quality).toLowerCase()
				: undefined;
			const parts = [answer.root, quality].filter((part): part is string => Boolean(part));
			return parts.length > 0 ? parts.join(' ') : '∅';
		}
		if (question.kind === 'construct' && Array.isArray(answer)) {
			return answer.length > 0 ? answer.join(' · ') : '∅';
		}
		if (question.kind === 'number' && typeof answer === 'number') {
			return `${answer} ${question.number?.unit ?? ''}`.trim();
		}
		return '∅';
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

	selectNoteAnswer(id: string, value: string, complete = true): void {
		const question = getQuestion(id);
		if (!question || question.kind !== 'note' || !question.note) return;
		this.currentId = id;
		this.finished = false;
		this.answers = { ...this.answers, [id]: value };
		if (complete) {
			const correct = value === question.note.correct;
			this.verdicts = { ...this.verdicts, [id]: correct };
			this.attempts = { ...this.attempts, [id]: (this.attempts[id] ?? 0) + 1 };
			this.lastAction = `note ${id}=${value} → ${correct ? 'correct' : 'incorrect'}`;
		} else {
			const nextVerdicts = { ...this.verdicts };
			delete nextVerdicts[id];
			this.verdicts = nextVerdicts;
			this.lastAction = `note ${id}=${value} (en attente de l’altération)`;
		}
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

	setChordRoot(id: string, root: string, complete = true): void {
		this.updateChord(id, { root, rootComplete: complete });
	}

	setChordQuality(id: string, quality: string): void {
		this.updateChord(id, { quality });
	}

	private updateChord(id: string, patch: Partial<ChordDraft>): void {
		const question = getQuestion(id);
		if (!question || question.kind !== 'chord' || !question.chord) return;
		const next: ChordDraft = { ...this.chordDraft(id), ...patch };
		const rootComplete = next.rootComplete ?? true;
		this.currentId = id;
		this.finished = false;
		this.answers = { ...this.answers, [id]: next };
		if (next.root && rootComplete && next.quality) {
			const correct =
				next.root === question.chord.correctRoot && next.quality === question.chord.correctQuality;
			this.verdicts = { ...this.verdicts, [id]: correct };
			this.attempts = { ...this.attempts, [id]: (this.attempts[id] ?? 0) + 1 };
			this.lastAction = `accord ${id}=${next.root} ${next.quality} → ${correct ? 'correct' : 'incorrect'}`;
		} else {
			const nextVerdicts = { ...this.verdicts };
			delete nextVerdicts[id];
			this.verdicts = nextVerdicts;
			this.lastAction = `accord ${id} ${JSON.stringify(next)}`;
		}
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

	setNumber(id: string, value: number | null): void {
		this.currentId = id;
		this.finished = false;
		const nextAnswers = { ...this.answers };
		if (value === null || Number.isNaN(value)) {
			delete nextAnswers[id];
		} else {
			nextAnswers[id] = value;
		}
		this.answers = nextAnswers;
		if (this.verdicts[id] !== undefined) {
			const nextVerdicts = { ...this.verdicts };
			delete nextVerdicts[id];
			this.verdicts = nextVerdicts;
		}
		this.lastAction = `nombre ${id}=${value === null ? '∅' : value}`;
	}

	canSubmit(id: string): boolean {
		const question = getQuestion(id);
		if (!question) return false;
		const answer = this.answers[id];
		if (question.kind === 'construct') {
			return Array.isArray(answer) && answer.length > 0;
		}
		if (question.kind === 'number') {
			return typeof answer === 'number' && Number.isFinite(answer);
		}
		return false;
	}

	submitAnswer(id: string): void {
		const question = getQuestion(id);
		if (!question) return;
		let correct: boolean;
		if (question.kind === 'construct' && question.construct) {
			const selected = this.constructSelection(id);
			const target = question.construct.target;
			correct =
				selected.length === target.length && target.every((note) => selected.includes(note));
		} else if (question.kind === 'number' && question.number) {
			const value = this.answers[id];
			correct = typeof value === 'number' && value === question.number.correct;
		} else {
			return;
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
		this.hintUsed = {};
		this.finished = false;
		this.lastAction = 'réinitialisé';
	}
}
