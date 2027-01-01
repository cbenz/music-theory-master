import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { configurePorts } from '#lib/audio/ports.ts';
import { createFakeAudioPort, createFakeClock, type FakeAudioPort } from '#lib/testing/ports.ts';
import {
	clearActiveQuizSession,
	contentCatalog,
	createDefaultUserData,
	createTopicCustomQuizSession,
	createTopicQuizSession,
	getTopic,
	questionTypeKey,
	recordCustomQuizSession as recordCustomQuizSessionInData,
	recordMixedQuizSession as recordMixedQuizSessionInData,
	recordQuizSession as recordQuizSessionInData,
	setActiveQuizSession,
	modifyStarredCustomQuiz as modifyStarredCustomQuizInData,
	starCustomQuiz as starCustomQuizInData,
	unstarCustomQuiz as unstarCustomQuizInData,
	type CustomQuizConfig,
	type MixedActivity,
	type Question,
	type QuizSession,
	type Topic,
	type UserData
} from '#lib/domain/index.ts';

vi.mock('$app/paths', () => ({
	resolve: (path: string, params: Record<string, string> = {}) =>
		path.replace(/\[(\w+)\]/g, (_, key: string) => params[key] ?? '')
}));
vi.mock('$app/state', () => ({
	page: { url: new URL('http://localhost/topics/note-names/quiz') }
}));

const store = vi.hoisted(() => ({
	data: null as UserData | null,
	ready: true,
	storageUnavailable: false,
	init: vi.fn(() => Promise.resolve()),
	setActiveQuizSession: vi.fn((session: QuizSession) => {
		void session;
		return Promise.resolve();
	}),
	clearActiveQuizSession: vi.fn(() => Promise.resolve()),
	recordQuizSession: vi.fn((_catalog: unknown, session: QuizSession) => {
		void _catalog;
		void session;
		return Promise.resolve();
	}),
	recordCustomQuizSession: vi.fn((session: QuizSession) => {
		void session;
		return Promise.resolve();
	}),
	recordMixedQuizSession: vi.fn((_session: QuizSession) => {
		void _session;
		return Promise.resolve();
	}),
	recordRepresentationCollectionQuizSession: vi.fn(() => Promise.resolve()),
	starCustomQuiz: vi.fn((config: CustomQuizConfig) => {
		void config;
		return Promise.resolve();
	}),
	unstarCustomQuiz: vi.fn((id: string) => {
		void id;
		return Promise.resolve();
	}),
	modifyStarredCustomQuiz: vi.fn((id: string, config: CustomQuizConfig) => {
		void id;
		void config;
		return Promise.resolve();
	})
}));

vi.mock('#lib/state/user-data.svelte.ts', () => ({ userDataStore: store }));

import QuizFlow from './QuizFlow.svelte';

function choiceQuestion(
	id: string,
	promptOrOverrides: string | Partial<Question> = `Prompt ${id}`
): Question {
	const prompt = typeof promptOrOverrides === 'string' ? promptOrOverrides : `Prompt ${id}`;
	const overrides = typeof promptOrOverrides === 'string' ? {} : promptOrOverrides;
	return {
		id,
		topicId: 'note-names',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: prompt },
		expectedAnswer: { type: 'choice', value: 'yes' },
		representations: ['keyboard'],
		parameters: {
			kind: 'choice',
			options: [
				{ id: 'yes', text: 'Yes' },
				{ id: 'no', text: 'No' }
			]
		},
		...overrides
	};
}

function topicWith(
	questions: Question[],
	quizConfig: MixedActivity['quizConfig'] = { length: questions.length }
): Topic {
	const activity: MixedActivity = {
		id: 'activity-test',
		topicId: 'note-names',
		layer: 'cultural',
		requiresNotation: false,
		tutorial: { steps: [] },
		pool: { questions },
		...(quizConfig ? { quizConfig } : {})
	};
	return { id: 'note-names', title: 'Note names', activity };
}

