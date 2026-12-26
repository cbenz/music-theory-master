import 'fake-indexeddb/auto';
import { render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('$app/paths', () => ({
	resolve: (path: string, params: Record<string, string> = {}) =>
		path.replace(/\[(\w+)\]/g, (_, key: string) => params[key] ?? '')
}));
vi.mock('$app/state', () => ({
	page: { params: { topicId: 'note-names' }, url: new URL('http://localhost/topics/note-names') }
}));
import {
	contentCatalog,
	createDefaultUserData,
	recordQuizResult,
	setTopicStatus,
	type Question,
	type UserData
} from '#lib/domain/index.ts';
import { userDataStore } from '#lib/state/user-data.svelte.ts';
import TopicPage from './+page.svelte';

function question(topicId = 'note-names'): Question {
	return {
		id: `topic-page-award-${topicId}`,
		topicId,
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Prompt' },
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

function completedData(correctCount = 10, totalCount = 10): UserData {
	const results = Array.from({ length: totalCount }, (_, index) => ({
		question: question(),
		correct: index < correctCount
	}));
	let data = recordQuizResult(contentCatalog, createDefaultUserData('en'), 'note-names', {
		at: '2026-12-24T10:00:00.000Z',
		questionResults: results
	});
	const progress = data.topicProgress['note-names'];
	data = {
		...data,
		topicProgress: {
			...data.topicProgress,
			'note-names': {
				...progress,
				tutorial: { status: 'done', steps: {}, completedAtLeastOnce: true }
			}
		}
	};
	return data;
}

beforeEach(() => {
	userDataStore.data = createDefaultUserData('en');
	userDataStore.ready = true;
	userDataStore.storageUnavailable = false;
});

describe('Topic page progress and Award indicators', () => {
	it('shows status and score on 10 for a never-started Topic', async () => {
		render(TopicPage);
		await waitFor(() => expect(screen.getByTestId('topic-page')).toBeTruthy());

		expect(screen.getByTestId('topic-status-badge').textContent).toContain('Not started');
		expect(screen.getByTestId('topic-best-score').textContent).toContain('—');
		const award = screen.getByTestId('topic-award');
		expect(award.getAttribute('data-award')).toBe('none');
		expect(screen.getByTestId('topic-award-tier').textContent).toContain('No award yet');
		expect(screen.getByTestId('topic-award-streak').textContent).toContain('0 / 10');
	});

	it('shows In progress status and score on 10 after an incomplete quiz session', async () => {
		userDataStore.data = setTopicStatus(completedData(5, 10), 'note-names', 'in-progress');
		render(TopicPage);
		await waitFor(() => expect(screen.getByTestId('topic-page')).toBeTruthy());

		expect(screen.getByTestId('topic-status-badge').textContent).toContain('In progress');
		expect(screen.getByTestId('topic-best-score').textContent).toContain('5 / 10');
		expect(screen.getByTestId('topic-award-streak').textContent).toContain('0 / 10');
	});

	it('shows Done status, best score on 10, Award tier and streak progress for a completed Topic', async () => {
		userDataStore.data = completedData(10, 10);
		render(TopicPage);
		await waitFor(() => expect(screen.getByTestId('topic-page')).toBeTruthy());

		expect(screen.getByTestId('topic-status-badge').textContent).toContain('Done');
		expect(screen.getByTestId('topic-best-score').textContent).toContain('10 / 10');
		const award = screen.getByTestId('topic-award');
		expect(award.getAttribute('data-award')).toBe('bronze');
		expect(screen.getByTestId('topic-award-tier').textContent).toContain('Bronze');
		expect(screen.getByTestId('topic-award-streak').textContent).toContain('10 / 20');
	});
});
