import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import QuestionCard from './QuestionCard.svelte';
import type { Question, QuizQuestionState } from '#lib/domain/index.ts';
import { evaluateAnswer } from '#lib/domain/index.ts';
import { configurePorts, resetPorts } from '#lib/audio/ports.ts';
import { createFakeAudioPort, createFakeClock } from '#lib/testing/ports.ts';

beforeEach(() => {
	configurePorts({ audio: createFakeAudioPort(), clock: createFakeClock(0) });
});

afterEach(() => {
	resetPorts();
});

function stateFor(question: Question, answer: unknown): QuizQuestionState {
	const evaluation = evaluateAnswer(question, answer);
	return {
		questionId: question.id,
		answer,
		evaluation,
		hintUsed: false,
		attempts: evaluation.status === 'unanswered' ? 0 : 1,
		incorrectAttempts: evaluation.status === 'incorrect' ? 1 : 0
	};
}

function noteQuestion(overrides: Partial<Question> = {}): Question {
	return {
		id: 'q-note',
		topicId: 'note-names',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Name this note.' },
		expectedAnswer: { type: 'note', value: { name: 'F', accidental: 1 } },
		representations: ['keyboard'],
		parameters: {
			kind: 'note',
			allowAccidentals: true,
			allowNatural: true,
			accidentalDisplay: 'full'
		},
		hint: { text: 'The sharp sign raises the note.' },
		...overrides
	};
}

function chordQuestion(): Question {
	return {
		id: 'q-chord',
		topicId: 'chords',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Identify this chord.' },
		expectedAnswer: { type: 'chord', value: { root: 'Bb', quality: 'major' } },
		representations: ['keyboard'],
		parameters: { kind: 'chord', allowAccidentals: true, allowNatural: true }
	};
}

function numberQuestion(): Question {
	return {
		id: 'q-number',
		topicId: 'intervals',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'How many semitones?' },
		expectedAnswer: { type: 'number', value: 7 },
		representations: ['keyboard'],
		parameters: { kind: 'number', min: 0, max: 12 }
	};
}

describe('QuestionCard', () => {
	it('shows full accidental labels, keeps part scoring neutral and reports note answers', async () => {
		const question = noteQuestion();
		const onAnswer = vi.fn();
		const { rerender } = render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});

		expect(screen.getByTestId('accidental-note-flat').textContent).toBe('Flat');
		expect(screen.getByTestId('accidental-note-natural').textContent).toBe('Natural');
		expect(screen.getByTestId('accidental-note-sharp').textContent).toBe('Sharp');

		await fireEvent.click(screen.getByTestId('note-note-F'));
		expect(onAnswer).toHaveBeenLastCalledWith({ name: 'F' });

		await rerender({
			question,
			questionState: {
				...stateFor(question, { name: 'F', accidental: 0 }),
				hintUsed: true
			},
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId('hint-penalty')).toBeTruthy();
		await fireEvent.click(screen.getByTestId('accidental-note-sharp'));
		expect(onAnswer).toHaveBeenLastCalledWith({ name: 'F', accidental: 1 });
	});

	it('uses symbol accidental labels and combines root and quality for chord answers', async () => {
		const question = chordQuestion();
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: stateFor(question, { root: { name: 'B', accidental: 0 }, quality: 'minor' }),
			noteNaming: 'letters',
			onAnswer
		});

		expect(screen.getByTestId('accidental-chord-root-flat').textContent).toBe('♭');
		expect(screen.getByTestId('accidental-chord-root-sharp').textContent).toBe('♯');
		await fireEvent.click(screen.getByTestId('quality-major'));
		expect(onAnswer).toHaveBeenLastCalledWith({
			root: { name: 'B', accidental: 0 },
			quality: 'major'
		});
	});

	it('keeps non-frank number validation inside the response card', async () => {
		const question = numberQuestion();
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});

		const responseCard = screen.getByTestId('response-card');
		expect(responseCard.querySelector('[data-testid="quiz-validate"]')).toBeTruthy();
		await fireEvent.input(screen.getByTestId('quiz-number-input'), { target: { value: '7' } });
		await fireEvent.click(screen.getByTestId('quiz-validate'));
		expect(onAnswer).toHaveBeenCalledWith(7);
	});
});
