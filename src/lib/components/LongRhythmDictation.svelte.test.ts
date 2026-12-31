import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import QuestionCard from './QuestionCard.svelte';
import {
	LONG_RHYTHM_DICTATION_TEMPO,
	evaluateAnswer,
	generateQuestions,
	longRhythmDictationExpectedOnsets,
	longRhythmDictationSegments,
	longRhythmDictationValues,
	type Question,
	type QuizQuestionState
} from '#lib/domain/index.ts';
import { configurePorts, resetPorts } from '#lib/audio/ports.ts';
import {
	createFakeAudioPort,
	createFakeClock,
	type FakeAudioPort,
	type FakeClock
} from '#lib/testing/ports.ts';

let audio: FakeAudioPort;
let clock: FakeClock;

beforeEach(() => {
	audio = createFakeAudioPort({ autoComplete: false });
	clock = createFakeClock(0);
	configurePorts({ audio, clock });
});

afterEach(() => {
	resetPorts();
});

function longRhythmQuestion(seed = 2, difficulty: 'easy' | 'medium' | 'hard' = 'easy'): Question {
	const [question] = generateQuestions(
		{
			id: 'tpl-test-long-rhythm-dictation',
			topicId: 'custom',
			generator: { kind: 'long-rhythm-dictation' },
			format: 'construct',
			perception: 'hear',
			production: 'play',
			difficulty,
			representations: ['audio'],
			answerControls: ['long-rhythm-dictation'],
			promptRepresentation: 'audio',
			answerMode: 'tapped',
			timing: 'live'
		},
		{ seed, count: 1 }
	);
	if (!question) throw new Error('expected long rhythm dictation question');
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

const BEAT_MS = 60000 / LONG_RHYTHM_DICTATION_TEMPO;

async function unlockPrompt() {
	await fireEvent.click(screen.getByTestId('long-rhythm-dictation-play'));
	audio.completeLast();
	await waitFor(() =>
		expect(screen.getByTestId<HTMLButtonElement>('quiz-long-rhythm-dictation-start').disabled).toBe(
			false
		)
	);
	audio.calls.length = 0;
}

function staffLongRhythmQuestion(
	seed = 2,
	difficulty: 'easy' | 'medium' | 'hard' = 'easy',
	promptAudio = false
): Question {
	const [question] = generateQuestions(
		{
			id: `tpl-test-long-rhythm-dictation-staff-${promptAudio ? 'audio' : 'silent'}`,
			topicId: 'custom',
			generator: { kind: 'long-rhythm-dictation' },
			format: 'construct',
			perception: 'hear',
			production: 'play',
			difficulty,
			representations: ['staff'],
			answerControls: ['long-rhythm-dictation'],
			promptRepresentation: 'staff',
			promptAudio,
			answerMode: 'tapped',
			timing: 'live'
		},
		{ seed, count: 1 }
	);
	if (!question) throw new Error('expected long rhythm staff question');
	return question;
}

function memoryLongRhythmQuestion(
	promptRepresentation: 'audio' | 'staff' | 'piano-roll',
	seed = 4
): Question {
	const [question] = generateQuestions(
		{
			id: `tpl-test-long-rhythm-dictation-memory-${promptRepresentation}`,
			topicId: 'custom',
			generator: { kind: 'long-rhythm-dictation' },
			format: 'construct',
			perception: 'hear',
			production: 'play',
			difficulty: 'easy',
			representations: [promptRepresentation],
			answerControls: ['long-rhythm-dictation'],
			promptRepresentation,
			...(promptRepresentation === 'audio' ? {} : { promptAudio: true }),
			answerMode: 'tapped',
			timing: 'memory'
		},
		{ seed, count: 1 }
	);
	if (!question) throw new Error('expected long rhythm memory question');
	return question;
}

function hasInternalSegmentCrossing(question: Question): boolean {
	const object = question.generated?.object;
	if (!object || object.kind !== 'long-rhythm-dictation') return false;
	const capacity = object.measureCapacityBeats;
	return object.segments.some((segment) => {
		let cursor = segment.startBeat;
		return segment.values.some((value) => {
			const end = cursor + (value.value === 'half' ? 2 : 1);
			const crosses = Math.floor(cursor / capacity) !== Math.floor((end - 1e-9) / capacity);
			cursor = end;
			return crosses;
		});
	});
}

describe('Long segmented rhythm dictation staff live', () => {
	it('renders each segment on its own staff line with internal barlines and ties, silently by default', () => {
		let seed = 1;
		let question = staffLongRhythmQuestion(seed, 'medium');
		while (!hasInternalSegmentCrossing(question) && seed < 120) {
			seed += 1;
			question = staffLongRhythmQuestion(seed, 'medium');
		}
		expect(hasInternalSegmentCrossing(question)).toBe(true);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		const prompt = screen.getByTestId('long-rhythm-dictation-prompt');
		expect(prompt.getAttribute('data-prompt-representation')).toBe('staff');
		expect(prompt.getAttribute('data-prompt-audio')).toBe('false');
		expect(screen.queryByTestId('long-rhythm-dictation-play')).toBeNull();
		expect(screen.queryByTestId('quiz-audio-gate')).toBeNull();
		expect(screen.getByTestId<HTMLButtonElement>('quiz-long-rhythm-dictation-start').disabled).toBe(
			false
		);

		const staffPrompt = screen.getByTestId('long-rhythm-dictation-staff-prompt');
		expect(staffPrompt.getAttribute('data-mode')).toBe('rhythm');
		expect(staffPrompt.querySelectorAll('[data-staff-measure]')).toHaveLength(12);
		expect(screen.getAllByTestId(/^long-rhythm-dictation-staff-prompt-line-\d+$/).length).toBe(6);
		expect(staffPrompt.querySelectorAll('[data-staff-tie]').length).toBeGreaterThan(0);
		for (const line of screen.getAllByTestId(/^long-rhythm-dictation-staff-prompt-line-\d+$/)) {
			expect(line.querySelectorAll('[data-staff-measure]')).toHaveLength(2);
			expect(line.querySelectorAll('[data-staff-barline="internal"]').length).toBeGreaterThan(0);
		}

		expect(screen.getByTestId('quiz-long-rhythm-dictation-staff-feedback')).toBeTruthy();
		expect(screen.queryByTestId('quiz-long-rhythm-dictation-rule')).toBeNull();
		expect(screen.getAllByTestId(/^quiz-long-rhythm-dictation-staff-line-\d+$/)).toHaveLength(6);
		expect(screen.getByTestId('quiz-long-rhythm-dictation-target-0')).toBeTruthy();
	});

	it('plays optional audio on a staff prompt without gating the controls', async () => {
		const question = staffLongRhythmQuestion(4, 'easy', true);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		expect(
			screen.getByTestId('long-rhythm-dictation-prompt').getAttribute('data-prompt-audio')
		).toBe('true');
		expect(screen.queryByTestId('quiz-audio-gate')).toBeNull();
		expect(screen.getByTestId('long-rhythm-dictation-play')).toBeTruthy();
		await fireEvent.click(screen.getByTestId('long-rhythm-dictation-play'));
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(1);
	});

	it('runs one countdown with the playhead on the active line, resets to the next line and keeps previous lines with tap feedback', async () => {
		const question = staffLongRhythmQuestion(2, 'medium');
		const onsets = longRhythmDictationExpectedOnsets(question);
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer
		});

		await fireEvent.click(screen.getByTestId('quiz-long-rhythm-dictation-start'));
		const root = screen.getByTestId('quiz-long-rhythm-dictation-control');
		expect(root.getAttribute('data-playing')).toBe('true');
		expect(root.getAttribute('data-countdown')).toBe('4');
		expect(root.getAttribute('data-prompt-representation')).toBe('staff');
		expect(screen.getByTestId('quiz-long-rhythm-dictation-status').textContent).toContain(
			'Countdown'
		);
		expect(screen.queryByTestId('quiz-audio-gate')).toBeNull();

		clock.advance(3100);
		await waitFor(() =>
			expect(
				parseFloat(
					screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-phase') ??
						'-99'
				)
			).toBeGreaterThanOrEqual(0)
		);
		let currentPhase = parseFloat(
			screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-phase') ?? '0'
		);
		let playheadLineXBeforeBoundary = 0;
		let sawLaterLine = false;

		for (const [index, onset] of onsets.entries()) {
			const delta = onset - currentPhase;
			if (delta > 0) {
				clock.advance(delta * BEAT_MS);
				await waitFor(() =>
					expect(
						parseFloat(
							screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-phase') ??
								'-99'
						)
					).toBeGreaterThanOrEqual(onset - 0.05)
				);
				currentPhase = parseFloat(
					screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-phase') ?? '0'
				);
			}
			if (index === 0) {
				await fireEvent.click(screen.getByTestId('quiz-long-rhythm-dictation-pad'));
			} else {
				await fireEvent.keyDown(window, { key: 'j' });
			}
			await waitFor(() =>
				expect(screen.getAllByTestId(/^quiz-long-rhythm-dictation-tap-/).length).toBe(index + 1)
			);
			expect(screen.getByTestId('quiz-long-rhythm-dictation-target-0')).toBeTruthy();
			const activeSegment = Number(root.getAttribute('data-active-segment'));
			const playhead = screen.getByTestId('quiz-long-rhythm-dictation-playhead');
			if (index === 0) {
				expect(activeSegment).toBe(0);
				expect(
					playhead.closest('[data-testid="quiz-long-rhythm-dictation-staff-line-0"]')
				).toBeTruthy();
				playheadLineXBeforeBoundary = Number(playhead.getAttribute('x1'));
			}
			if (activeSegment > 0) {
				sawLaterLine = true;
				expect(
					screen.getByTestId(`quiz-long-rhythm-dictation-staff-line-${activeSegment}`)
				).toBeTruthy();
				const line0 = screen.getByTestId('quiz-long-rhythm-dictation-staff-line-0');
				expect(
					line0.querySelector('[data-testid="quiz-long-rhythm-dictation-tap-0"]')
				).toBeTruthy();
				expect(
					playhead.closest(`[data-testid="quiz-long-rhythm-dictation-staff-line-${activeSegment}"]`)
				).toBeTruthy();
				expect(Number(playhead.getAttribute('x1'))).toBeLessThan(playheadLineXBeforeBoundary);
				break;
			}
		}
		expect(sawLaterLine).toBe(true);
		expect(audio.calls.filter((call) => call.method === 'playMetronomeClick')).toHaveLength(4);
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(0);
	});

	it('shows measure results, score, correction and retry after a wrong staff first attempt', async () => {
		const question = staffLongRhythmQuestion(5, 'medium');
		const onsets = longRhythmDictationExpectedOnsets(question);
		const wrong = [...onsets];
		wrong[0] = (onsets[0] ?? 0) + 0.6;
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: wrongFirstAttemptState(question, wrong),
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId('quiz-long-rhythm-dictation-feedback')).toBeTruthy();
		const measureResults = screen.getAllByTestId(/^quiz-long-rhythm-dictation-measure-result-\d+$/);
		expect(measureResults).toHaveLength(12);
		expect(measureResults[0]?.getAttribute('data-correct')).toBe('false');
		expect(screen.getByTestId('quiz-long-rhythm-dictation-score').textContent).toContain('9.2');
		expect(screen.getByTestId('quiz-long-rhythm-dictation-correction')).toBeTruthy();
		const start = screen.getByTestId<HTMLButtonElement>('quiz-long-rhythm-dictation-start');
		expect(start.disabled).toBe(false);
		expect(start.textContent).toContain('Tap again');
		await fireEvent.click(start);
		expect(
			screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-playing')
		).toBe('true');
	});
});

