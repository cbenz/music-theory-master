import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import QuestionCard from './QuestionCard.svelte';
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

function audioOnlyQuestion(): Question {
	return {
		id: 'q-audio',
		topicId: 'note-names',
		layer: 'cultural',
		perception: 'hear',
		production: 'name',
		format: 'identify',
		statement: { text: 'Name the notes you hear.' },
		expectedAnswer: { type: 'note', value: { name: 'C', accidental: 0 } },
		representations: ['audio'],
		parameters: {
			kind: 'note',
			allowAccidentals: false,
			allowNatural: true,
			promptNotes: ['C4', 'E4']
		}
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
		await fireEvent.click(screen.getByTestId('chord-quality-major'));
		expect(onAnswer).toHaveBeenLastCalledWith({
			root: { name: 'B', accidental: 0 },
			quality: 'major'
		});
	});

	it('shows the readable type label and highlights the expected answer buttons after a wrong quiz attempt', () => {
		const question = {
			...noteQuestion(),
			typeLabel: {
				object: 'note' as const,
				perception: 'read' as const,
				production: 'name' as const,
				format: 'identify' as const
			}
		};
		render(QuestionCard, {
			question,
			questionState: stateFor(question, { name: 'G', accidental: 1 }),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		expect(screen.getByTestId('question-type-label').textContent).toContain('Note');
		const feedback = screen.getByTestId('quiz-feedback');
		expect(feedback.getAttribute('data-correct')).toBe('false');
		expect(feedback.textContent).toContain('Not quite.');
		expect(feedback.textContent).not.toMatch(/try again/i);
		expect(screen.queryByTestId('quiz-feedback-expected')).toBeNull();
		expect(screen.getByTestId('note-note-F').className).toContain('border-emerald-600');
		expect(screen.getByTestId('note-note-G').className).toContain('border-red-600');
		expect(screen.getByTestId('accidental-note-sharp').className).toContain('border-emerald-600');
	});

	it('keeps the retry wording and expected answer in the tutorial mini-quiz', () => {
		const question = noteQuestion();
		render(QuestionCard, {
			question,
			questionState: stateFor(question, { name: 'G', accidental: 1 }),
			noteNaming: 'letters',
			mode: 'mini-quiz',
			onAnswer: vi.fn()
		});

		expect(screen.getByTestId('quiz-feedback').textContent).toContain('try again');
		expect(screen.getByTestId('quiz-feedback-expected').textContent).toContain('F♯');
	});

	it('gates audio-only answers until playback completes and exposes per-note buttons plus replay-all', async () => {
		const question = audioOnlyQuestion();
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});

		expect(screen.getByTestId('prompt-audio-note-0')).toBeTruthy();
		expect(screen.getByTestId('prompt-audio-note-1')).toBeTruthy();
		expect(screen.getByTestId('prompt-audio-play')).toBeTruthy();
		expect(screen.getByTestId<HTMLButtonElement>('note-note-C').disabled).toBe(true);

		// Playing a single note alone does not unlock the answer.
		await fireEvent.click(screen.getByTestId('prompt-audio-note-0'));
		audio.completeLast();
		await Promise.resolve();
		expect(screen.getByTestId<HTMLButtonElement>('note-note-C').disabled).toBe(true);

		// Replay-all completes and unlocks the answer control.
		await fireEvent.click(screen.getByTestId('prompt-audio-play'));
		expect(audio.pendingPlaybacks.length).toBeGreaterThan(0);
		audio.completeLast();
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('note-note-C').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('note-note-C'));
		expect(onAnswer).toHaveBeenCalledWith({ name: 'C', accidental: 0 });
	});

	it('uses the dedicated auditory comparison prompt and hides names until answered', async () => {
		const question: Question = {
			id: 'q-auditory-card',
			topicId: 'note-pitch',
			layer: 'cultural',
			perception: 'hear',
			production: 'designate',
			format: 'discriminate',
			statement: { messageKey: 'notes_note_pitch_quiz_auditory_prompt' },
			expectedAnswer: { type: 'auditory-comparison', value: 'first' },
			representations: ['audio'],
			parameters: {
				kind: 'auditory-comparison',
				firstNoteId: 'A4',
				secondNoteId: 'C4',
				options: [
					{ id: 'first', messageKey: 'quiz_answer_first' },
					{ id: 'second', messageKey: 'quiz_answer_second' },
					{ id: 'equal', messageKey: 'quiz_answer_equal' }
				]
			}
		};
		const onAnswer = vi.fn();
		const { rerender } = render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});

		expect(screen.getByTestId('auditory-comparison-prompt')).toBeTruthy();
		expect(screen.getByTestId('auditory-note-1').textContent).not.toContain('A4');
		expect(screen.queryByTestId('synchronized-representations')).toBeNull();

		await rerender({
			question,
			questionState: stateFor(question, 'first'),
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId('auditory-note-1').textContent).toContain('A4');
		expect(screen.getByTestId('auditory-note-2').textContent).toContain('C4');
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
