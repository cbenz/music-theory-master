import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import QuestionCard from './QuestionCard.svelte';
import {
	evaluateAnswer,
	generateQuestions,
	writtenRhythmDictationExpectedEvents,
	writtenRhythmDictationValues,
	type Question,
	type QuizQuestionState,
	type WrittenRhythmDictationEvent
} from '#lib/domain/index.ts';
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

function writtenRhythmQuestion(): Question {
	const [question] = generateQuestions(
		{
			id: 'tpl-test-written-rhythm-dictation',
			topicId: 'custom',
			generator: { kind: 'written-rhythm-dictation' },
			format: 'construct',
			perception: 'hear',
			production: 'play',
			difficulty: 'easy',
			representations: ['piano-roll'],
			answerControls: ['written-rhythm-dictation'],
			promptRepresentation: 'audio'
		},
		{ seed: 5, count: 1 }
	);
	if (!question) throw new Error('expected written rhythm dictation question');
	return question;
}

function unansweredState(question: Question): QuizQuestionState {
	return {
		questionId: question.id,
		answer: undefined,
		evaluation: evaluateAnswer(question, undefined),
		hintUsed: false,
		attempts: 0,
		incorrectAttempts: 0
	};
}

function wrongFirstAttemptState(question: Question, answer: unknown): QuizQuestionState {
	const evaluation = evaluateAnswer(question, answer);
	return {
		questionId: question.id,
		answer,
		evaluation,
		firstAnswer: answer,
		firstEvaluation: evaluation,
		hintUsed: false,
		attempts: 1,
		incorrectAttempts: evaluation.status === 'incorrect' ? 1 : 0
	};
}

function wrongEvents(expected: WrittenRhythmDictationEvent[]): WrittenRhythmDictationEvent[] {
	return expected.map((event, index) =>
		index === 1 ? { ...event, duration: event.duration === 1 ? 2 : 1 } : { ...event }
	);
}

function mockRect(element: Element, rect: { width: number; height?: number }) {
	element.getBoundingClientRect = () => ({
		left: 0,
		top: 0,
		width: rect.width,
		height: rect.height ?? 32,
		right: rect.width,
		bottom: rect.height ?? 32,
		x: 0,
		y: 0,
		toJSON: () => ({})
	});
}

function pointerEvent(type: string, init: { clientX: number; clientY: number }) {
	const event = new MouseEvent(type, {
		bubbles: true,
		cancelable: true,
		clientX: init.clientX,
		clientY: init.clientY,
		button: 0,
		buttons: 1
	});
	Object.defineProperty(event, 'pointerId', { value: 9 });
	Object.defineProperty(event, 'pointerType', { value: 'mouse' });
	return event;
}

function addExpectedValues(expected: WrittenRhythmDictationEvent[]) {
	return async () => {
		for (const event of expected.slice(1)) {
			const button =
				event.duration === 1
					? screen.getByTestId('quiz-written-rhythm-dictation-add-quarter')
					: screen.getByTestId('quiz-written-rhythm-dictation-add-half');
			await fireEvent.click(button);
		}
	};
}

async function unlockPrompt() {
	await fireEvent.click(screen.getByTestId('written-rhythm-dictation-play'));
	audio.completeLast();
	await waitFor(() =>
		expect(
			screen.getByTestId('quiz-written-rhythm-dictation-roll').getAttribute('data-disabled')
		).toBe('false')
	);
}

