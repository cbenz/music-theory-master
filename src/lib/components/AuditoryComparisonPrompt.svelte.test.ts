import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AuditoryComparisonPrompt from './AuditoryComparisonPrompt.svelte';
import type { Question, QuizQuestionState } from '#lib/domain/index.ts';
import { evaluateAnswer } from '#lib/domain/index.ts';
import { configurePorts, resetPorts } from '#lib/audio/ports.ts';
import { createFakeAudioPort, createFakeClock, type FakeAudioPort } from '#lib/testing/ports.ts';

let audio: FakeAudioPort;

beforeEach(() => {
	audio = createFakeAudioPort();
	configurePorts({ audio, clock: createFakeClock(0) });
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

function comparisonQuestion(overrides: Partial<Question> = {}): Question {
	return {
		id: 'q-auditory',
		topicId: 'note-pitch',
		layer: 'cultural',
		perception: 'hear',
		production: 'designate',
		format: 'discriminate',
		statement: { messageKey: 'notes_note_pitch_quiz_auditory_prompt' },
		expectedAnswer: { type: 'auditory-comparison', value: 'second' },
		representations: ['audio'],
		parameters: {
			kind: 'auditory-comparison',
			firstNoteId: 'C4',
			secondNoteId: 'E4',
			options: [
				{ id: 'first', messageKey: 'quiz_answer_first' },
				{ id: 'second', messageKey: 'quiz_answer_second' },
				{ id: 'equal', messageKey: 'quiz_answer_equal' }
			]
		},
		...overrides
	};
}

describe('AuditoryComparisonPrompt', () => {
	it('hides note names, plays each note individually and plays both in sequence', async () => {
		const question = comparisonQuestion();
		const onAnswer = vi.fn();
		render(AuditoryComparisonPrompt, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});

		const firstButton = screen.getByTestId('auditory-note-1');
		const secondButton = screen.getByTestId('auditory-note-2');
		expect(firstButton.textContent).toContain('Note 1');
		expect(firstButton.textContent).not.toContain('C4');
		expect(secondButton.textContent).toContain('Note 2');
		expect(secondButton.textContent).not.toContain('E4');

		await fireEvent.click(firstButton);
		expect(audio.calls.at(-1)?.method).toBe('playNote');
		expect((audio.calls.at(-1)?.args[0] as { midi?: number }).midi).toBe(60);

		await fireEvent.click(secondButton);
		expect(audio.calls.at(-1)?.method).toBe('playNote');
		expect((audio.calls.at(-1)?.args[0] as { midi?: number }).midi).toBe(64);

		// Playing one note alone does not unlock the answers.
		expect(screen.getByTestId<HTMLButtonElement>('choice-first').disabled).toBe(true);

		await fireEvent.click(screen.getByTestId('auditory-play-both'));
		expect(audio.calls.at(-1)?.method).toBe('playPitchSequence');
		const sequence = audio.calls.at(-1)?.args[0] as Array<{ midi?: number }>;
		expect(sequence.map((note) => note.midi)).toEqual([60, 64]);

		audio.completeLast();
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('choice-first').disabled).toBe(false)
		);
		expect(screen.getByTestId<HTMLButtonElement>('choice-second').disabled).toBe(false);
		expect(screen.getByTestId<HTMLButtonElement>('choice-equal').disabled).toBe(false);

		await fireEvent.click(screen.getByTestId('choice-second'));
		expect(onAnswer).toHaveBeenCalledWith('second');
	});

	it('reveals both note names after answering and shows answer feedback', async () => {
		const question = comparisonQuestion();
		const { rerender } = render(AuditoryComparisonPrompt, {
			question,
			questionState: stateFor(question, 'second'),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		expect(screen.getByTestId('auditory-note-1').textContent).toContain('C4');
		expect(screen.getByTestId('auditory-note-1').textContent).not.toContain('Note 1');
		expect(screen.getByTestId('auditory-note-2').textContent).toContain('E4');
		expect(screen.getByTestId('quiz-feedback').getAttribute('data-correct')).toBe('true');
		expect(screen.getByTestId('choice-second').className).toContain('border-emerald-600');

		await rerender({
			question,
			questionState: stateFor(question, 'first'),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		expect(screen.getByTestId('auditory-note-1').textContent).toContain('C4');
		expect(screen.getByTestId('auditory-note-2').textContent).toContain('E4');
		expect(screen.getByTestId('quiz-feedback').getAttribute('data-correct')).toBe('false');
		expect(screen.getByTestId('choice-first').className).toContain('border-red-600');
		expect(screen.getByTestId('choice-second').className).toContain('border-emerald-600');
	});
});
