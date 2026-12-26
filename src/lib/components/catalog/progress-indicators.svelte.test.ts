import 'fake-indexeddb/auto';
import { render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
vi.mock('$app/paths', () => ({
	resolve: (path: string, params: Record<string, string> = {}) =>
		path.replace(/\[(\w+)\]/g, (_, key: string) => params[key] ?? '')
}));
vi.mock('$app/state', () => ({
	page: { url: new URL('http://localhost/') }
}));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
import {
	contentCatalog,
	createDefaultUserData,
	recordQuizResult,
	setTopicStatus,
	type Question,
	type UserData
} from '#lib/domain/index.ts';
import Favorites from './Favorites.svelte';
import SectionOverview from './SectionOverview.svelte';
import Tree from './Tree.svelte';

function completedTopicData(topicId = 'note-names'): UserData {
	const question: Question = {
		id: `award-${topicId}`,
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
	let data = recordQuizResult(contentCatalog, createDefaultUserData('en'), topicId, {
		at: '2026-12-24T10:00:00.000Z',
		questionResults: Array.from({ length: 10 }, () => ({ question, correct: true }))
	});
	const progress = data.topicProgress[topicId];
	data = {
		...data,
		topicProgress: {
			...data.topicProgress,
			[topicId]: {
				...progress,
				tutorial: { status: 'done', steps: {}, completedAtLeastOnce: true }
			}
		}
	};
	return data;
}

describe('Topic progress indicators in lists', () => {
	it('shows status and score for never-started and in-progress Topics in the tree', async () => {
		const neverStarted = createDefaultUserData('en');
		const { unmount } = render(Tree, { data: neverStarted });
		await waitFor(() => expect(screen.getByTestId('tree')).toBeTruthy());
		expect(screen.getByTestId('topic-status-indicator-note-names').textContent).toContain(
			'Not started'
		);
		expect(screen.getByTestId('topic-score-indicator-note-names').textContent).toContain('—');
		expect(screen.queryByTestId('topic-award-indicator-note-names')).toBeNull();
		unmount();

		const inProgress = setTopicStatus(neverStarted, 'note-names', 'in-progress');
		render(Tree, { data: inProgress });
		await waitFor(() => expect(screen.getByTestId('tree')).toBeTruthy());
		expect(screen.getByTestId('topic-status-indicator-note-names').textContent).toContain(
			'In progress'
		);
		expect(screen.getByTestId('topic-score-indicator-note-names').textContent).toContain('—');
	}, 20_000);

	it('shows Done status, score on 10 and earned Award for a completed Topic', async () => {
		render(Tree, { data: completedTopicData() });
		await waitFor(() => expect(screen.getByTestId('tree')).toBeTruthy());

		expect(screen.getByTestId('topic-status-indicator-note-names').textContent).toContain('Done');
		expect(screen.getByTestId('topic-score-indicator-note-names').textContent).toContain(
			'Score 10 / 10'
		);
		const award = screen.getByTestId('topic-award-indicator-note-names');
		expect(award.getAttribute('data-award')).toBe('bronze');
		expect(award.textContent).toContain('Bronze');
	}, 20_000);

	it('shows the same indicators in Section pages and Favorites lists', async () => {
		const data = completedTopicData();
		const starred = {
			...data,
			favorites: { topicIds: ['note-names'], customQuizzes: [] }
		};
		const { unmount } = render(SectionOverview, { sectionId: 'notes', data: starred });
		await waitFor(() => expect(screen.getByTestId('section-page')).toBeTruthy());
		expect(screen.getByTestId('topic-status-indicator-note-names').textContent).toContain('Done');
		expect(screen.getByTestId('topic-score-indicator-note-names').textContent).toContain(
			'Score 10 / 10'
		);
		expect(screen.getByTestId('topic-award-indicator-note-names').textContent).toContain('Bronze');
		unmount();

		render(Favorites, { data: starred });
		await waitFor(() => expect(screen.getByTestId('favorites-content')).toBeTruthy());
		expect(screen.getByTestId('topic-status-indicator-note-names').textContent).toContain('Done');
		expect(screen.getByTestId('topic-score-indicator-note-names').textContent).toContain(
			'Score 10 / 10'
		);
	}, 20_000);
});
