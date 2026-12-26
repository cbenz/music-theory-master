import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { configurePorts } from '#lib/audio/ports.ts';
import { createFakeAudioPort, createFakeClock } from '#lib/testing/ports.ts';
import {
	createDefaultUserData,
	createTopicQuizSession,
	setActiveQuizSession,
	type MixedActivity,
	type Question,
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
	setActiveQuizSession: vi.fn((session: unknown) => {
		void session;
		return Promise.resolve();
	}),
	clearActiveQuizSession: vi.fn(() => Promise.resolve()),
	recordQuizSession: vi.fn(() => Promise.resolve()),
	recordMixedQuizSession: vi.fn(() => Promise.resolve()),
	recordRepresentationCollectionQuizSession: vi.fn(() => Promise.resolve())
}));

vi.mock('#lib/state/user-data.svelte.ts', () => ({ userDataStore: store }));

import QuizFlow from './QuizFlow.svelte';

function choiceQuestion(id: string, prompt: string): Question {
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
		}
	};
}

function topicWith(questions: Question[], id = 'note-names'): Topic {
	const activity: MixedActivity = {
		id: 'activity-test',
		topicId: id,
		layer: 'cultural',
		requiresNotation: false,
		tutorial: { steps: [] },
		pool: { questions },
		quizConfig: { length: questions.length }
	};
	return { id, title: 'Note names', activity };
}

function renderFlow(topic: Topic, data: UserData) {
	store.data = data;
	return render(QuizFlow, { topic });
}

beforeEach(() => {
	configurePorts({ audio: createFakeAudioPort(), clock: createFakeClock(0) });
	store.data = createDefaultUserData('en');
	vi.clearAllMocks();
});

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
		expect(screen.getByTestId('quiz-feedback-expected')).toBeTruthy();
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
		let session = createTopicQuizSession(topic, base, { seed: 7, count: 2 });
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
