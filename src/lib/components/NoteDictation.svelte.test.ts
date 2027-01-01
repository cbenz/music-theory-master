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

function firstAttemptState(question: Question, answer: unknown): QuizQuestionState {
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
	it('replays the audio prompt in full without per-note buttons and keeps the answer editable before listening', async () => {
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
		expect(screen.getByTestId<HTMLButtonElement>('note-dictation-stop').disabled).toBe(true);
		expect(screen.queryByTestId('prompt-audio-note-0')).toBeNull();
		expect(screen.queryByTestId('synchronized-representations')).toBeNull();
		expect(screen.getByTestId('quiz-note-dictation-roll').getAttribute('data-disabled')).toBe(
			'false'
		);
		const rulerTicks = screen
			.getByTestId('quiz-note-dictation-roll')
			.querySelectorAll('[data-testid="quiz-note-dictation-roll-ruler-tick"]');
		expect(rulerTicks).toHaveLength(expected.length);
		expect(screen.getByTestId('quiz-note-dictation-roll-timeline').style.minWidth).toBe(
			`${expected.length * 48}px`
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
			'false'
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

		await fireEvent.click(screen.getByTestId('note-dictation-play'));
		expect(audio.calls.filter((call) => call.method === 'playTimedNotes')).toHaveLength(3);
		expect(screen.queryByTestId('note-dictation-metronome')).toBeNull();
	});

	it('stops prompt playback from the stop button and restarts cleanly on the next play', async () => {
		const question = noteDictationQuestion();
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		expect(screen.getByTestId<HTMLButtonElement>('note-dictation-stop').disabled).toBe(true);

		await fireEvent.click(screen.getByTestId('note-dictation-play'));
		expect(audio.pendingPlaybacks).toHaveLength(1);
		expect(screen.getByTestId<HTMLButtonElement>('note-dictation-stop').disabled).toBe(false);

		await fireEvent.click(screen.getByTestId('note-dictation-stop'));
		expect(audio.pendingPlaybacks).toHaveLength(0);
		expect(audio.calls.filter((call) => call.method === 'stop')).toHaveLength(1);
		expect(screen.getByTestId<HTMLButtonElement>('note-dictation-stop').disabled).toBe(true);

		await fireEvent.click(screen.getByTestId('note-dictation-play'));
		expect(audio.pendingPlaybacks).toHaveLength(1);
		await fireEvent.click(screen.getByTestId('note-dictation-play'));
		expect(audio.calls.filter((call) => call.method === 'stop')).toHaveLength(2);
		expect(audio.pendingPlaybacks).toHaveLength(1);
		expect(screen.getByTestId<HTMLButtonElement>('note-dictation-stop').disabled).toBe(false);
		audio.completeLast();
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('note-dictation-stop').disabled).toBe(true)
		);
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
		expect(screen.getByTestId('quiz-note-dictation-roll').getAttribute('data-disabled')).toBe(
			'false'
		);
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

	it('locks notes after a wrong attempt, marks wrong notes and the control red, and plays clicked answer and expected notes', async () => {
		const question = noteDictationQuestion();
		const expected = noteDictationExpectedIds(question);
		const wrong = expected.map((id, index) =>
			index === expected.length - 1 ? (id === 'C4' ? 'D4' : 'C4') : id
		);
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: firstAttemptState(question, wrong),
			noteNaming: 'letters',
			onAnswer
		});

		const correction = screen.getByTestId('quiz-note-dictation-correction');
		expect(correction.textContent).toContain('Expected melody');
		expect(screen.queryByTestId('quiz-note-dictation-correction-roll')).toBeNull();
		const control = screen.getByTestId('quiz-note-dictation-control');
		expect(control.getAttribute('data-incorrect')).toBe('true');
		expect(control.getAttribute('data-correct')).toBe('false');
		expect(control.className).toContain('bg-red-50/60');
		expect(control.className).toContain('dark:bg-red-950/30');

		const roll = screen.getByTestId('quiz-note-dictation-roll');
		expect(roll.getAttribute('data-editable')).toBe('false');
		const feedbackEvents = Array.from(roll.querySelectorAll('[data-feedback-event="true"]'));
		expect(feedbackEvents).toHaveLength(expected.length);
		for (const event of feedbackEvents) {
			expect(event.tagName).toBe('BUTTON');
			expect(event.className).toContain('border-dashed');
			expect(event.className).toContain('border-muted-foreground/60');
			expect(event.className).not.toContain('emerald');
		}
		const orderedFeedback = feedbackEvents.sort(
			(left, right) =>
				Number(left.getAttribute('data-start')) - Number(right.getAttribute('data-start'))
		);
		expect(orderedFeedback.map((event) => event.getAttribute('data-note-id'))).toEqual(expected);

		const wrongEvents = Array.from(roll.querySelectorAll('[data-incorrect="true"]'));
		expect(wrongEvents).toHaveLength(1);
		const wrongEvent = wrongEvents[0] as HTMLElement;
		expect(wrongEvent.getAttribute('data-note-id')).toBe(wrong.at(-1));
		expect(wrongEvent.className).toContain('border-red-600');

		const validate = screen.getByTestId<HTMLButtonElement>('quiz-note-dictation-validate');
		expect(validate.disabled).toBe(true);
		const lane = screen.getByTestId('quiz-note-dictation-roll-lane-E4');
		mockRect(lane, { width: 800, height: 32 });
		const eventCountBefore = roll.querySelectorAll('[data-event-id]').length;
		lane.dispatchEvent(pointerEvent('pointerdown', { clientX: 450, clientY: 10 }));
		window.dispatchEvent(pointerEvent('pointerup', { clientX: 450, clientY: 10 }));
		await waitFor(() =>
			expect(roll.querySelectorAll('[data-event-id]').length).toBe(eventCountBefore)
		);
		expect(onAnswer).not.toHaveBeenCalled();

		audio.calls.length = 0;
		await fireEvent.click(wrongEvent);
		expect(
			audio.calls.some(
				(call) =>
					call.method === 'playNote' &&
					(call.args[0] as { midi?: number }).midi === spelledNoteFromId(wrong.at(-1) ?? '')?.midi
			)
		).toBe(true);

		audio.calls.length = 0;
		await fireEvent.click(screen.getByTestId('quiz-note-dictation-cell-feedback-expected-0'));
		expect(
			audio.calls.some(
				(call) =>
					call.method === 'playNote' &&
					(call.args[0] as { midi?: number }).midi === spelledNoteFromId(expected[0] ?? '')?.midi
			)
		).toBe(true);
		expect(screen.queryByTestId('quiz-note-dictation-replay-expected')).toBeNull();
		expect(screen.queryByTestId('quiz-note-dictation-replay-answer')).toBeNull();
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
		const playhead = screen.getByTestId('quiz-note-dictation-roll-playhead');
		expect(playhead.className).toContain('bg-violet-600');
		expect(playhead.className).not.toContain('dashed');
		const initialPlayheadLeft = playhead.style.left;

		clock.advance(400);
		await waitFor(() =>
			expect(screen.getByTestId('quiz-note-dictation-roll-playhead').style.left).not.toBe(
				initialPlayheadLeft
			)
		);
		expect(
			screen.getByTestId('quiz-note-dictation-cell-given-first').getAttribute('data-playing')
		).toBe('true');
		expect(roll.getAttribute('data-duration')).toBe(String(beats));

		await fireEvent.click(play);
		expect(audio.calls.some((call) => call.method === 'stop')).toBe(true);
	});

	it('locks creation after a correct answer while still playing clicked notes', async () => {
		const question = noteDictationQuestion();
		const expected = noteDictationExpectedIds(question);
		render(QuestionCard, {
			question,
			questionState: firstAttemptState(question, expected),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		const roll = screen.getByTestId('quiz-note-dictation-roll');
		expect(roll.getAttribute('data-editable')).toBe('false');
		const control = screen.getByTestId('quiz-note-dictation-control');
		expect(control.getAttribute('data-incorrect')).toBe('false');
		expect(control.getAttribute('data-correct')).toBe('true');
		expect(control.className).toContain('bg-emerald-50/60');
		expect(control.className).toContain('dark:bg-emerald-950/30');
		expect(control.className).not.toContain('bg-red-50/60');
		expect(screen.queryByTestId('quiz-note-dictation-correction')).toBeNull();
		const lane = screen.getByTestId('quiz-note-dictation-roll-lane-E4');
		mockRect(lane, { width: 800, height: 32 });
		const eventCountBefore = roll.querySelectorAll('[data-event-id]').length;
		lane.dispatchEvent(pointerEvent('pointerdown', { clientX: 450, clientY: 10 }));
		window.dispatchEvent(pointerEvent('pointerup', { clientX: 450, clientY: 10 }));
		await waitFor(() =>
			expect(roll.querySelectorAll('[data-event-id]').length).toBe(eventCountBefore)
		);

		audio.calls.length = 0;
		await fireEvent.click(screen.getByTestId('quiz-note-dictation-cell-given-first'));
		expect(
			audio.calls.some(
				(call) =>
					call.method === 'playNote' &&
					(call.args[0] as { midi?: number }).midi === spelledNoteFromId(expected[0] ?? '')?.midi
			)
		).toBe(true);
	});

	it('replaces an existing answer note at the same beat and keeps the read-only first note in place', async () => {
		const question = noteDictationQuestion();
		const expected = noteDictationExpectedIds(question);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		const roll = screen.getByTestId('quiz-note-dictation-roll');
		const laneE4 = screen.getByTestId('quiz-note-dictation-roll-lane-E4');
		const laneF4 = screen.getByTestId('quiz-note-dictation-roll-lane-F4');
		const laneG4 = screen.getByTestId('quiz-note-dictation-roll-lane-G4');
		for (const lane of [laneE4, laneF4, laneG4]) mockRect(lane, { width: 800, height: 32 });
		const eventsAtStart = (start: string) =>
			Array.from(roll.querySelectorAll('[data-event-id]')).filter(
				(element) => element.getAttribute('data-start') === start
			);

		laneE4.dispatchEvent(pointerEvent('pointerdown', { clientX: 250, clientY: 10 }));
		window.dispatchEvent(pointerEvent('pointerup', { clientX: 250, clientY: 10 }));
		await waitFor(() => expect(eventsAtStart('1')).toHaveLength(1));
		expect(eventsAtStart('1')[0]?.getAttribute('data-note-id')).toBe('E4');

		laneF4.dispatchEvent(pointerEvent('pointerdown', { clientX: 250, clientY: 10 }));
		window.dispatchEvent(pointerEvent('pointerup', { clientX: 250, clientY: 10 }));
		await waitFor(() => expect(eventsAtStart('1')[0]?.getAttribute('data-note-id')).toBe('F4'));
		expect(eventsAtStart('1')).toHaveLength(1);
		expect(eventsAtStart('1')[0]?.getAttribute('data-selected')).toBe('true');

		const eventCountBeforeReadonlyClick = roll.querySelectorAll('[data-event-id]').length;
		const givenId = screen
			.getByTestId('quiz-note-dictation-cell-given-first')
			.getAttribute('data-note-id');
		expect(givenId).toBe(expected[0]);
		laneG4.dispatchEvent(pointerEvent('pointerdown', { clientX: 0, clientY: 10 }));
		window.dispatchEvent(pointerEvent('pointerup', { clientX: 0, clientY: 10 }));
		expect(roll.querySelectorAll('[data-event-id]')).toHaveLength(eventCountBeforeReadonlyClick);
		const given = screen.getByTestId('quiz-note-dictation-cell-given-first');
		expect(given.getAttribute('data-note-id')).toBe(expected[0]);
		expect(given.getAttribute('data-readonly')).toBe('true');
	});

	it('does not play answer notes while the prompt melody is playing and resumes after completion or stop', async () => {
		const question = noteDictationQuestion();
		const expected = noteDictationExpectedIds(question);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		const cell = () => screen.getByTestId('quiz-note-dictation-cell-given-first');
		const rowPlay = () => screen.getByTestId('quiz-note-dictation-roll-row-E4-play');
		const promptPlaybacks = () =>
			audio.pendingPlaybacks.filter((playback) => playback.method === 'playTimedNotes');

		await fireEvent.click(screen.getByTestId('note-dictation-play'));
		expect(promptPlaybacks()).toHaveLength(1);
		audio.calls.length = 0;
		await fireEvent.click(cell());
		await fireEvent.click(rowPlay());
		expect(audio.calls.some((call) => call.method === 'playNote')).toBe(false);
		expect(audio.calls.some((call) => call.method === 'stop')).toBe(false);
		expect(promptPlaybacks()).toHaveLength(1);

		await fireEvent.click(screen.getByTestId('note-dictation-stop'));
		expect(screen.getByTestId<HTMLButtonElement>('note-dictation-stop').disabled).toBe(true);
		audio.calls.length = 0;
		await fireEvent.click(cell());
		expect(
			audio.calls.some(
				(call) =>
					call.method === 'playNote' &&
					(call.args[0] as { midi?: number }).midi === spelledNoteFromId(expected[0] ?? '')?.midi
			)
		).toBe(true);

		audio.calls.length = 0;
		await fireEvent.click(screen.getByTestId('note-dictation-play'));
		expect(promptPlaybacks()).toHaveLength(1);
		await fireEvent.click(cell());
		await fireEvent.click(rowPlay());
		expect(audio.calls.some((call) => call.method === 'playNote')).toBe(false);
		expect(promptPlaybacks()).toHaveLength(1);

		audio.completeLast();
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('note-dictation-stop').disabled).toBe(true)
		);
		audio.calls.length = 0;
		await fireEvent.click(cell());
		expect(
			audio.calls.some(
				(call) =>
					call.method === 'playNote' &&
					(call.args[0] as { midi?: number }).midi === spelledNoteFromId(expected[0] ?? '')?.midi
			)
		).toBe(true);
		audio.calls.length = 0;
		await fireEvent.click(rowPlay());
		expect(
			audio.calls.some(
				(call) =>
					call.method === 'playNote' &&
					(call.args[0] as { midi?: number }).midi === spelledNoteFromId('E4')?.midi
			)
		).toBe(true);
	});
});