function typedChoiceQuestion(
	id: string,
	classification: {
		perception: 'read' | 'hear';
		production: 'name' | 'designate' | 'play';
		format: 'identify' | 'discriminate' | 'construct';
	},
	prompt = `Prompt ${id}`
): Question {
	return choiceQuestion(id, {
		perception: classification.perception,
		production: classification.production,
		format: classification.format,
		typeLabel: {
			object: 'note',
			perception: classification.perception,
			production: classification.production,
			format: classification.format
		},
		statement: { text: prompt }
	});
}

function mixedTypeTopic(): Topic {
	return topicWith(
		[
			typedChoiceQuestion('q-read-1', {
				perception: 'read',
				production: 'name',
				format: 'identify'
			}),
			typedChoiceQuestion('q-hear-1', {
				perception: 'hear',
				production: 'designate',
				format: 'discriminate'
			}),
			typedChoiceQuestion('q-read-2', {
				perception: 'read',
				production: 'name',
				format: 'identify'
			}),
			typedChoiceQuestion('q-hear-2', {
				perception: 'hear',
				production: 'designate',
				format: 'discriminate'
			})
		],
		{ length: 2 }
	);
}

function renderFlow(topic: Topic, data: UserData) {
	store.data = data;
	return render(QuizFlow, { topic });
}

let audio: FakeAudioPort;

beforeEach(() => {
	audio = createFakeAudioPort();
	configurePorts({ audio, clock: createFakeClock(0) });
	store.data = createDefaultUserData('en');
	vi.clearAllMocks();
	store.setActiveQuizSession.mockImplementation((session) => {
		store.data = setActiveQuizSession(store.data!, session);
		return Promise.resolve();
	});
	store.clearActiveQuizSession.mockImplementation(() => {
		store.data = clearActiveQuizSession(store.data!);
		return Promise.resolve();
	});
	store.recordQuizSession.mockImplementation((_catalog, session) => {
		store.data = recordQuizSessionInData(contentCatalog, store.data!, session);
		return Promise.resolve();
	});
	store.recordCustomQuizSession.mockImplementation((session) => {
		store.data = recordCustomQuizSessionInData(store.data!, session);
		return Promise.resolve();
	});
	store.recordMixedQuizSession.mockImplementation((session) => {
		store.data = recordMixedQuizSessionInData(store.data!, session);
		return Promise.resolve();
	});
	store.starCustomQuiz.mockImplementation((config) => {
		store.data = starCustomQuizInData(store.data!, config);
		return Promise.resolve();
	});
	store.unstarCustomQuiz.mockImplementation((id) => {
		store.data = unstarCustomQuizInData(store.data!, id);
		return Promise.resolve();
	});
	store.modifyStarredCustomQuiz.mockImplementation((id, config) => {
		store.data = modifyStarredCustomQuizInData(store.data!, id, config);
		return Promise.resolve();
	});
});

async function completeQuiz(): Promise<void> {
	for (;;) {
		const active = store.data?.activeQuizSession;
		if (!active) {
			await waitFor(() => expect(screen.queryByTestId('quiz-result-score')).toBeTruthy());
			return;
		}
		if (active.completed) return;
		const expected = String(active.questions[active.currentIndex]?.expectedAnswer.value);
		const choice = screen.getByTestId<HTMLButtonElement>(`choice-${expected}`);
		if (choice.disabled && screen.queryByTestId('prompt-audio-play')) {
			await fireEvent.click(screen.getByTestId('prompt-audio-play'));
			audio.completeLast();
			await waitFor(() => expect(choice.disabled).toBe(false));
		}
		await fireEvent.click(choice);
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('quiz-next').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('quiz-next'));
		await tick();
	}
}

