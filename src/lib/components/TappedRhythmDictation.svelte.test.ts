import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import QuestionCard from './QuestionCard.svelte';
import {
	TAPPED_RHYTHM_DICTATION_TEMPO,
	evaluateAnswer,
	evaluateTappedRhythmDictation,
	generateQuestions,
	tappedRhythmDictationExpectedOnsets,
	tappedRhythmDictationValues,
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

function tappedRhythmQuestion(): Question {
	const [question] = generateQuestions(
		{
			id: 'tpl-test-tapped-rhythm-dictation',
			topicId: 'custom',
			generator: { kind: 'tapped-rhythm-dictation' },
			format: 'construct',
			perception: 'hear',
			production: 'play',
			difficulty: 'easy',
			representations: ['audio'],
			answerControls: ['tapped-rhythm-dictation'],
			promptRepresentation: 'audio',
			answerMode: 'tapped',
			timing: 'live'
		},
		{ seed: 5, count: 1 }
	);
	if (!question) throw new Error('expected tapped rhythm dictation question');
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

const BEAT_MS = 60000 / TAPPED_RHYTHM_DICTATION_TEMPO;

async function unlockPrompt() {
	await fireEvent.click(screen.getByTestId('tapped-rhythm-dictation-play'));
	audio.completeLast();
	await waitFor(() =>
		expect(
			screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-start').disabled
		).toBe(false)
	);
	audio.calls.length = 0;
}

async function advanceToPhase(phase: number) {
	await waitFor(() => {
		const root = screen.getByTestId('quiz-tapped-rhythm-dictation-control');
		expect(parseFloat(root.getAttribute('data-phase') ?? '-99')).toBeGreaterThanOrEqual(phase);
	});
}

describe('Tapped rhythm dictation audio live', () => {
	it('replays the audio prompt with and without metronome and gates the answer until first playback completes', async () => {
		const question = tappedRhythmQuestion();
		const values = tappedRhythmDictationValues(question);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		expect(screen.getByTestId('tapped-rhythm-dictation-prompt')).toBeTruthy();
		expect(screen.getByTestId('tapped-rhythm-dictation-play')).toBeTruthy();
		const metronome = screen.getByTestId('tapped-rhythm-dictation-metronome');
		expect(metronome.getAttribute('aria-pressed')).toBe('true');
		expect(screen.queryByTestId('synchronized-representations')).toBeNull();
		expect(screen.getByTestId('quiz-audio-gate')).toBeTruthy();
		expect(
			screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-start').disabled
		).toBe(true);

		await fireEvent.click(screen.getByTestId('tapped-rhythm-dictation-play'));
		let rhythmCalls = audio.calls.filter((call) => call.method === 'playRhythmPattern');
		expect(rhythmCalls).toHaveLength(1);
		expect(rhythmCalls[0]?.args[0]).toEqual(values);
		expect(rhythmCalls[0]?.args[1]).toBe(80);
		expect(audio.calls.some((call) => call.method === 'playMetronomeClick')).toBe(true);
		expect(clock.pendingTimeouts).toBeGreaterThan(0);

		await fireEvent.click(screen.getByTestId('tapped-rhythm-dictation-metronome'));
		expect(metronome.getAttribute('aria-pressed')).toBe('false');
		const clickCalls = audio.calls.filter((call) => call.method === 'playMetronomeClick').length;
		await fireEvent.click(screen.getByTestId('tapped-rhythm-dictation-play'));
		rhythmCalls = audio.calls.filter((call) => call.method === 'playRhythmPattern');
		expect(rhythmCalls).toHaveLength(2);
		expect(audio.calls.filter((call) => call.method === 'playMetronomeClick').length).toBe(
			clickCalls
		);
		expect(
			screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-start').disabled
		).toBe(true);

		audio.completeAll();
		await waitFor(() =>
			expect(
				screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-start').disabled
			).toBe(false)
		);
		expect(screen.queryByTestId('quiz-audio-gate')).toBeNull();

		await fireEvent.click(screen.getByTestId('tapped-rhythm-dictation-play'));
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(3);
	});

	it('runs a four-beat countdown, moves the playhead, hides targets until validation and taps the onsets live', async () => {
		const question = tappedRhythmQuestion();
		const onsets = tappedRhythmDictationExpectedOnsets(question);
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer
		});
		await unlockPrompt();

		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-start'));
		const root = screen.getByTestId('quiz-tapped-rhythm-dictation-control');
		expect(root.getAttribute('data-playing')).toBe('true');
		expect(parseFloat(root.getAttribute('data-phase') ?? '0')).toBeCloseTo(-4, 1);
		expect(root.getAttribute('data-countdown')).toBe('4');
		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-status').textContent).toContain(
			'Countdown'
		);
		expect(screen.queryByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeNull();
		expect(
			screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-validate').disabled
		).toBe(true);

		clock.advance(3000);
		await advanceToPhase(-0.05);
		const playheadBefore = screen.getByTestId('quiz-tapped-rhythm-dictation-playhead');
		const xBefore = Number(playheadBefore.getAttribute('x1'));
		clock.advance(800);
		await waitFor(() => {
			const playhead = screen.getByTestId('quiz-tapped-rhythm-dictation-playhead');
			expect(Number(playhead.getAttribute('x1'))).toBeGreaterThan(xBefore);
		});
		expect(screen.queryByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeNull();
		expect(
			audio.calls.some(
				(call) =>
					call.method === 'playRhythmPattern' && call.args[1] === TAPPED_RHYTHM_DICTATION_TEMPO
			)
		).toBe(true);

		// Go back is impossible; tap the first onset from the current live phase then the rest by beat.
		const rootBeforeTaps = screen.getByTestId('quiz-tapped-rhythm-dictation-control');
		let currentPhase = parseFloat(rootBeforeTaps.getAttribute('data-phase') ?? '0');
		if (currentPhase > onsets[0]) {
			// The playhead check advanced past the first onset; restart the run for deterministic taps.
			await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-start'));
			await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-start'));
			clock.advance(3000);
			await advanceToPhase(-0.05);
			currentPhase = parseFloat(rootBeforeTaps.getAttribute('data-phase') ?? '0');
		}
		for (const [index, onset] of onsets.entries()) {
			const delta = onset - currentPhase;
			if (delta > 0) {
				clock.advance(delta * BEAT_MS);
				await waitFor(() => {
					const value = parseFloat(
						screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-phase') ??
							'-99'
					);
					expect(value).toBeGreaterThanOrEqual(onset - 0.05);
				});
				currentPhase = parseFloat(
					screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-phase') ??
						'0'
				);
			}
			if (index === 0) {
				await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-pad'));
			} else {
				await fireEvent.keyDown(window, { key: 'j' });
			}
			await waitFor(() =>
				expect(screen.getAllByTestId(/^quiz-tapped-rhythm-dictation-tap-/).length).toBe(index + 1)
			);
			expect(screen.queryByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeNull();
		}

		expect(screen.getAllByTestId(/^quiz-tapped-rhythm-dictation-tap-/).length).toBe(onsets.length);
		clock.advance(12000);
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-finished')
			).toBe('true')
		);
		clock.advance(1000);
		await waitFor(() =>
			expect(
				screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-validate').disabled
			).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-validate'));
		expect(onAnswer).toHaveBeenCalledTimes(1);
		const submitted = onAnswer.mock.calls[0]?.[0] as number[];
		expect(submitted).toHaveLength(onsets.length);
		expect(evaluateAnswer(question, submitted).status).toBe('correct');
	});

	it('shows target onsets and early/late/millisecond details after validation, with continuous tap colour', () => {
		const question = tappedRhythmQuestion();
		const onsets = tappedRhythmDictationExpectedOnsets(question);
		const taps = [
			...onsets.map((onset, index) => (index === 0 ? onset : index === 1 ? onset + 0.12 : onset)),
			onsets.at(-1)! + 0.6
		];
		const detail = evaluateTappedRhythmDictation(question, taps);
		expect(detail.attempts[1]?.status).toBe('late');
		const correction = evaluateAnswer(question, taps);
		expect(correction.status).toBe('incorrect');

		render(QuestionCard, {
			question,
			questionState: wrongFirstAttemptState(question, taps),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeTruthy();
		expect(screen.getAllByTestId(/^quiz-tapped-rhythm-dictation-target-\d+$/)).toHaveLength(
			onsets.length
		);
		const markers = screen.getAllByTestId(/^quiz-tapped-rhythm-dictation-tap-\d+$/);
		expect(markers).toHaveLength(onsets.length + 1);
		expect(markers.some((marker) => marker.getAttribute('data-extra') === 'true')).toBe(true);
		const precisionValues = markers.map((marker) => Number(marker.getAttribute('data-precision')));
		expect(Math.min(...precisionValues)).toBeLessThan(0.05);
		expect(Math.max(...precisionValues)).toBeGreaterThan(0.4);
		const fills = new Set(markers.map((marker) => marker.getAttribute('fill')));
		expect(fills.size).toBeGreaterThan(1);
		const lateMarker = markers.find((marker) => marker.getAttribute('data-status') === 'late');
		expect(lateMarker).toBeTruthy();
		expect(Number(lateMarker?.getAttribute('data-error-ms'))).toBeGreaterThan(0);

		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-status')).toBeTruthy();
		const feedback = screen.getByTestId('quiz-tapped-rhythm-dictation-feedback');
		expect(feedback.textContent).toContain('Tap precision');
		const detailLine = screen.getByTestId('quiz-tapped-rhythm-dictation-detail-1');
		expect(detailLine.textContent).toContain('late');
		expect(detailLine.textContent).toContain('ms');
		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-correction').textContent).toContain(
			'Expected onsets'
		);
	});

	it('shows a wrong first attempt correction, keeps replay available and allows retry', async () => {
		const question = tappedRhythmQuestion();
		const onsets = tappedRhythmDictationExpectedOnsets(question);
		const wrong = onsets.map((onset) => onset + 0.05);
		wrong[0] = onsets[0] + 0.6;
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: wrongFirstAttemptState(question, wrong),
			noteNaming: 'letters',
			onAnswer
		});

		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeTruthy();
		expect(screen.getAllByTestId(/^quiz-tapped-rhythm-dictation-extra-/).length).toBeGreaterThan(0);
		const correction = screen.getByTestId('quiz-tapped-rhythm-dictation-correction');
		expect(correction.textContent).toContain('Expected onsets');
		const start = screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-start');
		expect(start.disabled).toBe(false);
		expect(start.textContent).toContain('Tap again');
		const play = screen.getByTestId<HTMLButtonElement>('tapped-rhythm-dictation-play');
		expect(play.disabled).toBe(false);
		await fireEvent.click(play);
		expect(audio.calls.some((call) => call.method === 'playRhythmPattern')).toBe(true);
		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-validate'));
		expect(onAnswer).toHaveBeenCalledTimes(1);
		expect(onAnswer.mock.calls[0]?.[0]).toHaveLength(wrong.length);
	});
});
