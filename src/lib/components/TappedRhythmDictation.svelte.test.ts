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
		expect(metronome.getAttribute('data-state')).toBe('checked');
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
		expect(metronome.getAttribute('data-state')).toBe('unchecked');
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

function visualTappedRhythmQuestion(
	promptRepresentation: 'staff' | 'piano-roll',
	promptAudio: boolean
): Question {
	const [question] = generateQuestions(
		{
			id: `tpl-test-tapped-rhythm-${promptRepresentation}-${promptAudio ? 'audio' : 'silent'}`,
			topicId: 'custom',
			generator: { kind: 'tapped-rhythm-dictation' },
			format: 'construct',
			perception: 'hear',
			production: 'play',
			difficulty: 'easy',
			representations: [promptRepresentation],
			answerControls: ['tapped-rhythm-dictation'],
			promptRepresentation,
			promptAudio,
			answerMode: 'tapped',
			timing: 'live'
		},
		{ seed: 5, count: 1 }
	);
	if (!question) throw new Error('expected tapped rhythm dictation question');
	return question;
}

describe('Tapped rhythm dictation visual prompts live', () => {
	it('renders a read-only rhythm staff prompt silently and aligns taps under the written notes', async () => {
		const question = visualTappedRhythmQuestion('staff', false);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		const promptStaff = screen.getByTestId('tapped-rhythm-dictation-staff-prompt');
		expect(promptStaff.getAttribute('data-mode')).toBe('rhythm');
		expect(promptStaff.getAttribute('data-editable')).toBe('false');
		expect(promptStaff.getAttribute('data-selectable')).toBe('false');
		expect(
			screen
				.getByTestId('tapped-rhythm-dictation-prompt')
				.getAttribute('data-prompt-representation')
		).toBe('staff');
		expect(
			screen.getByTestId('tapped-rhythm-dictation-prompt').getAttribute('data-prompt-audio')
		).toBe('false');
		expect(screen.queryByTestId('tapped-rhythm-dictation-play')).toBeNull();
		expect(screen.queryByTestId('quiz-audio-gate')).toBeNull();
		expect(
			screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-start').disabled
		).toBe(false);
		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeTruthy();

		const feedback = screen.getByTestId('quiz-tapped-rhythm-dictation-staff-feedback');
		expect(feedback.getAttribute('data-prompt-representation')).toBe('staff');
		const noteElement = feedback.querySelector<SVGElement>('[data-staff-note][data-note-x]');
		await waitFor(() => expect(noteElement?.getAttribute('data-note-x')).toBeTruthy());
		const noteX = Number(noteElement?.getAttribute('data-note-x'));
		await waitFor(() => {
			const target = screen.getByTestId('quiz-tapped-rhythm-dictation-target-0');
			expect(Number(target.getAttribute('x1'))).toBeCloseTo(noteX, 1);
		});

		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-start'));
		expect(
			screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-countdown')
		).toBe('4');
		clock.advance(3010);
		await waitFor(() =>
			expect(
				parseFloat(
					screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-phase') ??
						'-99'
				)
			).toBeGreaterThanOrEqual(0)
		);
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(0);
		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-pad'));
		await waitFor(() =>
			expect(screen.getAllByTestId(/^quiz-tapped-rhythm-dictation-tap-/)).toHaveLength(1)
		);
		const tap = screen.getByTestId('quiz-tapped-rhythm-dictation-tap-0');
		expect(Math.abs(Number(tap.getAttribute('cx')) - noteX)).toBeLessThan(10);
	});

	it('shows internal measure barlines on a multi-measure staff prompt', () => {
		const [question] = generateQuestions(
			{
				id: 'tpl-test-tapped-rhythm-staff-multi-measure',
				topicId: 'custom',
				generator: { kind: 'tapped-rhythm-dictation' },
				format: 'construct',
				perception: 'hear',
				production: 'play',
				difficulty: 'hard',
				representations: ['staff'],
				answerControls: ['tapped-rhythm-dictation'],
				promptRepresentation: 'staff',
				promptAudio: false,
				answerMode: 'tapped',
				timing: 'live'
			},
			{ seed: 5, count: 1 }
		);
		if (!question) throw new Error('expected tapped rhythm dictation question');
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		const prompt = screen.getByTestId('tapped-rhythm-dictation-staff-prompt');
		expect(prompt.querySelectorAll('[data-staff-measure]')).toHaveLength(2);
		expect(prompt.querySelectorAll('[data-staff-barline="internal"]')).toHaveLength(2);
	});

	it('aligns multi-measure hard staff feedback with the written prompt notes', async () => {
		const [question] = generateQuestions(
			{
				id: 'tpl-test-tapped-rhythm-staff-hard-feedback',
				topicId: 'custom',
				generator: { kind: 'tapped-rhythm-dictation' },
				format: 'construct',
				perception: 'hear',
				production: 'play',
				difficulty: 'hard',
				representations: ['staff'],
				answerControls: ['tapped-rhythm-dictation'],
				promptRepresentation: 'staff',
				promptAudio: false,
				answerMode: 'tapped',
				timing: 'live'
			},
			{ seed: 5, count: 1 }
		);
		if (!question) throw new Error('expected hard tapped rhythm dictation question');
		const onsets = tappedRhythmDictationExpectedOnsets(question);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		const feedback = screen.getByTestId('quiz-tapped-rhythm-dictation-staff-feedback');
		expect(feedback.querySelectorAll('[data-staff-measure]')).toHaveLength(2);
		expect(feedback.querySelectorAll('[data-staff-barline="internal"]').length).toBeGreaterThan(0);
		await waitFor(() => {
			for (let index = 0; index < onsets.length; index += 1) {
				const target = screen.getByTestId(`quiz-tapped-rhythm-dictation-target-${index}`);
				expect(target.getAttribute('data-note-x')).not.toBe('');
				expect(Number(target.getAttribute('x1'))).toBeCloseTo(
					Number(target.getAttribute('data-note-x')),
					0
				);
			}
		});
	});

	it('plays optional audio on a staff prompt without gating the answer controls', async () => {
		const question = visualTappedRhythmQuestion('staff', true);
		const values = tappedRhythmDictationValues(question);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		expect(
			screen.getByTestId('tapped-rhythm-dictation-prompt').getAttribute('data-prompt-audio')
		).toBe('true');
		expect(screen.getByTestId('tapped-rhythm-dictation-staff-prompt')).toBeTruthy();
		expect(screen.queryByTestId('quiz-audio-gate')).toBeNull();
		const start = screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-start');
		expect(start.disabled).toBe(false);
		await fireEvent.click(screen.getByTestId('tapped-rhythm-dictation-play'));
		const calls = audio.calls.filter((call) => call.method === 'playRhythmPattern');
		expect(calls).toHaveLength(1);
		expect(calls[0]?.args[0]).toEqual(values);
		expect(calls[0]?.args[1]).toBe(80);

		await fireEvent.click(start);
		clock.advance(3010);
		await waitFor(() =>
			expect(
				parseFloat(
					screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-phase') ??
						'-99'
				)
			).toBeGreaterThanOrEqual(0)
		);
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(2);
	});

	it('renders a read-only rhythm piano-roll prompt on one row without pitch and uses the time rule', async () => {
		const question = visualTappedRhythmQuestion('piano-roll', false);
		const values = tappedRhythmDictationValues(question);
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		const roll = screen.getByTestId('tapped-rhythm-dictation-piano-roll-prompt');
		expect(roll.getAttribute('data-mode')).toBe('rhythm');
		expect(screen.getByTestId('tapped-rhythm-dictation-piano-roll-prompt-row-rhythm')).toBeTruthy();
		expect(screen.queryByTestId('tapped-rhythm-dictation-piano-roll-prompt-row-C4')).toBeNull();
		expect(screen.getAllByTestId(/^tapped-rhythm-dictation-piano-roll-prompt-cell-/)).toHaveLength(
			values.length
		);
		expect(screen.queryByTestId('tapped-rhythm-dictation-play')).toBeNull();
		expect(screen.queryByTestId('quiz-audio-gate')).toBeNull();
		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-rule')).toBeTruthy();
		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeTruthy();
		expect(screen.queryByTestId('quiz-tapped-rhythm-dictation-staff-feedback')).toBeNull();

		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-start'));
		clock.advance(3010);
		await waitFor(() =>
			expect(
				parseFloat(
					screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-phase') ??
						'-99'
				)
			).toBeGreaterThanOrEqual(0)
		);
		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-pad'));
		await waitFor(() =>
			expect(screen.getAllByTestId(/^quiz-tapped-rhythm-dictation-tap-/)).toHaveLength(1)
		);
		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-rule')).toBeTruthy();
	});

	it('plays optional audio on a piano-roll prompt and can be shown silently', async () => {
		const silent = visualTappedRhythmQuestion('piano-roll', false);
		const { unmount } = render(QuestionCard, {
			question: silent,
			questionState: unansweredState(silent),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		expect(screen.queryByTestId('tapped-rhythm-dictation-play')).toBeNull();
		unmount();

		const audible = visualTappedRhythmQuestion('piano-roll', true);
		render(QuestionCard, {
			question: audible,
			questionState: unansweredState(audible),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		expect(screen.getByTestId('tapped-rhythm-dictation-play')).toBeTruthy();
		await fireEvent.click(screen.getByTestId('tapped-rhythm-dictation-play'));
		expect(audio.calls.some((call) => call.method === 'playRhythmPattern')).toBe(true);
		expect(screen.queryByTestId('quiz-audio-gate')).toBeNull();
	});

	it('keeps correction and retry available on visual prompts after a wrong first attempt', async () => {
		const question = visualTappedRhythmQuestion('staff', true);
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

		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-staff-feedback')).toBeTruthy();
		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeTruthy();
		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-correction').textContent).toContain(
			'Expected onsets'
		);
		const start = screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-start');
		expect(start.disabled).toBe(false);
		expect(start.textContent).toContain('Tap again');
		expect(screen.getByTestId<HTMLButtonElement>('tapped-rhythm-dictation-play').disabled).toBe(
			false
		);
		expect(screen.getAllByTestId(/^quiz-tapped-rhythm-dictation-tap-/)).toHaveLength(wrong.length);
		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-validate'));
		expect(onAnswer).toHaveBeenCalledTimes(1);
		expect(onAnswer.mock.calls[0]?.[0]).toHaveLength(wrong.length);
	});
});

function memoryTappedRhythmQuestion(
	promptRepresentation: 'audio' | 'staff' | 'piano-roll'
): Question {
	const [question] = generateQuestions(
		{
			id: `tpl-test-memory-${promptRepresentation}`,
			topicId: 'custom',
			generator: { kind: 'tapped-rhythm-dictation' },
			format: 'construct',
			perception: 'hear',
			production: 'play',
			difficulty: 'easy',
			representations: [promptRepresentation],
			answerControls: ['tapped-rhythm-dictation'],
			promptRepresentation,
			...(promptRepresentation === 'audio' ? {} : { promptAudio: true }),
			answerMode: 'tapped',
			timing: 'memory'
		},
		{ seed: 5, count: 1 }
	);
	if (!question) throw new Error('expected memory tapped rhythm dictation question');
	return question;
}

describe('Tapped rhythm dictation memory timing', () => {
	it('presents a staff prompt with audio, hides it before the countdown, taps from memory and hides targets until validation', async () => {
		const question = memoryTappedRhythmQuestion('staff');
		const values = tappedRhythmDictationValues(question);
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer
		});

		const prompt = screen.getByTestId('tapped-rhythm-dictation-prompt');
		expect(prompt.getAttribute('data-hidden')).toBe('false');
		expect(screen.getByTestId('tapped-rhythm-dictation-staff-prompt')).toBeTruthy();
		expect(screen.getByTestId('tapped-rhythm-dictation-play')).toBeTruthy();
		const control = screen.getByTestId('quiz-tapped-rhythm-dictation-control');
		expect(control.getAttribute('data-timing')).toBe('memory');
		expect(control.getAttribute('data-presenting')).toBe('false');
		expect(screen.queryByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeNull();

		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-start'));
		expect(control.getAttribute('data-presenting')).toBe('true');
		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-status').textContent).toContain(
			'Listen and remember'
		);
		expect(screen.getByTestId('tapped-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'false'
		);
		expect(screen.getByTestId('tapped-rhythm-dictation-staff-prompt')).toBeTruthy();
		const calls = audio.calls.filter((call) => call.method === 'playRhythmPattern');
		expect(calls).toHaveLength(1);
		expect(calls[0]?.args[0]).toEqual(values);
		expect(calls[0]?.args[1]).toBe(80);
		expect(screen.queryByTestId('quiz-tapped-rhythm-dictation-playhead')).toBeNull();

		clock.advance(3010);
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-presenting')
			).toBe('false')
		);
		expect(screen.getByTestId('tapped-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'true'
		);
		expect(screen.queryByTestId('tapped-rhythm-dictation-staff-prompt')).toBeNull();
		expect(screen.queryByTestId('tapped-rhythm-dictation-play')).toBeNull();
		expect(
			screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-countdown')
		).not.toBe('0');
		expect(screen.queryByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeNull();
		expect(screen.queryByTestId('quiz-tapped-rhythm-dictation-staff-surface')).toBeNull();

		clock.advance(3010);
		await waitFor(() =>
			expect(
				parseFloat(
					screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-phase') ??
						'-99'
				)
			).toBeGreaterThanOrEqual(0)
		);
		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-pad'));
		await waitFor(() =>
			expect(screen.getAllByTestId(/^quiz-tapped-rhythm-dictation-tap-/)).toHaveLength(1)
		);
		expect(screen.queryByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeNull();
		expect(screen.queryByTestId('quiz-tapped-rhythm-dictation-staff-surface')).toBeNull();

		clock.advance(6000);
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-finished')
			).toBe('true')
		);
		expect(screen.getByTestId('tapped-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'true'
		);
		expect(screen.queryByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeNull();
		await waitFor(() =>
			expect(
				screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-validate').disabled
			).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-validate'));
		expect(onAnswer).toHaveBeenCalledWith([expect.any(Number)]);
	});

	it('keeps audio replay available before tapping and hides it while tapping from memory', async () => {
		const question = memoryTappedRhythmQuestion('audio');
		render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		expect(screen.getByTestId('quiz-audio-gate')).toBeTruthy();
		expect(
			screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-start').disabled
		).toBe(true);
		const play = screen.getByTestId<HTMLButtonElement>('tapped-rhythm-dictation-play');
		expect(play.disabled).toBe(false);
		await fireEvent.click(play);
		audio.completeLast();
		await waitFor(() =>
			expect(
				screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-start').disabled
			).toBe(false)
		);
		audio.calls.length = 0;

		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-start'));
		expect(screen.getByTestId<HTMLButtonElement>('tapped-rhythm-dictation-play').disabled).toBe(
			false
		);
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(1);

		clock.advance(3010);
		await waitFor(() =>
			expect(screen.getByTestId('tapped-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
				'true'
			)
		);
		expect(screen.queryByTestId('tapped-rhythm-dictation-play')).toBeNull();
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(1);

		clock.advance(3610);
		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-pad'));
		await waitFor(() =>
			expect(screen.getAllByTestId(/^quiz-tapped-rhythm-dictation-tap-/)).toHaveLength(1)
		);
		expect(screen.getByTestId('tapped-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'true'
		);
		expect(screen.queryByTestId('tapped-rhythm-dictation-play')).toBeNull();
	});

	it('hides a piano-roll prompt and its targets before the countdown and restores replay after validation', async () => {
		const question = memoryTappedRhythmQuestion('piano-roll');
		const onsets = tappedRhythmDictationExpectedOnsets(question);
		const wrong = onsets.map((onset) => onset + 0.05);
		wrong[0] = onsets[0] + 0.6;
		const { unmount } = render(QuestionCard, {
			question,
			questionState: unansweredState(question),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});
		expect(screen.getByTestId('tapped-rhythm-dictation-piano-roll-prompt')).toBeTruthy();
		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-start'));
		expect(
			screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-presenting')
		).toBe('true');
		clock.advance(3010);
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-presenting')
			).toBe('false')
		);
		expect(screen.getByTestId('tapped-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'true'
		);
		expect(screen.queryByTestId('tapped-rhythm-dictation-piano-roll-prompt')).toBeNull();
		expect(screen.queryByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeNull();
		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-rule')).toBeTruthy();
		unmount();

		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: wrongFirstAttemptState(question, wrong),
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId('tapped-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'false'
		);
		expect(screen.getByTestId('tapped-rhythm-dictation-piano-roll-prompt')).toBeTruthy();
		const play = screen.getByTestId<HTMLButtonElement>('tapped-rhythm-dictation-play');
		expect(play.disabled).toBe(false);
		await fireEvent.click(play);
		expect(audio.calls.some((call) => call.method === 'playRhythmPattern')).toBe(true);
		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeTruthy();
	});

	it('keeps correction and retry working for a memory answer', async () => {
		const question = memoryTappedRhythmQuestion('staff');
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

		expect(screen.getByTestId('tapped-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'false'
		);
		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-target-0')).toBeTruthy();
		expect(screen.getByTestId('quiz-tapped-rhythm-dictation-correction').textContent).toContain(
			'Expected onsets'
		);
		const start = screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-start');
		expect(start.disabled).toBe(false);
		expect(start.textContent).toContain('Tap again');
		expect(screen.getByTestId<HTMLButtonElement>('tapped-rhythm-dictation-play').disabled).toBe(
			false
		);

		await fireEvent.click(start);
		expect(
			screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-presenting')
		).toBe('true');
		clock.advance(3010);
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-presenting')
			).toBe('false')
		);
		expect(screen.getByTestId('tapped-rhythm-dictation-prompt').getAttribute('data-hidden')).toBe(
			'true'
		);
		clock.advance(3010);
		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-pad'));
		await waitFor(() =>
			expect(screen.getAllByTestId(/^quiz-tapped-rhythm-dictation-tap-/)).toHaveLength(1)
		);
		clock.advance(6000);
		await waitFor(() =>
			expect(
				screen.getByTestId('quiz-tapped-rhythm-dictation-control').getAttribute('data-finished')
			).toBe('true')
		);
		await waitFor(() =>
			expect(
				screen.getByTestId<HTMLButtonElement>('quiz-tapped-rhythm-dictation-validate').disabled
			).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('quiz-tapped-rhythm-dictation-validate'));
		expect(onAnswer).toHaveBeenCalledTimes(1);
		expect(onAnswer.mock.calls[0]?.[0]).toHaveLength(1);
	});
});
