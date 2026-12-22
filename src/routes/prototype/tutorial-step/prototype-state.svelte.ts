import { playSine } from './note-audio';

// Throwaway mock content for the tutorial Step prototype. No persistence.

export type NoteId = 'C4' | 'D4' | 'E4' | 'F4' | 'G4' | 'A4' | 'B4' | 'C5';
export type RepresentationId = 'keyboard' | 'grid';

export interface MockNote {
	id: NoteId;
	name: string;
	latin: string;
	octave: string;
	frequency: number;
}

export const NOTES: readonly MockNote[] = [
	{ id: 'C4', name: 'Do', latin: 'C', octave: '4', frequency: 261.63 },
	{ id: 'D4', name: 'Ré', latin: 'D', octave: '4', frequency: 293.66 },
	{ id: 'E4', name: 'Mi', latin: 'E', octave: '4', frequency: 329.63 },
	{ id: 'F4', name: 'Fa', latin: 'F', octave: '4', frequency: 349.23 },
	{ id: 'G4', name: 'Sol', latin: 'G', octave: '4', frequency: 392.0 },
	{ id: 'A4', name: 'La', latin: 'A', octave: '4', frequency: 440.0 },
	{ id: 'B4', name: 'Si', latin: 'B', octave: '4', frequency: 493.88 },
	{ id: 'C5', name: 'Do', latin: 'C', octave: '5', frequency: 523.25 }
];

export const NOTE_BY_ID: Record<NoteId, MockNote> = Object.fromEntries(
	NOTES.map((note) => [note.id, note])
) as Record<NoteId, MockNote>;

export function isNoteId(value: string): value is NoteId {
	return value in NOTE_BY_ID;
}

export function noteLabel(note: MockNote): string {
	return `${note.name} (${note.latin}${note.octave})`;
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
	totalSteps: 3
} as const;

export const STEP_CONTENT = {
	1: {
		title: 'Écoutez et nommez les notes',
		body: 'Touchez une touche du clavier ou une case de la grille pour entendre la note. Faites glisser le doigt pour explorer : les deux représentations restent synchronisées sur la même note.'
	},
	2: {
		title: 'Mini-quiz : reconnaître les notes',
		body: "Répondez aux deux questions, puis cliquez sur Vérifier. Vous restez sur cette étape tant que le mini-quiz n'est pas réussi, ou tant que vous ne l'avez pas passé."
	},
	3: {
		title: 'Dernière étape',
		body: 'Vous avez exploré le clavier et vérifié vos repères. Terminez la leçon pour la marquer comme terminée. Vous pouvez encore revenir en arrière avant de terminer.'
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
		prompt: 'Quelle note se trouve juste à droite de Do (C) sur le clavier ?',
		options: ['Ré (D)', 'Mi (E)', 'Fa (F)'],
		correct: 'Ré (D)',
		explanation: 'La touche blanche juste après Do (C) est Ré (D).'
	},
	{
		id: 'q2',
		prompt: "Quelle note se trouve juste avant Do (C) de l'octave suivante ?",
		options: ['La (A)', 'Si (B)', 'Sol (G)'],
		correct: 'Si (B)',
		explanation: 'Après Si (B) vient Do (C), une octave plus haut.'
	}
];

export class TutorialPrototypeState {
	step = $state<1 | 2 | 3>(1);
	selectedNote = $state<NoteId>('C4');
	playedNotes = $state<NoteId[]>([]);
	step1Skipped = $state(false);

	quizAnswers = $state<Record<string, string>>({});
	quizChecked = $state(false);
	quizPassed = $state(false);
	quizSkipped = $state(false);
	quizLocked = $state(false);

	finished = $state(false);
	helpOpen = $state(false);
	confirmSkipOpen = $state(false);
	representationLessonCompleted = $state(false);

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

	get step1Gate(): boolean {
		return this.step1Skipped || (this.hasPlayedC && this.playedCount >= 2);
	}

	get quizAllCorrect(): boolean {
		return MINI_QUIZ.every((question) => this.quizAnswers[question.id] === question.correct);
	}

	get quizGate(): boolean {
		return this.quizSkipped || this.quizPassed;
	}

	get nextEnabled(): boolean {
		if (this.finished) return false;
		if (this.step === 1) return this.step1Gate;
		if (this.step === 2) return this.quizGate;
		return true;
	}

	get step1Hint(): string {
		if (this.step1Skipped) return 'Étape passée : vous pouvez continuer.';
		if (this.step1Gate) return 'Parfait, vous pouvez passer au mini-quiz.';
		if (!this.hasPlayedC) {
			return this.playedNotes.length === 0
				? 'Jouez Do (C), puis une autre note pour déverrouiller la suite.'
				: 'Incluez Do (C) parmi les notes jouées pour déverrouiller la suite.';
		}
		return 'Jouez une deuxième note différente pour déverrouiller la suite.';
	}

	get step2Hint(): string {
		if (this.quizLocked) {
			if (this.quizSkipped && !this.quizChecked) return 'Étape passée : réponses verrouillées.';
			return this.quizPassed
				? 'Mini-quiz réussi : vos réponses sont verrouillées.'
				: 'Réponses verrouillées.';
		}
		if (this.quizSkipped) return 'Étape passée : vous pouvez continuer ou vérifier vos réponses.';
		if (this.quizPassed) return 'Mini-quiz réussi : cliquez sur Suivant.';
		if (this.quizChecked) {
			return 'Certaines réponses sont incorrectes. Corrigez puis vérifiez à nouveau.';
		}
		return 'Répondez aux deux questions puis cliquez sur Vérifier.';
	}

	get currentHint(): string {
		if (this.step === 1) return this.step1Hint;
		if (this.step === 2) return this.step2Hint;
		return '';
	}

	isCorrect(question: QuizQuestion): boolean | undefined {
		if (!this.quizChecked) return undefined;
		const answer = this.quizAnswers[question.id];
		return answer !== undefined && answer === question.correct;
	}

	selectNote(note: NoteId) {
		this.selectedNote = note;
		if (!this.playedNotes.includes(note)) this.playedNotes.push(note);
		playSine(NOTE_BY_ID[note].frequency);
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
		this.quizAnswers = { ...this.quizAnswers, [questionId]: option };
		this.quizChecked = false;
		this.quizPassed = false;
	}

	verifyQuiz() {
		if (this.quizLocked || this.finished) return;
		this.quizChecked = true;
		this.quizPassed = this.quizAllCorrect;
	}

	requestSkip() {
		if (this.finished) return;
		this.confirmSkipOpen = true;
	}

	cancelSkip() {
		this.confirmSkipOpen = false;
	}

	confirmSkip() {
		this.confirmSkipOpen = false;
		if (this.step === 1) this.step1Skipped = true;
		else if (this.step === 2) this.quizSkipped = true;
	}

	next() {
		if (this.step === 1 && this.step1Gate) {
			this.step = 2;
			return;
		}
		if (this.step === 2 && this.quizGate) {
			this.quizLocked = true;
			this.step = 3;
		}
	}

	previous() {
		if (this.finished || this.step === 1) return;
		this.step = (this.step - 1) as 1 | 2;
	}

	finish() {
		if (this.step !== 3) return;
		this.finished = true;
		this.helpOpen = false;
	}

	openHelp() {
		this.helpOpen = true;
	}

	closeHelp() {
		this.helpOpen = false;
	}

	toggleRepresentationLesson() {
		this.representationLessonCompleted = !this.representationLessonCompleted;
		if (this.representationLessonCompleted) this.helpOpen = false;
	}
}
