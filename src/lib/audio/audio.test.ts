import { afterEach, describe, expect, it } from 'vitest';
import {
	contentCatalog,
	generateQuizQuestions,
	getActivity,
	type Question,
	type QuizActivity
} from '#lib/domain/index.ts';
import {
	planQuestionAudio,
	playChordNotes,
	playNoteInfo,
	playQuestionAudio
} from './note-player.ts';
import {
	configureSampledPianoLoader,
	isSampledPianoReady,
	resetSampledPiano,
	tryPlaySampledPiano
} from './sampled-piano.ts';
import { playRhythmPercussion, playRhythmTick } from './rhythm-player.ts';

function getQuiz(id: string): QuizActivity {
	const activity = getActivity(contentCatalog, id);
	if (!activity || activity.kind !== 'quiz') throw new Error(`expected quiz ${id}`);
	return activity;
}

function firstQuestion(quizId: string): Question {
	const question = generateQuizQuestions(getQuiz(quizId), { seed: 1, count: 1 })[0];
	if (!question) throw new Error(`expected question for ${quizId}`);
	return question;
}

afterEach(() => {
	resetSampledPiano();
});

describe('question audio plans', () => {
	it.each([
		'quiz-sound-acoustics-compare-1',
		'quiz-note-names-identify-1',
		'quiz-note-names-construct-1',
		'quiz-intervals-identify-1',
		'quiz-intervals-construct-1',
		'quiz-intervals-compare-1',
		'quiz-chords-identify-1',
		'quiz-chords-construct-1',
		'quiz-chords-fix-1'
	])('plans audible events for every frozen question kind in %s', (quizId) => {
		const events = planQuestionAudio(firstQuestion(quizId));
		expect(events.length).toBeGreaterThan(0);
		for (const event of events) {
			expect(event.frequencyHz).toBeGreaterThan(0);
			expect(event.duration).toBeGreaterThan(0);
			expect(event.volume).toBeGreaterThan(0);
		}
	});

	it('schedules chord notes together and concept choices without audio', () => {
		const chord = planQuestionAudio(firstQuestion('quiz-chords-identify-1'));
		expect(chord.length).toBeGreaterThanOrEqual(3);
		expect(new Set(chord.map((event) => event.start)).size).toBe(1);
		const concept = planQuestionAudio(firstQuestion('quiz-sound-acoustics-identify-1'));
		expect(concept).toEqual([]);
	});

	it('fails gracefully in headless environments without Web Audio', () => {
		expect(playQuestionAudio(firstQuestion('quiz-note-names-identify-1'))).toBe(false);
		expect(playNoteInfo({ frequencyHz: 440, midi: 69 })).toBe(false);
		expect(playChordNotes([{ frequencyHz: 440, midi: 69 }])).toBe(false);
		expect(playRhythmPercussion('wood')).toBe(false);
		expect(playRhythmTick(true)).toBe(false);
	});
});

describe('sampled piano adapter boundary', () => {
	it('returns false without an AudioContext or when the sampler is still loading, then plays when ready', async () => {
		expect(tryPlaySampledPiano(null, 60)).toBe(false);

		let resolveReady: (() => void) | undefined;
		const started: number[] = [];
		configureSampledPianoLoader(() => ({
			ready: new Promise<void>((resolve) => {
				resolveReady = resolve;
			}),
			start: ({ note }) => {
				started.push(note);
			}
		}));

		const fakeContext = {} as AudioContext;
		// First call kicks off loading and falls back to the oscillator voice.
		expect(tryPlaySampledPiano(fakeContext, 60)).toBe(false);
		expect(isSampledPianoReady()).toBe(false);
		resolveReady?.();
		await Promise.resolve();
		await Promise.resolve();
		expect(isSampledPianoReady()).toBe(true);
		expect(tryPlaySampledPiano(fakeContext, 60, { duration: 0.5 })).toBe(true);
		expect(started).toEqual([60]);
	});

	it('falls back safely when the sampler loader throws', () => {
		configureSampledPianoLoader(() => {
			throw new Error('samples unavailable offline');
		});
		const fakeContext = {} as AudioContext;
		expect(tryPlaySampledPiano(fakeContext, 60)).toBe(false);
		expect(isSampledPianoReady()).toBe(false);
		// Subsequent calls must not throw either.
		expect(tryPlaySampledPiano(fakeContext, 64)).toBe(false);
	});
});
