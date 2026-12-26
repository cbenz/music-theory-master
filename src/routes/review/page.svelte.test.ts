import { render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultUserData, type Question, type UserData } from '#lib/domain/index.ts';
import { userDataStore } from '#lib/state/user-data.svelte.ts';

vi.mock('$app/paths', () => ({
	resolve: (path: string, params: Record<string, string> = {}) =>
		path.replace(/\[(\w+)\]/g, (_, key: string) => params[key] ?? '')
}));

import ReviewPage from './+page.svelte';

function reviewQuestion(): Question {
	return {
		id: 'review-shell-question',
		topicId: 'frequency',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Seeded question' },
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

function withTutorialDone(data: UserData): UserData {
	return {
		...data,
		topicProgress: {
			frequency: {
				topicId: 'frequency',
				tutorial: { status: 'done', steps: {}, completedAtLeastOnce: true },
				quiz: {
					status: 'not-started',
					attempts: 0,
					successes: 0,
					recentSessions: [],
					completedAtLeastOnce: false
				}
			}
		}
	};
}

beforeEach(() => {
	userDataStore.data = createDefaultUserData('en');
	userDataStore.ready = true;
	userDataStore.storageUnavailable = false;
});

describe('Review page shell', () => {
	it('shows the empty Mixed quiz message until a Tutorial is done', async () => {
		render(ReviewPage);
		await waitFor(() => expect(screen.getByTestId('review-shell')).toBeTruthy());

		expect(screen.getByTestId('quizzes-mixed-empty')).toBeTruthy();
		expect(screen.queryByTestId('quizzes-mixed-start')).toBeNull();
		expect(screen.queryByTestId('quizzes-due-summary')).toBeNull();
	});

	it('links to the Mixed quiz and summarizes due Review items once a Tutorial is done', async () => {
		userDataStore.data = {
			...withTutorialDone(createDefaultUserData('en')),
			reviewItems: [
				{
					id: 'review-shell-item',
					question: reviewQuestion(),
					intervalIndex: 0,
					dueAt: '2020-01-01T00:00:00.000Z',
					lastResult: 'fail'
				}
			]
		};
		render(ReviewPage);
		await waitFor(() => expect(screen.getByTestId('quizzes-mixed-start')).toBeTruthy());

		expect(screen.getByTestId('quizzes-mixed-start').getAttribute('href')).toBe('/review/mixed');
		expect(screen.getByTestId('quizzes-due-summary').textContent).toContain('1');
		expect(screen.getByTestId('review-back').getAttribute('href')).toBe('/');
	});
});