describe('Written rhythm dictation end-to-end', () => {
	it('replays the rhythm prompt in full with no per-value playback and gates the answer until first playback completes', async () => {
		const question = writtenRhythmQuestion();
		const values = writtenRhythmDictationValues(question);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		expect(screen.getByTestId('written-rhythm-dictation-prompt')).toBeTruthy();
		expect(screen.getByTestId('written-rhythm-dictation-play')).toBeTruthy();
		expect(screen.queryByTestId('written-rhythm-dictation-value-0')).toBeNull();
		expect(screen.queryByTestId('synchronized-representations')).toBeNull();
		expect(screen.getByTestId('quiz-audio-gate')).toBeTruthy();
		expect(
			screen.getByTestId('quiz-written-rhythm-dictation-roll').getAttribute('data-disabled')
		).toBe('true');

		await fireEvent.click(screen.getByTestId('written-rhythm-dictation-play'));
		expect(screen.getByTestId('written-rhythm-dictation-timbre')).toBeTruthy();
		expect(screen.getByTestId('written-rhythm-dictation-prompt').getAttribute('data-timbre')).toBe(
			'snare'
		);
		const calls = audio.calls.filter((call) => call.method === 'playRhythmPattern');
		expect(calls).toHaveLength(1);
		expect(calls[0]?.args[0]).toEqual(values);
		expect(calls[0]?.args[1]).toBe(80);
		expect(calls[0]?.args[2]).toEqual({ timbre: 'snare' });
		expect(
			screen.getByTestId('quiz-written-rhythm-dictation-roll').getAttribute('data-disabled')
		).toBe('true');

		await fireEvent.click(screen.getByTestId('written-rhythm-dictation-play'));
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(2);
		audio.completeLast();
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-written-rhythm-dictation-roll').getAttribute('data-disabled')
			).toBe('false')
		);
		expect(screen.queryByTestId('quiz-audio-gate')).toBeNull();

		await fireEvent.click(screen.getByTestId('written-rhythm-dictation-play'));
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(3);
	});

	it('renders the first value readonly on a rhythm piano roll in beats and lets the learner add quarter and half values', async () => {
		const question = writtenRhythmQuestion();
		const expected = writtenRhythmDictationExpectedEvents(question);
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer
		});
		await unlockPrompt();

		const roll = screen.getByTestId('quiz-written-rhythm-dictation-roll');
		expect(roll.getAttribute('data-mode')).toBe('rhythm');
		expect(
			roll.querySelector('[data-testid="quiz-written-rhythm-dictation-roll-ruler"]')
		).toBeTruthy();
		expect(screen.queryByTestId('quiz-written-rhythm-dictation-roll-barline')).toBeNull();

		const firstCell = screen.getByTestId('quiz-written-rhythm-dictation-cell-given-first');
		expect(firstCell.getAttribute('data-start')).toBe('0');
		expect(firstCell.getAttribute('data-duration')).toBe(String(expected[0].duration));
		expect(firstCell.getAttribute('data-readonly')).toBe('true');
		expect(
			screen.queryByTestId('quiz-written-rhythm-dictation-cell-given-first-resize-left')
		).toBeNull();
		expect(
			screen.queryByTestId('quiz-written-rhythm-dictation-cell-given-first-resize-right')
		).toBeNull();
		expect(
			screen.getByTestId<HTMLButtonElement>('quiz-written-rhythm-dictation-validate').disabled
		).toBe(true);

		await addExpectedValues(expected)();
		for (const [index, event] of expected.slice(1).entries()) {
			const cell = screen.getByTestId(`quiz-written-rhythm-dictation-cell-value-${index + 1}`);
			expect(cell.getAttribute('data-start')).toBe(String(event.start));
			expect(cell.getAttribute('data-duration')).toBe(String(event.duration));
		}
		expect(
			screen.getByTestId<HTMLButtonElement>('quiz-written-rhythm-dictation-validate').disabled
		).toBe(false);
		expect(
			screen.getByTestId<HTMLButtonElement>('quiz-written-rhythm-dictation-add-quarter').disabled
		).toBe(true);
		expect(
			screen.getByTestId<HTMLButtonElement>('quiz-written-rhythm-dictation-add-half').disabled
		).toBe(true);

		await fireEvent.click(screen.getByTestId('quiz-written-rhythm-dictation-validate'));
		expect(onAnswer).toHaveBeenCalledWith(expected);
		expect(evaluateAnswer(question, onAnswer.mock.calls[0]?.[0]).status).toBe('correct');

		const lastValueIndex = expected.length - 1;
		const added = screen.getByTestId(`quiz-written-rhythm-dictation-cell-value-${lastValueIndex}`);
		await fireEvent.click(added);
		await fireEvent.click(screen.getByTestId('quiz-written-rhythm-dictation-roll-delete'));
		await waitFor(() =>
			expect(
				screen.queryByTestId(`quiz-written-rhythm-dictation-cell-value-${lastValueIndex}`)
			).toBeNull()
		);
		expect(screen.getByTestId('quiz-written-rhythm-dictation-cell-given-first')).toBeTruthy();

		await fireEvent.click(screen.getByTestId('quiz-written-rhythm-dictation-cell-given-first'));
		expect(screen.queryByTestId('quiz-written-rhythm-dictation-roll-delete')).toBeNull();
	});

	it('edits durations from the quarter/half palette and fills gaps after deleting a value', async () => {
		const question = writtenRhythmQuestion();
		const expected = writtenRhythmDictationExpectedEvents(question);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		await unlockPrompt();

		await fireEvent.click(screen.getByTestId('quiz-written-rhythm-dictation-add-quarter'));
		const firstAdded = screen.getByTestId('quiz-written-rhythm-dictation-cell-value-1');
		expect(firstAdded.getAttribute('data-duration')).toBe('1');
		expect(
			screen.queryByTestId('quiz-written-rhythm-dictation-cell-given-first-resize-right')
		).toBeNull();
		expect(
			screen.getByTestId('quiz-written-rhythm-dictation-cell-value-1-resize-right')
		).toBeTruthy();
		await fireEvent.click(firstAdded);
		await fireEvent.click(screen.getByTestId('quiz-written-rhythm-dictation-duration-half'));
		await waitFor(() =>
			expect(
				screen
					.getByTestId('quiz-written-rhythm-dictation-cell-value-1')
					.getAttribute('data-duration')
			).toBe('2')
		);
		await fireEvent.click(screen.getByTestId('quiz-written-rhythm-dictation-duration-quarter'));
		await waitFor(() =>
			expect(
				screen
					.getByTestId('quiz-written-rhythm-dictation-cell-value-1')
					.getAttribute('data-duration')
			).toBe('1')
		);

		const firstStart = expected[0]?.duration ?? 1;
		await fireEvent.click(screen.getByTestId('quiz-written-rhythm-dictation-add-quarter'));
		const second = screen.getByTestId('quiz-written-rhythm-dictation-cell-value-2');
		const secondStart = second.getAttribute('data-start');
		expect(Number(secondStart)).toBe(firstStart + 1);
		await fireEvent.click(second);
		await fireEvent.click(screen.getByTestId('quiz-written-rhythm-dictation-roll-delete'));
		await waitFor(() =>
			expect(screen.queryByTestId('quiz-written-rhythm-dictation-cell-value-2')).toBeNull()
		);
		await fireEvent.click(screen.getByTestId('quiz-written-rhythm-dictation-add-quarter'));
		const refilled = screen.getByTestId('quiz-written-rhythm-dictation-cell-value-2');
		expect(refilled.getAttribute('data-start')).toBe(String(firstStart + 1));
	});

	it('creates a rhythm value on a plain click in the dictation roll', async () => {
		const question = writtenRhythmQuestion();
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		await unlockPrompt();

		const roll = screen.getByTestId('quiz-written-rhythm-dictation-roll');
		const totalBeats = Number(roll.getAttribute('data-duration'));
		expect(roll.getAttribute('data-create-on-plain-click')).toBe('true');
		const lane = screen.getByTestId('quiz-written-rhythm-dictation-roll-lane-rhythm');
		mockRect(lane, { width: 400 });
		const clientX = ((totalBeats - 0.5) / totalBeats) * 400;
		lane.dispatchEvent(pointerEvent('pointerdown', { clientX, clientY: 10 }));
		window.dispatchEvent(pointerEvent('pointerup', { clientX, clientY: 10 }));
		await waitFor(() =>
			expect(screen.getByTestId('quiz-written-rhythm-dictation-cell-value-1')).toBeTruthy()
		);
		const created = screen.getByTestId('quiz-written-rhythm-dictation-cell-value-1');
		expect(Number(created.getAttribute('data-start'))).toBe(totalBeats - 1);
	});

	it('replays the current answer as a rhythm player', async () => {
		const question = writtenRhythmQuestion();
		const expected = writtenRhythmDictationExpectedEvents(question);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		await unlockPrompt();
		await addExpectedValues(expected)();

		expect(screen.getByTestId('quiz-written-rhythm-dictation-answer-replay-label')).toBeTruthy();
		await fireEvent.change(screen.getByTestId('written-rhythm-dictation-timbre'), {
			target: { value: 'hat' }
		});
		await fireEvent.click(screen.getByTestId('quiz-written-rhythm-dictation-answer-replay-play'));
		const calls = audio.calls.filter((call) => call.method === 'playRhythmPattern');
		const last = calls[calls.length - 1];
		expect(last?.args[0]).toEqual(writtenRhythmDictationValues(question));
		expect(last?.args[2]).toEqual({ timbre: 'hat' });
	});

	it('shows the expected rhythm read-only after a wrong first attempt and keeps retry possible', async () => {
		const question = writtenRhythmQuestion();
		const expected = writtenRhythmDictationExpectedEvents(question);
		const wrong = wrongEvents(expected);
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: wrongFirstAttemptState(question, wrong),
			noteNaming: 'letters',
			onAnswer
		});

		const correction = screen.getByTestId('quiz-written-rhythm-dictation-correction');
		expect(correction.textContent).toContain('Expected rhythm');
		expect(screen.queryByTestId('quiz-written-rhythm-dictation-correction-roll')).toBeNull();

		const roll = screen.getByTestId('quiz-written-rhythm-dictation-roll');
		expect(roll.getAttribute('data-editable')).toBe('true');
		const feedbackEvents = roll.querySelectorAll('[data-feedback-event="true"]');
		expect(feedbackEvents).toHaveLength(expected.length);
		for (const [index, event] of Array.from(feedbackEvents).entries()) {
			expect(event.getAttribute('data-start')).toBe(String(expected[index]?.start));
			expect(event.getAttribute('data-duration')).toBe(String(expected[index]?.duration));
		}
		const validate = screen.getByTestId<HTMLButtonElement>(
			'quiz-written-rhythm-dictation-validate'
		);
		expect(validate.disabled).toBe(false);
		await fireEvent.click(validate);
		expect(onAnswer).toHaveBeenCalledTimes(1);
		expect(onAnswer.mock.calls[0]?.[0]).toEqual(wrong);
	});
});
