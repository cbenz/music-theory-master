import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import QuestionCard from './QuestionCard.svelte';
import {
	evaluateAnswer,
	generateQuestions,
	noteDictationExpectedIds,
	noteDictationPitchesForPrompt,
	spelledNoteFromId,
	type Question,
	type QuizQuestionState
} from '#lib/domain/index.ts';
import { configurePorts, resetPorts } from '#lib/audio/ports.ts';
import { createFakeAudioPort, createFakeClock, type FakeAudioPort } from '#lib/testing/ports.ts';

let audio: FakeAudioPort;
let clock: ReturnType<typeof createFakeClock>;

beforeEach(() => {
	audio = createFakeAudioPort();
	clock = createFakeClock(0);
	configurePorts({ audio, clock });
});

afterEach(() => {
	resetPorts();
});

function noteDictationQuestion(): Question {
	const [question] = generateQuestions(
		{
			id: 'tpl-test-note-dictation',
			topicId: 'custom',
			generator: { kind: 'note-dictation', constraints: { beats: 4 } },
			format: 'construct',
			perception: 'hear',
			production: 'play',
			difficulty: 'easy',
			representations: ['piano-roll'],
			answerControls: ['note-dictation'],
			promptRepresentation: 'audio'
		},
		{ seed: 5, count: 1 }
	);
	if (!question) throw new Error('expected note dictation question');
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

function mockRect(
	element: Element,
	rect: { left?: number; top?: number; width: number; height?: number }
) {
	const left = rect.left ?? 0;
	const top = rect.top ?? 0;
	const height = rect.height ?? 32;
	element.getBoundingClientRect = () => ({
		left,
		top,
		width: rect.width,
		height,
		right: left + rect.width,
		bottom: top + height,
		x: left,
		y: top,
		toJSON: () => ({})
	});
}

function pointerEvent(type: string, init: { clientX: number; clientY: number; ctrlKey?: boolean }) {
	const event = new MouseEvent(type, {
		bubbles: true,
		cancelable: true,
		clientX: init.clientX,
		clientY: init.clientY,
		button: 0,
		buttons: 1,
		ctrlKey: init.ctrlKey ?? false
	});
	Object.defineProperty(event, 'pointerId', { value: 9 });
	Object.defineProperty(event, 'pointerType', { value: 'mouse' });
	return event;
}

async function unlockPrompt() {
	await fireEvent.click(screen.getByTestId('note-dictation-play'));
	audio.completeLast();
	await waitFor(() =>
		expect(screen.getByTestId('quiz-note-dictation-roll').getAttribute('data-disabled')).toBe(
			'false'
		)
	);
}

describe('Note dictation end-to-end', () => {
	it('replays the audio prompt in full without per-note buttons and gates the answer until first playback completes', async () => {
		const question = noteDictationQuestion();
		const expected = noteDictationExpectedIds(question);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		expect(screen.getByTestId('note-dictation-prompt')).toBeTruthy();
		expect(screen.getByTestId('note-dictation-play')).toBeTruthy();
		expect(screen.queryByTestId('prompt-audio-note-0')).toBeNull();
		expect(screen.queryByTestId('synchronized-representations')).toBeNull();
		expect(screen.getByTestId('quiz-audio-gate')).toBeTruthy();
		expect(screen.getByTestId('quiz-note-dictation-roll').getAttribute('data-disabled')).toBe(
			'true'
		);

		expect(screen.getByTestId('note-dictation-metronome').getAttribute('data-state')).toBe(
			'checked'
		);
		await fireEvent.click(screen.getByTestId('note-dictation-play'));
		expect(audio.calls.filter((call) => call.method === 'playTimedNotes')).toHaveLength(1);
		expect(audio.pendingPlaybacks).toHaveLength(1);
		const timedCall = audio.calls.find((call) => call.method === 'playTimedNotes');
		const events = timedCall?.args[0] as Array<{ pitch: { midi: number } }>;
		expect(events.map((event) => event.pitch.midi)).toEqual(
			noteDictationPitchesForPrompt(question).map((pitch) => pitch.midi)
		);
		expect(timedCall?.args[1]).toMatchObject({
			tempoBpm: 80,
			beats: expected.length,
			metronome: true
		});
		expect(screen.getByTestId('quiz-note-dictation-roll').getAttribute('data-disabled')).toBe(
			'true'
		);

		await fireEvent.click(screen.getByTestId('note-dictation-play'));
		expect(audio.calls.filter((call) => call.method === 'playTimedNotes')).toHaveLength(2);
		expect(audio.pendingPlaybacks).toHaveLength(1);
		expect(audio.calls.filter((call) => call.method === 'stop')).toHaveLength(1);
		audio.completeLast();
		await waitFor(() =>
			expect(screen.getByTestId('quiz-note-dictation-roll').getAttribute('data-disabled')).toBe(
				'false'
			)
		);
		expect(screen.queryByTestId('quiz-audio-gate')).toBeNull();

		await fireEvent.click(screen.getByTestId('note-dictation-play'));
		expect(audio.calls.filter((call) => call.method === 'playTimedNotes')).toHaveLength(3);
		await fireEvent.click(screen.getByTestId('note-dictation-metronome'));
		await fireEvent.click(screen.getByTestId('note-dictation-play'));
		const lastCall = audio.calls.filter((call) => call.method === 'playTimedNotes').at(-1);
		expect(lastCall?.args[1]).toMatchObject({ metronome: false });
	});

	it('renders the first note readonly, lets the learner add and remove notes, and keeps one-beat durations without resize', async () => {
		const question = noteDictationQuestion();
		const expected = noteDictationExpectedIds(question);
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer
		});
		await unlockPrompt();
		expect(screen.getByTestId('quiz-note-dictation-roll').getAttribute('data-duration')).toBe(
			String(question.parameters?.beats)
		);

		const firstCell = screen.getByTestId('quiz-note-dictation-cell-given-first');
		expect(firstCell.getAttribute('data-note-id')).toBe(expected[0]);
		expect(firstCell.getAttribute('data-readonly')).toBe('true');
		expect(firstCell.getAttribute('data-duration')).toBe('1');
		expect(screen.queryByTestId('quiz-note-dictation-cell-given-first-resize-left')).toBeNull();
		expect(screen.queryByTestId('quiz-note-dictation-cell-given-first-resize-right')).toBeNull();
		expect(screen.getByTestId<HTMLButtonElement>('quiz-note-dictation-validate').disabled).toBe(
			true
		);

		const lane = screen.getByTestId('quiz-note-dictation-roll-lane-E4');
		mockRect(lane, { width: 800, height: 32 });
		lane.dispatchEvent(pointerEvent('pointerdown', { clientX: 250, clientY: 10 }));
		window.dispatchEvent(pointerEvent('pointerup', { clientX: 250, clientY: 10 }));

		await waitFor(() =>
			expect(screen.getByTestId('quiz-note-dictation-cell-event-1')).toBeTruthy()
		);
		const added = screen.getByTestId('quiz-note-dictation-cell-event-1');
		expect(added.getAttribute('data-note-id')).toBe('E4');
		expect(added.getAttribute('data-duration')).toBe('1');
		expect(screen.queryByTestId('quiz-note-dictation-cell-event-1-resize-left')).toBeNull();
		expect(screen.queryByTestId('quiz-note-dictation-cell-event-1-resize-right')).toBeNull();

		await fireEvent.click(added);
		expect(
			audio.calls.some(
				(call) => call.method === 'playNote' && (call.args[0] as { midi?: number }).midi === 64
			)
		).toBe(true);
		await fireEvent.click(screen.getByTestId('quiz-note-dictation-roll-delete'));
		await waitFor(() =>
			expect(screen.queryByTestId('quiz-note-dictation-cell-event-1')).toBeNull()
		);
		expect(screen.getByTestId('quiz-note-dictation-cell-given-first')).toBeTruthy();

		lane.dispatchEvent(pointerEvent('pointerdown', { clientX: 350, clientY: 10, ctrlKey: true }));
		window.dispatchEvent(pointerEvent('pointerup', { clientX: 350, clientY: 10, ctrlKey: true }));
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('quiz-note-dictation-validate').disabled).toBe(
				false
			)
		);
		await fireEvent.click(screen.getByTestId('quiz-note-dictation-validate'));
		expect(onAnswer).toHaveBeenCalledWith([expected[0], 'E4']);

		await fireEvent.click(screen.getByTestId('quiz-note-dictation-cell-given-first'));
		expect(screen.queryByTestId('quiz-note-dictation-roll-delete')).toBeNull();
	});

	it('calibrates the answer piano roll to an explicit eight-beat question and creates notes on plain clicks', async () => {
		const [question] = generateQuestions(
			{
				id: 'tpl-test-note-dictation-eight',
				topicId: 'custom',
				generator: { kind: 'note-dictation', constraints: { beats: 8 } },
				format: 'construct',
				perception: 'hear',
				production: 'play',
				difficulty: 'medium',
				representations: ['piano-roll'],
				answerControls: ['note-dictation'],
				promptRepresentation: 'audio'
			},
			{ seed: 5, count: 1 }
		);
		if (!question) throw new Error('expected note dictation question');
		expect(noteDictationExpectedIds(question)).toHaveLength(8);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		await unlockPrompt();

		const roll = screen.getByTestId('quiz-note-dictation-roll');
		expect(roll.getAttribute('data-duration')).toBe('8');
		expect(roll.getAttribute('data-create-on-plain-click')).toBe('true');
		const lane = screen.getByTestId('quiz-note-dictation-roll-lane-E4');
		mockRect(lane, { width: 800, height: 32 });
		lane.dispatchEvent(pointerEvent('pointerdown', { clientX: 450, clientY: 10 }));
		window.dispatchEvent(pointerEvent('pointerup', { clientX: 450, clientY: 10 }));
		await waitFor(() =>
			expect(screen.getByTestId(/^quiz-note-dictation-cell-event-\d+$/)).toBeTruthy()
		);
	});

	it('shows the expected sequence read-only after a wrong first attempt and keeps retry possible', async () => {
		const question = noteDictationQuestion();
		const expected = noteDictationExpectedIds(question);
		const wrong = expected.map((id, index) =>
			index === expected.length - 1 ? (id === 'C4' ? 'D4' : 'C4') : id
		);
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: wrongFirstAttemptState(question, wrong),
			noteNaming: 'letters',
			onAnswer
		});

		const correction = screen.getByTestId('quiz-note-dictation-correction');
		expect(correction.textContent).toContain('Expected melody');
		expect(screen.queryByTestId('quiz-note-dictation-correction-roll')).toBeNull();

		const roll = screen.getByTestId('quiz-note-dictation-roll');
		expect(roll.getAttribute('data-editable')).toBe('true');
		const feedbackEvents = roll.querySelectorAll('[data-feedback-event="true"]');
		expect(feedbackEvents).toHaveLength(expected.length);
		const orderedFeedback = Array.from(feedbackEvents).sort(
			(left, right) =>
				Number(left.getAttribute('data-start')) - Number(right.getAttribute('data-start'))
		);
		expect(orderedFeedback.map((event) => event.getAttribute('data-note-id'))).toEqual(expected);
		const validate = screen.getByTestId<HTMLButtonElement>('quiz-note-dictation-validate');
		expect(validate.disabled).toBe(false);
		await fireEvent.click(validate);
		expect(onAnswer).toHaveBeenCalledTimes(1);
		const retried = onAnswer.mock.calls[0]?.[0] as string[];
		expect(retried).toHaveLength(wrong.length);
	});

	it('plays the written answer from the piano-roll toolbar with metronome, purple events and a moving playhead', async () => {
		const question = noteDictationQuestion();
		const beats = Number(question.parameters?.beats);
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer
		});
		await unlockPrompt();

		const roll = screen.getByTestId('quiz-note-dictation-roll');
		const play = screen.getByTestId('quiz-note-dictation-roll-play');
		expect(play.getAttribute('aria-label')).toBe('Play written notes');
		await fireEvent.click(play);

		const playbackCall = audio.calls.find((call) => call.method === 'playTimedNotes');
		expect(playbackCall).toBeTruthy();
		const events = playbackCall?.args[0] as Array<{
			pitch: { midi: number };
			startBeats: number;
			durationBeats: number;
		}>;
		expect(events.map((event) => event.startBeats)).toEqual([0, 1, 2, 3]);
		expect(playbackCall?.args[1]).toMatchObject({
			tempoBpm: 80,
			beats,
			metronome: true
		});
		expect(screen.getByTestId('quiz-note-dictation-roll-playhead')).toBeTruthy();

		clock.advance(400);
		await waitFor(() =>
			expect(screen.getByTestId('quiz-note-dictation-roll-playhead').style.left).not.toBe(
				'calc(0% - 1px)'
			)
		);
		expect(
			screen.getByTestId('quiz-note-dictation-cell-given-first').getAttribute('data-playing')
		).toBe('true');
		expect(roll.getAttribute('data-duration')).toBe(String(beats));

		await fireEvent.click(play);
		expect(audio.calls.some((call) => call.method === 'stop')).toBe(true);
	});

	it('replays the expected melody and the learner answer next to the incorrect feedback without overlap', async () => {
		const question = noteDictationQuestion();
		const expected = noteDictationExpectedIds(question);
		const wrong = expected.map((id, index) =>
			index === expected.length - 1 ? (id === 'C4' ? 'D4' : 'C4') : id
		);
		render(QuestionCard, {
			question,
			questionState: wrongFirstAttemptState(question, wrong),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		const feedback = screen.getByTestId('quiz-feedback');
		expect(feedback.getAttribute('data-correct')).toBe('false');
		const expectedButton = screen.getByTestId('quiz-note-dictation-replay-expected');
		const answerButton = screen.getByTestId('quiz-note-dictation-replay-answer');
		expect(feedback.contains(expectedButton)).toBe(true);
		expect(feedback.contains(answerButton)).toBe(true);

		await fireEvent.click(expectedButton);
		const expectedPitches = noteDictationPitchesForPrompt(question).map((pitch) => pitch.midi);
		const plays = audio.calls.filter((call) => call.method === 'playTimedNotes');
		expect(plays).toHaveLength(1);
		const expectedEvents = plays[0]?.args[0] as Array<{ pitch: { midi: number } }>;
		expect(expectedEvents.map((event) => event.pitch.midi)).toEqual(expectedPitches);
		expect(audio.pendingPlaybacks).toHaveLength(1);

		await fireEvent.click(answerButton);
		expect(audio.pendingPlaybacks).toHaveLength(1);
		expect(audio.calls.filter((call) => call.method === 'stop')).toHaveLength(1);
		const allPlays = audio.calls.filter((call) => call.method === 'playTimedNotes');
		expect(allPlays).toHaveLength(2);
		const answerMidis = (allPlays[1]?.args[0] as Array<{ pitch: { midi: number } }>).map(
			(event) => event.pitch.midi
		);
		expect(answerMidis).toEqual(wrong.map((id) => spelledNoteFromId(id)?.midi));
	});
});