describe('QuizFlow', () => {
	it('exposes settings instead of a welcome screen and starts with the chosen length', async () => {
		const topic = topicWith([
			choiceQuestion('q-1', 'Prompt 1'),
			choiceQuestion('q-2', 'Prompt 2'),
			choiceQuestion('q-3', 'Prompt 3')
		]);
		renderFlow(topic, createDefaultUserData('en'));

		await waitFor(() => expect(screen.getByTestId('quiz-settings')).toBeTruthy());
		expect(screen.queryByTestId('quiz-intro')).toBeNull();
		expect(screen.queryByText(/welcome/i)).toBeNull();

		await fireEvent.input(screen.getByTestId('quiz-length'), { target: { value: '2' } });
		await fireEvent.click(screen.getByTestId('quiz-start'));

		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		expect(screen.getByTestId('quiz-question-counter').textContent).toContain('/ 2');
		expect(store.setActiveQuizSession).toHaveBeenCalled();
	});

	it('keeps Next enabled after a wrong first attempt, shows correction and scores the first attempt on 10', async () => {
		const topic = topicWith([choiceQuestion('q-1', 'Prompt 1'), choiceQuestion('q-2', 'Prompt 2')]);
		renderFlow(topic, createDefaultUserData('en'));
		await waitFor(() => expect(screen.getByTestId('quiz-start')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('quiz-start'));
		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		expect(screen.queryByTestId('quiz-pin')).toBeNull();
		const firstPrompt = screen.getByTestId('quiz-prompt').textContent;

		const next = screen.getByTestId<HTMLButtonElement>('quiz-next');
		expect(next.disabled).toBe(true);

		await fireEvent.click(screen.getByTestId('choice-no'));
		await waitFor(() => expect(screen.getByTestId('quiz-feedback')).toBeTruthy());
		expect(screen.getByTestId('quiz-feedback').getAttribute('data-correct')).toBe('false');
		expect(screen.getByTestId('quiz-feedback').textContent).not.toMatch(/try again/i);
		expect(screen.queryByTestId('quiz-feedback-expected')).toBeNull();
		expect(screen.getByTestId('choice-yes').className).toContain('border-emerald-600');
		expect(screen.getByTestId('choice-no').className).toContain('border-red-600');
		expect(next.disabled).toBe(false);

		// Retry is still possible after a wrong first attempt.
		await fireEvent.click(screen.getByTestId('choice-yes'));
		expect(screen.getByTestId('quiz-feedback').getAttribute('data-correct')).toBe('true');
		expect(next.disabled).toBe(false);
		await fireEvent.click(next);
		await waitFor(() =>
			expect(screen.getByTestId('quiz-prompt').textContent).not.toBe(firstPrompt)
		);

		await fireEvent.click(screen.getByTestId('choice-yes'));
		await fireEvent.click(screen.getByTestId('quiz-next'));

		await waitFor(() => expect(screen.getByTestId('quiz-result-score')).toBeTruthy());
		expect(screen.getByTestId('quiz-result-score').textContent).toMatch(/5\s*\/\s*10/);

		const details = screen.getAllByTestId<HTMLDetailsElement>('result-item')[0];
		expect(details.open).toBe(false);
		await fireEvent.click(screen.getAllByTestId('result-summary')[0]);
		expect(details.open).toBe(true);
		expect(screen.getAllByTestId('result-selected')[0].textContent).toContain('No');
		expect(screen.getAllByTestId('result-expected')[0].textContent).toContain('Yes');
	});

	it('prefills the report context with the current question and selected answer', async () => {
		const topic = topicWith([choiceQuestion('q-1', 'Prompt 1')]);
		renderFlow(topic, createDefaultUserData('en'));
		await waitFor(() => expect(screen.getByTestId('quiz-start')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('quiz-start'));
		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());

		await fireEvent.click(screen.getByTestId('choice-no'));
		await waitFor(() => expect(screen.getByTestId('quiz-feedback')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('quiz-report-flag'));
		await waitFor(() => expect(screen.getByTestId('quiz-report-flag-dialog')).toBeTruthy());

		const block = screen.getByTestId<HTMLTextAreaElement>('quiz-report-flag-block').value;
		expect(block).toContain('- URL: http://localhost/topics/note-names/quiz');
		expect(block).toContain('- Locale: en');
		expect(block).toContain('- Topic: Note names');
		expect(block).toContain('- Activity: Quiz');
		expect(block).toContain('- Question: Prompt 1');
		expect(block).toContain('- Selected answer: No');
	});

	it('restores an active session after reload', async () => {
		const topic = topicWith([choiceQuestion('q-1', 'Prompt 1'), choiceQuestion('q-2', 'Prompt 2')]);
		const base = createDefaultUserData('en');
		let session = createTopicQuizSession(topic, base, { seed: 7 });
		session = { ...session, currentIndex: 1 };
		const secondPrompt = session.questions[1].statement.text!;
		const data = setActiveQuizSession(base, session);
		renderFlow(topic, data);

		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		expect(screen.queryByTestId('quiz-settings')).toBeNull();
		expect(screen.getByTestId('quiz-prompt').textContent).toContain(secondPrompt);
		expect(screen.getByTestId('quiz-question-counter').textContent).toContain('2 / 2');
		await tick();
	});
});

describe('QuizFlow Topic Quiz custom conversion', () => {
	it('toggles Custom quiz mode from the settings switch', async () => {
		const topic = topicWith(
			[choiceQuestion('q-1', 'Prompt 1'), choiceQuestion('q-2', 'Prompt 2')],
			{ length: 2, difficulty: 'easy' }
		);
		renderFlow(topic, createDefaultUserData('en'));

		await waitFor(() => expect(screen.getByTestId('quiz-settings')).toBeTruthy());
		const toggle = screen.getByTestId('quiz-custom-mode-switch');
		expect(toggle.getAttribute('aria-checked')).toBe('false');
		expect(screen.queryByTestId('quiz-custom-mode-notice')).toBeNull();

		await fireEvent.click(toggle);
		await waitFor(() => expect(screen.getByTestId('quiz-custom-mode-notice')).toBeTruthy());
		expect(screen.getByTestId('quiz-custom-star')).toBeTruthy();
		expect(toggle.getAttribute('aria-checked')).toBe('true');

		await fireEvent.click(toggle);
		await waitFor(() => expect(screen.queryByTestId('quiz-custom-mode-notice')).toBeNull());
		expect(screen.queryByTestId('quiz-custom-star')).toBeNull();
		expect(toggle.getAttribute('aria-checked')).toBe('false');
	});

	it('returns to settings from a quiz in progress and clears the active session', async () => {
		const topic = topicWith([choiceQuestion('q-1', 'Prompt 1'), choiceQuestion('q-2', 'Prompt 2')]);
		const base = createDefaultUserData('en');
		const session = createTopicQuizSession(topic, base, { seed: 7 });
		renderFlow(topic, setActiveQuizSession(base, session));

		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('quiz-restart'));
		await waitFor(() => expect(screen.getByTestId('quiz-settings')).toBeTruthy());
		expect(store.clearActiveQuizSession).toHaveBeenCalled();
		expect(store.data?.activeQuizSession).toBeNull();
	});

	it('enters Custom quiz mode on editing length or difficulty with the notice and star control', async () => {
		const topic = topicWith(
			[choiceQuestion('q-1', 'Prompt 1'), choiceQuestion('q-2', 'Prompt 2')],
			{ length: 2, difficulty: 'easy' }
		);
		renderFlow(topic, createDefaultUserData('en'));

		await waitFor(() => expect(screen.getByTestId('quiz-settings')).toBeTruthy());
		expect(screen.queryByTestId('quiz-custom-mode-notice')).toBeNull();
		expect(screen.queryByTestId('quiz-custom-star')).toBeNull();

		await fireEvent.input(screen.getByTestId('quiz-length'), { target: { value: '1' } });
		await waitFor(() => expect(screen.getByTestId('quiz-custom-mode-notice')).toBeTruthy());
		expect(screen.getByTestId('quiz-custom-mode-notice').textContent).toMatch(/not validate/i);
		const star = screen.getByTestId('quiz-custom-star');
		expect(star.getAttribute('aria-pressed')).toBe('false');

		await fireEvent.click(star);
		await waitFor(() => expect(store.data?.favorites.customQuizzes).toHaveLength(1));
		expect(store.data?.favorites.customQuizzes[0]?.config).toMatchObject({
			sourceTopicId: 'note-names',
			length: 1,
			difficulty: 'easy'
		});
		expect(screen.getByTestId('quiz-custom-star').getAttribute('aria-pressed')).toBe('true');

		await fireEvent.click(screen.getByTestId('quiz-custom-star'));
		await waitFor(() => expect(store.data?.favorites.customQuizzes).toHaveLength(0));
	});

	it('clears the star when length changes after starring a Topic-derived Custom quiz', async () => {
		const topic = topicWith(
			[choiceQuestion('q-1', 'Prompt 1'), choiceQuestion('q-2', 'Prompt 2')],
			{ length: 2, difficulty: 'easy' }
		);
		renderFlow(topic, createDefaultUserData('en'));
		await waitFor(() => expect(screen.getByTestId('quiz-settings')).toBeTruthy());
		await fireEvent.input(screen.getByTestId('quiz-length'), { target: { value: '1' } });
		await waitFor(() => expect(screen.getByTestId('quiz-custom-mode-notice')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('quiz-custom-star'));
		await waitFor(() => expect(store.data?.favorites.customQuizzes).toHaveLength(1));

		await fireEvent.input(screen.getByTestId('quiz-length'), { target: { value: '2' } });
		await waitFor(() => expect(store.data?.favorites.customQuizzes).toHaveLength(0));
		expect(screen.getByTestId('quiz-custom-star').getAttribute('aria-pressed')).toBe('false');
	});

	it('enters Custom quiz mode when only difficulty is edited', async () => {
		const topic = topicWith(
			[choiceQuestion('q-1', 'Prompt 1'), choiceQuestion('q-2', 'Prompt 2')],
			{ length: 2, difficulty: 'easy' }
		);
		renderFlow(topic, createDefaultUserData('en'));

		await waitFor(() => expect(screen.getByTestId('quiz-settings')).toBeTruthy());
		expect(screen.queryByTestId('quiz-custom-mode-notice')).toBeNull();
		await fireEvent.change(screen.getByTestId('quiz-difficulty'), {
			target: { value: 'medium' }
		});
		await waitFor(() => expect(screen.getByTestId('quiz-custom-mode-notice')).toBeTruthy());
		expect(screen.getByTestId('quiz-custom-star')).toBeTruthy();
		expect(screen.getByTestId<HTMLSelectElement>('quiz-difficulty').value).toBe('medium');
		await fireEvent.click(screen.getByTestId('quiz-start'));
		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		expect(store.data?.activeQuizSession?.scope).toBe('custom');
		expect(store.data?.activeQuizSession?.settings).toEqual({
			length: 2,
			difficulty: 'medium'
		});
	});

	it('completes an edited Topic Quiz as a Custom quiz without changing Topic progress or Awards', async () => {
		const topic = topicWith(
			[
				choiceQuestion('q-1', 'Prompt 1'),
				choiceQuestion('q-2', 'Prompt 2'),
				choiceQuestion('q-3', 'Prompt 3')
			],
			{ length: 3, difficulty: 'easy' }
		);
		const base = createDefaultUserData('en');
		const topicProgress = {
			'note-names': {
				topicId: 'note-names',
				tutorial: { status: 'done' as const, steps: {}, completedAtLeastOnce: true },
				quiz: {
					status: 'done' as const,
					attempts: 4,
					successes: 3,
					bestScore: 75,
					completedAtLeastOnce: true,
					recentSessions: []
				}
			}
		};
		const topicAwards = { 'note-names': { streak: 4, tier: 'bronze' as const } };
		store.data = { ...base, topicProgress, topicAwards };
		render(QuizFlow, { topic });

		await waitFor(() => expect(screen.getByTestId('quiz-settings')).toBeTruthy());
		await fireEvent.input(screen.getByTestId('quiz-length'), { target: { value: '2' } });
		await waitFor(() => expect(screen.getByTestId('quiz-custom-mode-notice')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('quiz-start'));
		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		expect(screen.getByTestId('quiz-custom-mode-notice')).toBeTruthy();
		expect(store.data?.activeQuizSession?.scope).toBe('custom');
		expect(store.data?.activeQuizSession?.questions).toHaveLength(2);

		await completeQuiz();
		await waitFor(() => expect(screen.getByTestId('quiz-result-score')).toBeTruthy());
		expect(store.recordCustomQuizSession).toHaveBeenCalled();
		expect(store.recordQuizSession).not.toHaveBeenCalled();
		expect(store.data?.topicProgress).toEqual(topicProgress);
		expect(store.data?.topicAwards).toEqual(topicAwards);
		expect(Object.keys(store.data?.questionSrs ?? {})).toHaveLength(2);
	}, 20_000);

	it('launches the fixed Topic Quiz without edits with authored settings and validates the Topic', async () => {
		const topic = topicWith(
			[
				choiceQuestion('q-hard-1', { difficulty: 'hard' }),
				choiceQuestion('q-hard-2', { difficulty: 'hard' }),
				choiceQuestion('q-easy-1', { difficulty: 'easy' })
			],
			{ length: 2, difficulty: 'hard' }
		);
		renderFlow(topic, createDefaultUserData('en'));

		await waitFor(() => expect(screen.getByTestId('quiz-settings')).toBeTruthy());
		expect(screen.queryByTestId('quiz-custom-mode-notice')).toBeNull();
		await fireEvent.click(screen.getByTestId('quiz-start'));
		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		expect(store.data?.activeQuizSession?.scope).toBe('topic');
		expect(store.data?.activeQuizSession?.settings).toEqual({ length: 2, difficulty: 'hard' });
		expect(store.data?.activeQuizSession?.questions).toHaveLength(2);
		expect(
			store.data?.activeQuizSession?.questions.every((question) => question.difficulty === 'hard')
		).toBe(true);

		await completeQuiz();
		await waitFor(() => expect(screen.getByTestId('quiz-result-score')).toBeTruthy());
		expect(store.recordQuizSession).toHaveBeenCalled();
		expect(store.recordCustomQuizSession).not.toHaveBeenCalled();
		expect(store.data?.activeQuizSession).toBeNull();
		expect(store.data?.topicProgress['note-names']?.quiz.bestScore).toBe(100);
		expect(store.data?.topicAwards['note-names']?.streak).toBe(2);
	}, 20_000);
});

describe('QuizFlow Mixed quiz mode', () => {
	it('runs a Mixed quiz, records shared SRS and leaves Topic progress untouched', async () => {
		const base = createDefaultUserData('en');
		const topicProgress = {
			frequency: {
				topicId: 'frequency',
				tutorial: { status: 'done' as const, steps: {}, completedAtLeastOnce: true },
				quiz: {
					status: 'not-started' as const,
					attempts: 0,
					successes: 0,
					recentSessions: [],
					completedAtLeastOnce: false
				}
			}
		};
		store.data = { ...base, topicProgress };
		render(QuizFlow, { mode: 'mixed' });

		await waitFor(() => expect(screen.getByTestId('quiz-settings')).toBeTruthy());
		expect(screen.queryByTestId('mixed-quiz-empty')).toBeNull();
		await fireEvent.click(screen.getByTestId('quiz-start'));
		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());

		const active = store.data?.activeQuizSession;
		if (!active) throw new Error('expected an active Mixed quiz session');
		expect(active.scope).toBe('mixed');
		const firstQuestionId = active.questions[0]?.id ?? '';
		const expected = String(active.questions[0]?.expectedAnswer.value);
		const wrongChoice = Array.from(
			document.querySelectorAll<HTMLElement>('[data-testid^="choice-"]')
		).find((element) => element.getAttribute('data-testid') !== `choice-${expected}`);
		if (!wrongChoice) throw new Error('expected a wrong choice');
		await fireEvent.click(wrongChoice);
		await waitFor(() =>
			expect(screen.getByTestId('quiz-feedback').getAttribute('data-correct')).toBe('false')
		);
		await fireEvent.click(screen.getByTestId('quiz-next'));
		await tick();
		await completeQuiz();

		await waitFor(() => expect(screen.getByTestId('quiz-result-score')).toBeTruthy());
		expect(screen.getByTestId('quiz-result-score').textContent).toContain('/ 10');
		expect(store.recordMixedQuizSession).toHaveBeenCalled();
		expect(store.recordQuizSession).not.toHaveBeenCalled();
		expect(store.data?.topicProgress).toEqual(topicProgress);
		expect(store.data?.reviewItems).toHaveLength(1);
		expect(store.data?.questionSrs[firstQuestionId]).toBeDefined();
	}, 20_000);
});

describe('QuizFlow Topic Quiz question type filter', () => {
	it('starts a filtered Custom quiz without touching Topic progress or Awards', async () => {
		const topic = mixedTypeTopic();
		const questions = topic.activity.pool.questions;
		const readKey = questionTypeKey(questions[0]);
		const hearKey = questionTypeKey(questions[1]);
		const base = createDefaultUserData('en');
		const topicProgress = {
			'note-names': {
				topicId: 'note-names',
				tutorial: { status: 'done' as const, steps: {}, completedAtLeastOnce: true },
				quiz: {
					status: 'done' as const,
					attempts: 4,
					successes: 3,
					bestScore: 75,
					completedAtLeastOnce: true,
					recentSessions: []
				}
			}
		};
		const topicAwards = { 'note-names': { streak: 4, tier: 'bronze' as const } };
		store.data = { ...base, topicProgress, topicAwards };
		render(QuizFlow, { topic });

		await waitFor(() => expect(screen.getByTestId('quiz-settings')).toBeTruthy());
		expect(screen.queryByTestId('quiz-custom-mode-notice')).toBeNull();
		const readButton = screen.getByTestId<HTMLButtonElement>(`quiz-question-type-${readKey}`);
		const hearButton = screen.getByTestId<HTMLButtonElement>(`quiz-question-type-${hearKey}`);
		expect(readButton.getAttribute('aria-pressed')).toBe('true');
		expect(hearButton.getAttribute('aria-pressed')).toBe('true');

		await fireEvent.click(hearButton);
		await waitFor(() => expect(screen.getByTestId('quiz-custom-mode-notice')).toBeTruthy());
		expect(readButton.getAttribute('aria-pressed')).toBe('true');
		expect(hearButton.getAttribute('aria-pressed')).toBe('false');
		expect(screen.getByTestId('quiz-custom-mode-notice').textContent).toMatch(/question types/i);

		await fireEvent.click(screen.getByTestId('quiz-start'));
		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		expect(screen.getByTestId('quiz-custom-mode-notice')).toBeTruthy();
		const active = store.data?.activeQuizSession;
		expect(active?.scope).toBe('custom');
		expect(active?.customConfig?.questionTypes).toEqual([readKey]);
		expect(active?.questions).toHaveLength(2);
		expect(active?.questions.every((question) => questionTypeKey(question) === readKey)).toBe(true);

		await completeQuiz();
		await waitFor(() => expect(screen.getByTestId('quiz-result-score')).toBeTruthy());
		expect(store.recordCustomQuizSession).toHaveBeenCalled();
		expect(store.recordQuizSession).not.toHaveBeenCalled();
		expect(store.data?.topicProgress).toEqual(topicProgress);
		expect(store.data?.topicAwards).toEqual(topicAwards);
		expect(Object.keys(store.data?.questionSrs ?? {})).toHaveLength(2);
	}, 20_000);

	it('returns to the fixed Topic Quiz when every type is selected again', async () => {
		const topic = mixedTypeTopic();
		const questions = topic.activity.pool.questions;
		const hearKey = questionTypeKey(questions[1]);
		renderFlow(topic, createDefaultUserData('en'));

		await waitFor(() => expect(screen.getByTestId('quiz-settings')).toBeTruthy());
		const hearButton = screen.getByTestId<HTMLButtonElement>(`quiz-question-type-${hearKey}`);
		await fireEvent.click(hearButton);
		await waitFor(() => expect(screen.getByTestId('quiz-custom-mode-notice')).toBeTruthy());
		await fireEvent.click(hearButton);
		await waitFor(() => expect(screen.queryByTestId('quiz-custom-mode-notice')).toBeNull());
		expect(hearButton.getAttribute('aria-pressed')).toBe('true');
		expect(screen.queryByTestId('quiz-custom-star')).toBeNull();

		await fireEvent.click(screen.getByTestId('quiz-start'));
		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		expect(store.data?.activeQuizSession?.scope).toBe('topic');
		expect(store.data?.activeQuizSession?.customConfig).toBeUndefined();
		expect(new Set(store.data?.activeQuizSession?.questions.map(questionTypeKey)).size).toBe(2);

		await completeQuiz();
		await waitFor(() => expect(screen.getByTestId('quiz-result-score')).toBeTruthy());
		expect(store.recordQuizSession).toHaveBeenCalled();
		expect(store.recordCustomQuizSession).not.toHaveBeenCalled();
	}, 20_000);

	it('restores a filtered Custom session with its selected question types after reload', async () => {
		const topic = mixedTypeTopic();
		const questions = topic.activity.pool.questions;
		const readKey = questionTypeKey(questions[0]);
		const hearKey = questionTypeKey(questions[1]);
		const base = createDefaultUserData('en');
		const session = createTopicCustomQuizSession(topic, base, {
			seed: 7,
			length: 2,
			difficulty: 'all',
			questionTypes: [readKey]
		});
		renderFlow(topic, setActiveQuizSession(base, session));

		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		expect(screen.getByTestId('quiz-custom-mode-notice')).toBeTruthy();
		expect(store.data?.activeQuizSession?.customConfig?.questionTypes).toEqual([readKey]);

		await fireEvent.click(screen.getByTestId('quiz-restart'));
		await waitFor(() => expect(screen.getByTestId('quiz-settings')).toBeTruthy());
		expect(
			screen
				.getByTestId<HTMLButtonElement>(`quiz-question-type-${readKey}`)
				.getAttribute('aria-pressed')
		).toBe('true');
		expect(
			screen
				.getByTestId<HTMLButtonElement>(`quiz-question-type-${hearKey}`)
				.getAttribute('aria-pressed')
		).toBe('false');
		expect(screen.getByTestId('quiz-custom-mode-notice')).toBeTruthy();

		await fireEvent.click(screen.getByTestId('quiz-start'));
		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		expect(store.data?.activeQuizSession?.scope).toBe('custom');
		expect(store.data?.activeQuizSession?.customConfig?.questionTypes).toEqual([readKey]);
		expect(
			store.data?.activeQuizSession?.questions.every(
				(question) => questionTypeKey(question) === readKey
			)
		).toBe(true);
	});
});

describe('Note pitch Topic quiz type filter', () => {
	it('shows all three Note pitch question types and starts a construction-only Custom quiz', async () => {
		const notePitchTopic = getTopic(contentCatalog, 'note-pitch');
		if (!notePitchTopic) throw new Error('expected Note pitch topic');
		renderFlow(notePitchTopic, createDefaultUserData('en'));

		await waitFor(() => expect(screen.getByTestId('quiz-settings')).toBeTruthy());
		const visualKey = 'note:read:designate:discriminate';
		const constructionKey = 'note:read:play:construct';
		const auditoryKey = 'note:hear:designate:discriminate';
		expect(screen.getByTestId<HTMLButtonElement>(`quiz-question-type-${visualKey}`)).toBeTruthy();
		expect(
			screen.getByTestId<HTMLButtonElement>(`quiz-question-type-${constructionKey}`)
		).toBeTruthy();
		expect(screen.getByTestId<HTMLButtonElement>(`quiz-question-type-${auditoryKey}`)).toBeTruthy();

		await fireEvent.click(screen.getByTestId(`quiz-question-type-${visualKey}`));
		await fireEvent.click(screen.getByTestId(`quiz-question-type-${auditoryKey}`));
		await waitFor(() => expect(screen.getByTestId('quiz-custom-mode-notice')).toBeTruthy());
		expect(
			screen
				.getByTestId<HTMLButtonElement>(`quiz-question-type-${constructionKey}`)
				.getAttribute('aria-pressed')
		).toBe('true');

		await fireEvent.click(screen.getByTestId('quiz-start'));
		await waitFor(() => expect(screen.getByTestId('note-construction-prompt')).toBeTruthy());
		const active = store.data?.activeQuizSession;
		expect(active?.scope).toBe('custom');
		expect(active?.customConfig?.questionTypes).toEqual([constructionKey]);
		expect(
			active?.questions.every((question) => questionTypeKey(question) === constructionKey)
		).toBe(true);
	});
});
