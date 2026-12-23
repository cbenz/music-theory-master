import { playSine } from './note-audio';

// Throwaway mock content for the tutorial Step prototype. No persistence.

export type NoteId = 'C4' | 'D4' | 'E4' | 'F4' | 'G4' | 'A4' | 'B4' | 'C5';
export type RepresentationId = 'keyboard' | 'grid';

export interface MockNote {
	id: NoteId;
	name: string;
	frequency: number;
}

export const NOTES: readonly MockNote[] = [
	{ id: 'C4', name: 'Do', frequency: 261.63 },
	{ id: 'D4', name: 'Ré', frequency: 293.66 },
	{ id: 'E4', name: 'Mi', frequency: 329.63 },
	{ id: 'F4', name: 'Fa', frequency: 349.23 },
	{ id: 'G4', name: 'Sol', frequency: 392.0 },
	{ id: 'A4', name: 'La', frequency: 440.0 },
	{ id: 'B4', name: 'Si', frequency: 493.88 },
	{ id: 'C5', name: 'Do', frequency: 523.25 }
];

export const NOTE_BY_ID: Record<NoteId, MockNote> = Object.fromEntries(
	NOTES.map((note) => [note.id, note])
) as Record<NoteId, MockNote>;

export function isNoteId(value: string): value is NoteId {
	return value in NOTE_BY_ID;
}

export function noteLabel(note: MockNote): string {
	return note.name;
}

export function formatFrequency(frequency: number): string {
	return `${frequency.toFixed(1).replace('.', ',')} Hz`;
}

/** The content declares both representations; there is no user control to add or remove them. */
export const LESSON_REPRESENTATIONS: readonly RepresentationId[] = ['keyboard', 'grid'];

export const LESSON = {
	id: 'tutorial-note-names',
	title: 'Nommer les notes',
	topicId: 'note-names',
	nextTopicId: 'rhythm-meter',
	totalSteps: 2
} as const;

export const STEP_CONTENT = {
	1: {
		title: 'Écoutez et nommez les notes',
		body: 'Touchez une touche du clavier ou un bouton de notes pour entendre la note. Faites glisser le doigt pour explorer : le clavier et les boutons restent synchronisés sur la même note.'
	},
	2: {
		title: 'Dernière étape',
		body: 'Vous avez exploré le clavier et vérifié vos repères. Terminez le tutoriel pour le marquer comme terminé. Vous pouvez encore revenir en arrière avant de terminer.'
	}
} as const;

export interface QuizQuestion {
	id: string;
	prompt: string;
	options: readonly string[];
	correct: string;
	explanation: string;
}

export const MINI_QUIZ: readonly QuizQuestion[] = [
	{
		id: 'q1',
		prompt: 'Quelle note se trouve juste à droite de Do sur le clavier ?',
		options: ['Ré', 'Mi', 'Fa'],
		correct: 'Ré',
		explanation: 'La touche blanche juste après Do est Ré.'
	},
	{
		id: 'q2',
		prompt: 'Quelle note se trouve juste avant Do, une octave plus haut ?',
		options: ['La', 'Si', 'Sol'],
		correct: 'Si',
		explanation: 'Après Si vient Do, une octave plus haut.'
	}
];

export class TutorialPrototypeState {
	step = $state<1 | 2>(1);
	selectedNote = $state<NoteId>('C4');
	playedNotes = $state<NoteId[]>([]);
	step1Skipped = $state(false);

	quizAnswers = $state<Record<string, string>>({});
	quizSkipped = $state(false);
	quizLocked = $state(false);
	quizFocusRequest = $state(0);

	finished = $state(false);
	stepReward = $state(false);
	helpOpen = $state(false);
	confirmSkipOpen = $state(false);
	representationLessonCompleted = $state(false);

	private rewardTimer: ReturnType<typeof setTimeout> | undefined;

	get selectedNoteData(): MockNote {
		return NOTE_BY_ID[this.selectedNote];
	}

	get playedDistinct(): NoteId[] {
		return this.playedNotes.filter((note, index, array) => array.indexOf(note) === index);
	}

	get hasPlayedC(): boolean {
		return this.playedNotes.includes('C4');
	}

	get playedCount(): number {
		return this.playedDistinct.length;
	}

	/** Manipulation gate of the current content step. */
	get manipulationGate(): boolean {
		return this.hasPlayedC && this.playedCount >= 2;
	}

	get quizAllCorrect(): boolean {
		return MINI_QUIZ.every((question) => this.quizAnswers[question.id] === question.correct);
	}

	get quizPassed(): boolean {
		return this.quizAllCorrect;
	}

	get quizGate(): boolean {
		return this.quizSkipped || this.quizPassed;
	}