describe('Long segmented rhythm dictation audio live', () => {
	it('replays the full audio prompt with and without metronome and gates the answer until first playback completes', async () => {
		const question = longRhythmQuestion();
		const values = longRhythmDictationValues(question);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		expect(screen.getByTestId('long-rhythm-dictation-prompt')).toBeTruthy();
		expect(screen.getByTestId('long-rhythm-dictation-play')).toBeTruthy();
		const metronome = screen.getByTestId('long-rhythm-dictation-metronome');
		expect(metronome.getAttribute('data-state')).toBe('checked');
		expect(screen.getByTestId('quiz-audio-gate')).toBeTruthy();
		expect(screen.getByTestId<HTMLButtonElement>('quiz-long-rhythm-dictation-start').disabled).toBe(
			true
		);

		await fireEvent.click(screen.getByTestId('long-rhythm-dictation-play'));
		let rhythmCalls = audio.calls.filter((call) => call.method === 'playRhythmPattern');
		expect(rhythmCalls).toHaveLength(1);
		expect(rhythmCalls[0]?.args[0]).toEqual(values);
		expect(rhythmCalls[0]?.args[1]).toBe(LONG_RHYTHM_DICTATION_TEMPO);
		expect(rhythmCalls[0]?.args[1]).toBe(80);
		expect(audio.calls.some((call) => call.method === 'playMetronomeClick')).toBe(true);
		const clicksAfterMetronomeOn = audio.calls.filter(
			(call) => call.method === 'playMetronomeClick'
		).length;
		expect(clock.pendingTimeouts).toBeGreaterThan(0);

		await fireEvent.click(screen.getByTestId('long-rhythm-dictation-metronome'));
		expect(metronome.getAttribute('data-state')).toBe('unchecked');
		await fireEvent.click(screen.getByTestId('long-rhythm-dictation-play'));
		rhythmCalls = audio.calls.filter((call) => call.method === 'playRhythmPattern');
		expect(rhythmCalls).toHaveLength(2);
		expect(audio.calls.filter((call) => call.method === 'playMetronomeClick').length).toBe(
			clicksAfterMetronomeOn
		);
		expect(screen.getByTestId<HTMLButtonElement>('quiz-long-rhythm-dictation-start').disabled).toBe(
			true
		);

		audio.completeAll();
		await waitFor(() =>
			expect(
				screen.getByTestId<HTMLButtonElement>('quiz-long-rhythm-dictation-start').disabled
			).toBe(false)
		);
		expect(screen.queryByTestId('quiz-audio-gate')).toBeNull();
		await fireEvent.click(screen.getByTestId('long-rhythm-dictation-play'));
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(3);
	});

	it('runs one countdown, continues tapping across segments and validates measure feedback', async () => {
		const question = longRhythmQuestion(2, 'easy');
		const onsets = longRhythmDictationExpectedOnsets(question);
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer
		});
		await unlockPrompt();

		await fireEvent.click(screen.getByTestId('quiz-long-rhythm-dictation-start'));
		const root = screen.getByTestId('quiz-long-rhythm-dictation-control');
		expect(root.getAttribute('data-playing')).toBe('true');
		expect(parseFloat(root.getAttribute('data-phase') ?? '0')).toBeCloseTo(-4, 1);
		expect(root.getAttribute('data-countdown')).toBe('4');
		expect(root.getAttribute('data-segment-count')).toBe('12');
		expect(screen.getByTestId('quiz-long-rhythm-dictation-status').textContent).toContain(
			'Countdown'
		);
		expect(screen.queryByTestId('quiz-long-rhythm-dictation-target-0')).toBeNull();
		expect(
			screen.getByTestId<HTMLButtonElement>('quiz-long-rhythm-dictation-validate').disabled
		).toBe(true);

		clock.advance(3100);
		await waitFor(() =>
			expect(
				parseFloat(
					screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-phase') ??
						'-99'
				)
			).toBeGreaterThanOrEqual(0)
		);
		const rhythmCalls = audio.calls.filter((call) => call.method === 'playRhythmPattern');
		expect(rhythmCalls).toHaveLength(1);
		const clicksBeforeSegments = audio.calls.filter(
			(call) => call.method === 'playMetronomeClick'
		).length;
		let currentPhase = parseFloat(
			screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-phase') ?? '0'
		);
		let sawLaterSegment = false;

		for (const [index, onset] of onsets.entries()) {
			const delta = onset - currentPhase;
			if (delta > 0) {
				clock.advance(delta * BEAT_MS);
				await waitFor(() =>
					expect(
						parseFloat(
							screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-phase') ??
								'-99'
						)
					).toBeGreaterThanOrEqual(onset - 0.05)
				);
				currentPhase = parseFloat(
					screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-phase') ?? '0'
				);
			}
			if (index === 0) {
				await fireEvent.click(screen.getByTestId('quiz-long-rhythm-dictation-pad'));
			} else {
				await fireEvent.keyDown(window, { key: 'j' });
			}
			await waitFor(() =>
				expect(screen.getAllByTestId(/^quiz-long-rhythm-dictation-tap-/).length).toBe(index + 1)
			);
			expect(screen.queryByTestId('quiz-long-rhythm-dictation-target-0')).toBeNull();
			if (
				Number(
					screen
						.getByTestId('quiz-long-rhythm-dictation-control')
						.getAttribute('data-active-segment')
				) > 0
			) {
				sawLaterSegment = true;
			}
			expect(audio.calls.filter((call) => call.method === 'playMetronomeClick').length).toBe(
				clicksBeforeSegments
			);
			expect(audio.calls.filter((call) => call.method === 'playRhythmPattern').length).toBe(1);
		}
		expect(sawLaterSegment).toBe(true);

		clock.advance(12000);
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-finished')
			).toBe('true')
		);
		await fireEvent.click(screen.getByTestId('quiz-long-rhythm-dictation-validate'));
		expect(onAnswer).toHaveBeenCalledTimes(1);
		const submitted = onAnswer.mock.calls[0]?.[0] as number[];
		expect(submitted).toHaveLength(onsets.length);
		expect(evaluateAnswer(question, submitted).status).toBe('correct');
	});

	it('shows measure results, score and correction after a partial first attempt and allows retry', async () => {
		const question = longRhythmQuestion(5, 'medium');
		const onsets = longRhythmDictationExpectedOnsets(question);
		const wrong = [...onsets];
		wrong[0] = (onsets[0] ?? 0) + 0.6;
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: wrongFirstAttemptState(question, wrong),
			noteNaming: 'letters',
			onAnswer
		});

		expect(screen.getByTestId('quiz-long-rhythm-dictation-target-0')).toBeTruthy();
		expect(screen.getAllByTestId(/^quiz-long-rhythm-dictation-target-\d+$/)).toHaveLength(
			onsets.length
		);
		const markers = screen.getAllByTestId(/^quiz-long-rhythm-dictation-tap-\d+$/);
		expect(markers).toHaveLength(onsets.length);
		expect(screen.getByTestId('quiz-long-rhythm-dictation-feedback')).toBeTruthy();
		const measureResults = screen.getAllByTestId(/^quiz-long-rhythm-dictation-measure-result-\d+$/);
		expect(measureResults).toHaveLength(12);
		expect(measureResults[0]?.getAttribute('data-correct')).toBe('false');
		expect(
			measureResults.filter((item) => item.getAttribute('data-correct') === 'true')
		).toHaveLength(11);
		expect(screen.getByTestId('quiz-long-rhythm-dictation-score').textContent).toContain('9.2');
		const correction = screen.getByTestId('quiz-long-rhythm-dictation-correction');
		expect(correction.textContent).toContain('Expected onsets');
		const start = screen.getByTestId<HTMLButtonElement>('quiz-long-rhythm-dictation-start');
		expect(start.disabled).toBe(false);
		expect(start.textContent).toContain('Tap again');
		await fireEvent.click(screen.getByTestId('long-rhythm-dictation-play'));
		expect(audio.calls.some((call) => call.method === 'playRhythmPattern')).toBe(true);
		await fireEvent.click(screen.getByTestId('quiz-long-rhythm-dictation-validate'));
		expect(onAnswer).toHaveBeenCalledTimes(1);
		expect(onAnswer.mock.calls[0]?.[0]).toHaveLength(wrong.length);
	});
});

