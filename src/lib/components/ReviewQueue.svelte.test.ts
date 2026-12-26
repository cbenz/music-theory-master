import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { configurePorts } from '#lib/audio/ports.ts';
import { createFakeAudioPort, createFakeClock } from '#lib/testing/ports.ts';
import {
	createDefaultUserData,
	failReviewItem,
	passReviewItem,
	type Question,
	type ReviewItem,
	type UserData
} from '#lib/domain/index.ts';

vi.mock('$app/paths', () => ({
	resolve: (path: string, params: Record<string, string> = {}) =>
		path.replace(/\[(\w+)\]/g, (_, key: string) => params[key] ?? '')
}));
vi.mock('$app/state', () => ({ page: { url: new URL('http://localhost/review') } }));

const store = vi.hoisted(() => ({
	data: null as UserData | null,
	ready: true,
	storageUnavailable: false,
	init: vi.fn(() => Promise.resolve()),
	passReviewItem: vi.fn((id: string) => {
		const current = store.data;
		if (!current) return Promise.resolve();
		store.data = passReviewItem(current, id, '2026-12-22T10:00:00.000Z');
		return Promise.resolve();
	}),
	failReviewItem: vi.fn((id: string) => {
		const current = store.data;
		if (!current) return Promise.resolve();
		store.data = failReviewItem(current, id, '2026-12-22T10:00:00.000Z');
		return Promise.resolve();
	})
}));

vi.mock('#lib/state/user-data.svelte.ts', () => ({ userDataStore: store }));

import ReviewQueue from './ReviewQueue.svelte';

function reviewQuestion(id: string, difficulty: 'easy' | 'medium' | 'hard'): Question {
	return {
		id,
		topicId: 'note-names',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		difficulty,
		statement: { text: `Prompt ${id}` },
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

function dueItem(id: string, question: Question, dueAt = '2020-01-01T00:00:00.000Z'): ReviewItem {
	return {
		id: `review-${id}`,
		question,
		intervalIndex: 0,
		dueAt,
		lastResult: 'fail'
	};
}

function seededData(): UserData {
	const base = createDefaultUserData('en');
	return {
		...base,
		topicProgress: {
			'note-names': {
				topicId: 'note-names',
				tutorial: { status: 'done', steps: {}, completedAtLeastOnce: true },
				quiz: {
					status: 'done',
					attempts: 2,
					successes: 1,
					recentSessions: [],
					bestScore: 50,
					completedAtLeastOnce: true
				}
			}
		},
		reviewItems: [
			dueItem('q-easy', reviewQuestion('q-easy', 'easy'), '2020-01-01T00:00:00.000Z'),
			dueItem('q-hard', reviewQuestion('q-hard', 'hard'), '2020-01-02T00:00:00.000Z')
		]
	};
}

beforeEach(() => {
	configurePorts({ audio: createFakeAudioPort(), clock: createFakeClock(0) });
	store.data = seededData();
	vi.clearAllMocks();
});

describe('ReviewQueue', () => {
	it('replays a due item, calls the shared schedule update and leaves Topic progress untouched', async () => {
		const initialTopicProgress = store.data?.topicProgress;
		render(ReviewQueue);
		await waitFor(() => expect(screen.getByTestId('review-due-list')).toBeTruthy());
		expect(screen.getByTestId('due-count-badge').textContent).toBe('2');

		await fireEvent.click(screen.getByTestId('review-replay-review-q-easy'));
		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		expect(screen.getByTestId('question-card').getAttribute('data-question-id')).toBe('q-easy');

		await fireEvent.click(screen.getByTestId('choice-yes'));
		await waitFor(() => expect(store.passReviewItem).toHaveBeenCalledWith('review-q-easy'));
		expect(screen.getByTestId('review-feedback').getAttribute('data-correct')).toBe('true');
		expect(store.data?.questionSrs['q-easy']?.lastResult).toBe('pass');
		expect(store.data?.topicProgress).toEqual(initialTopicProgress);

		await fireEvent.click(screen.getByTestId('review-back-to-queue'));
		await fireEvent.click(screen.getByTestId('review-replay-review-q-hard'));
		await fireEvent.click(screen.getByTestId('choice-no'));
		await waitFor(() => expect(store.failReviewItem).toHaveBeenCalledWith('review-q-hard'));
		expect(screen.getByTestId('review-feedback').getAttribute('data-correct')).toBe('false');
		expect(store.data?.questionSrs['q-hard']?.lastResult).toBe('fail');
		expect(store.data?.topicProgress).toEqual(initialTopicProgress);
	});

	it('shows a prominent flag on the active question and prefills the report context', async () => {
		render(ReviewQueue);
		await waitFor(() => expect(screen.getByTestId('review-due-list')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('review-replay-review-q-easy'));
		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('choice-no'));
		await fireEvent.click(screen.getByTestId('review-report-flag'));
		await waitFor(() => expect(screen.getByTestId('review-report-flag-dialog')).toBeTruthy());
		const block = screen.getByTestId<HTMLTextAreaElement>('review-report-flag-block').value;
		expect(block).toContain('- URL: http://localhost/review');
		expect(block).toContain('- Topic: Note names');
		expect(block).toContain('- Question: Prompt q-easy');
		expect(block).toContain('- Selected answer: No');
	});

	it('runs a Review session with chosen length and difficulty and completes without touching Topic progress', async () => {
		const initialTopicProgress = store.data?.topicProgress;
		render(ReviewQueue);
		await waitFor(() => expect(screen.getByTestId('review-settings')).toBeTruthy());

		await fireEvent.change(screen.getByTestId('review-difficulty'), {
			target: { value: 'hard' }
		});
		await fireEvent.input(screen.getByTestId('review-length'), { target: { value: '1' } });
		await fireEvent.click(screen.getByTestId('review-start'));

		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		expect(screen.getByTestId('question-card').getAttribute('data-question-id')).toBe('q-hard');
		expect(screen.getByTestId('review-session-next').textContent).toContain('Finish review');

		await fireEvent.click(screen.getByTestId('choice-yes'));
		await waitFor(() => expect(store.passReviewItem).toHaveBeenCalledWith('review-q-hard'));
		await fireEvent.click(screen.getByTestId('review-session-next'));

		await waitFor(() => expect(screen.getByTestId('review-session-complete')).toBeTruthy());
		expect(store.data?.topicProgress).toEqual(initialTopicProgress);
	});

	it('reports when the requested Review length exceeds the due items for the difficulty', async () => {
		render(ReviewQueue);
		await waitFor(() => expect(screen.getByTestId('review-settings')).toBeTruthy());
		await fireEvent.change(screen.getByTestId('review-difficulty'), {
			target: { value: 'easy' }
		});
		await fireEvent.input(screen.getByTestId('review-length'), { target: { value: '5' } });
		await fireEvent.click(screen.getByTestId('review-start'));

		await waitFor(() => expect(screen.getByTestId('review-pool-error')).toBeTruthy());
		expect(screen.getByTestId('review-pool-error').textContent).toContain('5');
		expect(screen.queryByTestId('question-card')).toBeNull();
	});
});