	/** The checkpoint stays a locked teaser until the manipulation gate is met. */
	get quizRevealed(): boolean {
		return this.manipulationGate || this.step1Skipped || this.quizLocked || this.quizPassed;
	}

	get quizSolvedCount(): number {
		return MINI_QUIZ.filter((question) => this.isQuestionSolved(question)).length;
	}

	get nextEnabled(): boolean {
		if (this.finished) return false;
		if (this.step === 1) {
			return this.step1Skipped || (this.manipulationGate && this.quizGate);
		}
		return true;
	}

	get manipulationInstruction(): string {
		if (this.step1Skipped) return 'Étape passée : vous pouvez continuer.';
		if (!this.hasPlayedC) {
			return this.playedNotes.length === 0
				? 'Jouez Do puis une autre note pour débloquer la suite.'
				: 'Incluez Do parmi les notes jouées pour débloquer la suite.';
		}
		if (this.playedCount < 2) {
			return 'Jouez une deuxième note différente pour débloquer la suite.';
		}
		return 'Manipulation validée.';
	}

	get manipulationInstructionDone(): boolean {
		return this.manipulationGate || this.step1Skipped;
	}

	get actionHint(): string {
		if (this.step !== 1) return '';
		if (this.step1Skipped) return 'Étape passée : cliquez sur Suivant.';
		if (!this.manipulationGate) return '';
		if (!this.quizGate) return 'Répondez au mini-quiz pour débloquer Suivant.';
		return 'Étape validée : cliquez sur Suivant.';
	}

	get hintIsSuccess(): boolean {
		return this.actionHint !== '' && this.nextEnabled && !this.finished;
	}

	isQuestionSolved(question: QuizQuestion): boolean {
		return this.quizAnswers[question.id] === question.correct;
	}

	/** Undefined when unanswered, otherwise whether the current answer is correct. */
	isCorrect(question: QuizQuestion): boolean | undefined {
		const answer = this.quizAnswers[question.id];
		if (answer === undefined) return undefined;
		return answer === question.correct;
	}

	selectNote(note: NoteId) {
		const wasManipulationGate = this.manipulationGate;
		this.selectedNote = note;
		if (!this.playedNotes.includes(note)) this.playedNotes.push(note);
		playSine(NOTE_BY_ID[note].frequency);
		if (!wasManipulationGate && this.manipulationGate && !this.step1Skipped) {
			this.quizFocusRequest += 1;
		}
	}

	triggerRelative(delta: number) {
		const currentIndex = NOTES.findIndex((note) => note.id === this.selectedNote);
		const nextIndex = Math.min(NOTES.length - 1, Math.max(0, currentIndex + delta));
		const next = NOTES[nextIndex];
		if (next.id === this.selectedNote) return;
		this.selectNote(next.id);
	}

	selectAnswer(questionId: string, option: string) {
		if (this.quizLocked || this.finished) return;
		const question = MINI_QUIZ.find((item) => item.id === questionId);
		if (!question) return;
		if (this.isQuestionSolved(question)) return;
		if (this.quizAnswers[questionId] === option) return;
		this.quizAnswers = { ...this.quizAnswers, [questionId]: option };
	}

	requestSkip() {
		if (this.finished || this.step >= LESSON.totalSteps || this.step1Skipped) return;
		this.confirmSkipOpen = true;
	}

	cancelSkip() {
		this.confirmSkipOpen = false;
	}

	confirmSkip() {
		this.confirmSkipOpen = false;
		if (this.step === 1) {
			this.step1Skipped = true;
			this.quizSkipped = true;
			this.next();
		}
	}

	private clearRewardTimer() {
		if (this.rewardTimer !== undefined) {
			clearTimeout(this.rewardTimer);
			this.rewardTimer = undefined;
		}
	}

	next() {
		if (this.step === 1 && this.nextEnabled) {
			this.quizLocked = true;
			this.step = 2;
			this.stepReward = !this.step1Skipped;
			this.clearRewardTimer();
			if (this.stepReward) {
				this.rewardTimer = setTimeout(() => {
					this.stepReward = false;
					this.rewardTimer = undefined;
				}, 2200);
			}
		}
	}

	previous() {
		if (this.finished || this.step === 1) return;
		this.step = 1;
		this.stepReward = false;
		this.clearRewardTimer();
	}

	finish() {
		if (this.step !== LESSON.totalSteps) return;
		this.finished = true;
		this.helpOpen = false;
		this.stepReward = false;
		this.clearRewardTimer();
	}

	openHelp() {
		this.helpOpen = true;
	}

	closeHelp() {
		this.helpOpen = false;
	}

	setHelpOpen(open: boolean) {
		this.helpOpen = open;
	}

	toggleRepresentationLesson() {
		this.representationLessonCompleted = !this.representationLessonCompleted;
		if (this.representationLessonCompleted) this.helpOpen = false;
	}
}
