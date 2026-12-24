import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	generateQuizQuestions,
	getActivity,
	type ChoiceOption,
	type ConstructNotePayload,
	type IdentifyNotePayload,
	type QuizActivity
} from '#lib/domain/index.ts';
import { optionText, questionText, quizAnswerLabel } from './labels';

function getQuiz(id: string): QuizActivity {
	const activity = getActivity(contentCatalog, id);
	if (!activity || activity.kind !== 'quiz') throw new Error(`expected quiz ${id}`);
	return activity;
}

describe('note naming in displayed labels', () => {
	it('shows solfège note options and answers when solfège is selected', () => {
		const question = generateQuizQuestions(getQuiz('quiz-note-names-identify-1'), { seed: 3 })[0];
		const payload = question.statement.payload as IdentifyNotePayload;
		const option = payload.options.find((candidate) => candidate.id === 'C') as ChoiceOption;

		expect(optionText(question, option)).toBe('C');
		expect(optionText(question, option, { noteNaming: 'solfege' })).toBe('Do');
		expect(quizAnswerLabel('C', { noteNaming: 'solfege' })).toBe('Do');
		expect(quizAnswerLabel('F#4', { noteNaming: 'solfege' })).toBe('Fa♯4');
	});

	it('formats the construct-note target in the prompt', () => {
		const question = generateQuizQuestions(getQuiz('quiz-note-names-construct-1'), { seed: 7 })[0];
		const payload = question.statement.payload as ConstructNotePayload;
		expect(questionText(question, { noteNaming: 'letters' })).toContain(
			`${payload.target.name}${payload.target.octave}`
		);
		expect(questionText(question, { noteNaming: 'solfege' })).not.toContain(
			`${payload.target.name}${payload.target.octave}`
		);
		expect(questionText(question, { noteNaming: 'solfege' })).toMatch(/Do|Ré|Mi|Fa|Sol|La|Si/);
	});

	it('keeps chord answers in international letters even when solfège is selected', () => {
		const question = generateQuizQuestions(getQuiz('quiz-chords-identify-1'), { seed: 5 })[0];
		const answer = quizAnswerLabel(question.expectedAnswer.value, { noteNaming: 'solfege' });
		expect(answer).toMatch(/^[A-G][♯♭]? /);
		expect(answer).not.toContain('Do');
	});
});