describe('Long segmented rhythm dictation memory timing', () => {
	it('presents each audio segment, counts down, then taps from memory and cycles to the next segment', async () => {
		const question = memoryLongRhythmQuestion('audio', 3);
		const segments = longRhythmDictationSegments(question);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		await unlockPrompt();

		const control = screen.getByTestId('quiz-long-rhythm-dictation-control');
		expect(control.getAttribute('data-timing')).toBe('memory');
		expect(control.getAttribute('data-presenting')).toBe('false');
		expect(screen.getByTestId('long-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'false'
		);

		await fireEvent.click(screen.getByTestId('quiz-long-rhythm-dictation-start'));
		expect(control.getAttribute('data-presenting')).toBe('true');
		expect(screen.getByTestId('quiz-long-rhythm-dictation-status').textContent).toContain(
			'Listen and remember'
		);
		let rhythmCalls = audio.calls.filter((call) => call.method === 'playRhythmPattern');
		expect(rhythmCalls).toHaveLength(1);
		expect(rhythmCalls[0]?.args[0]).toEqual(segments[0]?.values);
		expect(rhythmCalls[0]?.args[1]).toBe(80);

		clock.advance(3010);
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-presenting')
			).toBe('false')
		);
		expect(
			screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-countdown')
		).not.toBe('0');
		expect(screen.getByTestId('long-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'true'
		);
		expect(screen.getByTestId('long-rhythm-dictation-prompt-hidden')).toBeTruthy();
		expect(screen.queryByTestId('long-rhythm-dictation-play')).toBeNull();
		expect(screen.queryByTestId('quiz-long-rhythm-dictation-target-0')).toBeNull();

		clock.advance(3010);
		await waitFor(() =>
			expect(
				parseFloat(
					screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-phase') ??
						'-99'
				)
			).toBeGreaterThanOrEqual(0)
		);
		await fireEvent.click(screen.getByTestId('quiz-long-rhythm-dictation-pad'));
		await waitFor(() =>
			expect(screen.getAllByTestId(/^quiz-long-rhythm-dictation-tap-/)).toHaveLength(1)
		);
		expect(screen.queryByTestId('quiz-long-rhythm-dictation-target-0')).toBeNull();
		expect(screen.getByTestId('long-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'true'
		);
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(1);

		clock.advance(3300);
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-presenting')
			).toBe('true')
		);
		expect(
			screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-active-segment')
		).toBe('1');
		rhythmCalls = audio.calls.filter((call) => call.method === 'playRhythmPattern');
		expect(rhythmCalls).toHaveLength(2);
		expect(rhythmCalls[1]?.args[0]).toEqual(segments[1]?.values);
		expect(screen.getByTestId('long-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'false'
		);
	});

	it('presents a staff segment with audio, hides it before the countdown, and shows the next segment', async () => {
		const question = memoryLongRhythmQuestion('staff', 5);
		const segments = longRhythmDictationSegments(question);
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer
		});

		expect(screen.getByTestId('long-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'false'
		);
		expect(screen.getByTestId('long-rhythm-dictation-staff-prompt-line-0')).toBeTruthy();
		expect(screen.queryByTestId('long-rhythm-dictation-staff-prompt-line-1')).toBeNull();
		expect(screen.getByTestId('long-rhythm-dictation-play')).toBeTruthy();
		expect(screen.queryByTestId('quiz-long-rhythm-dictation-target-0')).toBeNull();

		await fireEvent.click(screen.getByTestId('quiz-long-rhythm-dictation-start'));
		const control = screen.getByTestId('quiz-long-rhythm-dictation-control');
		expect(control.getAttribute('data-presenting')).toBe('true');
		expect(control.getAttribute('data-active-segment')).toBe('0');
		expect(screen.getByTestId('long-rhythm-dictation-staff-prompt-line-0')).toBeTruthy();
		let rhythmCalls = audio.calls.filter((call) => call.method === 'playRhythmPattern');
		expect(rhythmCalls).toHaveLength(1);
		expect(rhythmCalls[0]?.args[0]).toEqual(segments[0]?.values);

		clock.advance(3010);
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-presenting')
			).toBe('false')
		);
		expect(screen.getByTestId('long-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'true'
		);
		expect(screen.queryByTestId('long-rhythm-dictation-staff-prompt')).toBeNull();
		expect(screen.queryByTestId('long-rhythm-dictation-play')).toBeNull();
		expect(screen.queryByTestId('quiz-long-rhythm-dictation-staff-surface-0')).toBeNull();
		expect(screen.queryByTestId('quiz-long-rhythm-dictation-target-0')).toBeNull();
		expect(
			screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-countdown')
		).not.toBe('0');

		clock.advance(3010);
		await waitFor(() =>
			expect(
				parseFloat(
					screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-phase') ??
						'-99'
				)
			).toBeGreaterThanOrEqual(0)
		);
		await fireEvent.click(screen.getByTestId('quiz-long-rhythm-dictation-pad'));
		await waitFor(() =>
			expect(screen.getAllByTestId(/^quiz-long-rhythm-dictation-tap-/)).toHaveLength(1)
		);
		expect(screen.getByTestId('long-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'true'
		);
		expect(screen.queryByTestId('quiz-long-rhythm-dictation-target-0')).toBeNull();
		expect(screen.queryByTestId('quiz-long-rhythm-dictation-staff-surface-0')).toBeNull();

		clock.advance(3300);
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-presenting')
			).toBe('true')
		);
		expect(
			screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-active-segment')
		).toBe('1');
		expect(screen.getByTestId('long-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'false'
		);
		expect(screen.getByTestId('long-rhythm-dictation-staff-prompt-line-1')).toBeTruthy();
		expect(screen.queryByTestId('long-rhythm-dictation-staff-prompt-line-0')).toBeNull();
		rhythmCalls = audio.calls.filter((call) => call.method === 'playRhythmPattern');
		expect(rhythmCalls).toHaveLength(2);
		expect(rhythmCalls[1]?.args[0]).toEqual(segments[1]?.values);
	});

	it('keeps the playhead on the active line during a later segment countdown and early margin', async () => {
		const question = memoryLongRhythmQuestion('staff', 5);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		await fireEvent.click(screen.getByTestId('quiz-long-rhythm-dictation-start'));
		// Segment 0: presentation, countdown, tapping window, then segment 1 starts its own cycle.
		clock.advance(3010);
		clock.advance(3010);
		clock.advance(3300);
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-active-segment')
			).toBe('1')
		);
		expect(
			screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-presenting')
		).toBe('true');
		clock.advance(3010);
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-presenting')
			).toBe('false')
		);
		// Enter the early tolerance margin before segment 1's tapping window opens.
		const control = screen.getByTestId('quiz-long-rhythm-dictation-control');
		const phaseBefore = parseFloat(control.getAttribute('data-phase') ?? '0');
		const localBefore = phaseBefore - 4;
		clock.advance(Math.max(0, -0.1 - localBefore) * BEAT_MS);
		await waitFor(() => {
			const playhead = screen.getByTestId('quiz-long-rhythm-dictation-playhead');
			expect(
				playhead.closest('[data-testid="quiz-long-rhythm-dictation-staff-line-1"]')
			).toBeTruthy();
			expect(Number(playhead.getAttribute('data-local-phase'))).toBeLessThan(0);
			expect(Number(playhead.getAttribute('data-local-phase'))).toBeGreaterThanOrEqual(-0.25);
		});
	});

	it('hides a piano-roll memory prompt before the countdown and restores replay and correction after validation', async () => {
		const question = memoryLongRhythmQuestion('piano-roll', 6);
		const { unmount } = render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		expect(screen.getByTestId('long-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'false'
		);
		expect(screen.getByTestId('long-rhythm-dictation-piano-roll-prompt')).toBeTruthy();
		await fireEvent.click(screen.getByTestId('quiz-long-rhythm-dictation-start'));
		expect(
			screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-presenting')
		).toBe('true');
		clock.advance(3010);
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-long-rhythm-dictation-control').getAttribute('data-presenting')
			).toBe('false')
		);
		expect(screen.getByTestId('long-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'true'
		);
		expect(screen.queryByTestId('long-rhythm-dictation-piano-roll-prompt')).toBeNull();
		expect(screen.queryByTestId('quiz-long-rhythm-dictation-target-0')).toBeNull();
		unmount();

		const onsets = longRhythmDictationExpectedOnsets(question);
		const wrong = [...onsets];
		wrong[0] = (onsets[0] ?? 0) + 0.6;
		render(QuestionCard, {
			question,
			questionState: wrongFirstAttemptState(question, wrong),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		expect(screen.getByTestId('long-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'false'
		);
		expect(screen.getByTestId('long-rhythm-dictation-piano-roll-prompt')).toBeTruthy();
		expect(screen.getByTestId('long-rhythm-dictation-play')).toBeTruthy();
		expect(screen.getByTestId('quiz-long-rhythm-dictation-target-0')).toBeTruthy();
		expect(screen.getByTestId('quiz-long-rhythm-dictation-score').textContent).toContain('9.2');
		const start = screen.getByTestId<HTMLButtonElement>('quiz-long-rhythm-dictation-start');
		expect(start.textContent).toContain('Tap again');
	});
});
