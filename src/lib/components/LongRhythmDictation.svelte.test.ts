import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import QuestionCard from './QuestionCard.svelte';
import {
	LONG_RHYTHM_DICTATION_TEMPO,
	evaluateAnswer,
	generateQuestions,
	longRhythmDictationExpectedOnsets,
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
		expect(metronome.getAttribute('aria-pressed')).toBe('true');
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
		expect(metronome.getAttribute('aria-pressed')).toBe('false');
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
