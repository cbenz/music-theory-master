import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('$app/paths', () => ({
	resolve: (path: string, params: Record<string, string> = {}) =>
		path.replace(/\[(\w+)\]/g, (_, key: string) => params[key] ?? '')
}));
vi.mock('$app/state', () => ({
	page: { url: new URL('http://localhost/') }
}));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
import {
	createDefaultUserData,
	isFavoriteTopic,
	setTopicStatus,
	starCustomQuiz,
	starFavoriteTopic,
	type CustomQuizConfig
} from '#lib/domain/index.ts';
import { userDataStore } from '#lib/state/user-data.svelte.ts';
import Favorites from './Favorites.svelte';
import Home from './Home.svelte';
import Tree from './Tree.svelte';

beforeEach(() => {
	userDataStore.data = createDefaultUserData('en');
	userDataStore.ready = true;
	userDataStore.storageUnavailable = false;
});

describe('Favorite Topic toggle', () => {
	it('stars and unstars a Topic from its row', async () => {
		render(Tree);
		await waitFor(() => expect(screen.getByTestId('tree')).toBeTruthy());

		const toggle = screen.getByTestId('favorite-toggle-note-names');
		expect(toggle.getAttribute('aria-pressed')).toBe('false');
		await fireEvent.click(toggle);

		await waitFor(() =>
			expect(screen.getByTestId('favorite-toggle-note-names').getAttribute('aria-pressed')).toBe(
				'true'
			)
		);
		expect(isFavoriteTopic(userDataStore.data!, 'note-names')).toBe(true);

		await fireEvent.click(screen.getByTestId('favorite-toggle-note-names'));
		await waitFor(() =>
			expect(screen.getByTestId('favorite-toggle-note-names').getAttribute('aria-pressed')).toBe(
				'false'
			)
		);
		expect(isFavoriteTopic(userDataStore.data!, 'note-names')).toBe(false);
	}, 20_000);
});

describe('home Section list filters', () => {
	it('filters by Favorites and status without hiding matching Topics', async () => {
		let data = starFavoriteTopic(createDefaultUserData('en'), 'note-names');
		data = setTopicStatus(data, 'frequency', 'in-progress');
		userDataStore.data = data;

		render(Home);
		await waitFor(() => expect(screen.getByTestId('home')).toBeTruthy());

		await fireEvent.click(screen.getByTestId('tree-filter-favorites'));
		await waitFor(() =>
			expect(screen.getByTestId('tree-filter-favorites').getAttribute('aria-pressed')).toBe('true')
		);
		expect(screen.getByTestId('topic-row-note-names')).toBeTruthy();
		expect(screen.queryByTestId('topic-row-frequency')).toBeNull();

		await fireEvent.change(screen.getByTestId('tree-filter-status'), {
			target: { value: 'in-progress' }
		});
		await waitFor(() => expect(screen.getByTestId('tree-filter-empty')).toBeTruthy());

		await fireEvent.click(screen.getByTestId('tree-filter-favorites'));
		await waitFor(() => expect(screen.getByTestId('topic-row-frequency')).toBeTruthy());
		expect(screen.queryByTestId('topic-row-note-names')).toBeNull();
	}, 20_000);

	it('shows all Topics again when the filters are cleared', async () => {
		render(Home);
		await waitFor(() => expect(screen.getByTestId('home')).toBeTruthy());

		await fireEvent.click(screen.getByTestId('tree-filter-favorites'));
		await waitFor(() => expect(screen.getByTestId('tree-filter-empty')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('tree-filter-favorites'));

		await waitFor(() => expect(screen.getByTestId('topic-row-frequency')).toBeTruthy());
		expect(screen.getByTestId('topic-row-note-names')).toBeTruthy();
	}, 20_000);
});

describe('Favorites page content', () => {
	it('lists starred Topics with their links and keeps space for Custom quizzes', async () => {
		let data = starFavoriteTopic(createDefaultUserData('en'), 'note-names');
		data = starFavoriteTopic(data, 'frequency');
		render(Favorites, { data });
		await waitFor(() => expect(screen.getByTestId('favorites-topics-section')).toBeTruthy());

		expect(screen.getByTestId('favorite-topic-note-names').textContent).toContain('Note names');
		expect(screen.getByTestId('favorite-topic-link-frequency').getAttribute('href')).toBe(
			'/topics/frequency'
		);
		expect(screen.getByTestId('favorites-custom-quizzes-section')).toBeTruthy();
		expect(screen.getByTestId('favorites-build-custom-quiz').getAttribute('href')).toBe(
			'/custom-quiz/create'
		);
		expect(screen.getByTestId('favorites-custom-quizzes-placeholder')).toBeTruthy();
		expect(screen.queryByTestId('favorites-empty')).toBeNull();
	}, 20_000);

	it('shows an empty message when no Topic is starred', async () => {
		render(Favorites, { data: createDefaultUserData('en') });
		await waitFor(() => expect(screen.getByTestId('favorites-topics-section')).toBeTruthy());

		expect(screen.getByTestId('favorites-empty')).toBeTruthy();
		expect(screen.getByTestId('favorites-custom-quizzes-section')).toBeTruthy();
	}, 20_000);
});

describe('Favorites Custom quizzes section', () => {
	it('lists starred Custom quizzes with a preparation link and unstars to delete them', async () => {
		const config: CustomQuizConfig = {
			title: 'Accords majeurs',
			generators: [
				{
					kind: 'chord',
					constraints: { roots: ['C', 'D'], types: ['major', 'minor'], inversions: [0] }
				}
			],
			classification: {
				perception: ['read'],
				production: ['designate'],
				format: ['discriminate']
			},
			representations: ['keyboard'],
			length: 2,
			difficulty: 'medium'
		};
		let data = starCustomQuiz(createDefaultUserData('en'), config);
		const id = data.favorites.customQuizzes[0].id;
		data = {
			...data,
			favorites: {
				...data.favorites,
				customQuizzes: data.favorites.customQuizzes.map((quiz) => ({
					...quiz,
					stats: { attempts: 2, bestScore: 8, lastSessionAt: '2026-12-24T10:00:00.000Z' }
				}))
			}
		};
		userDataStore.data = data;
		render(Favorites);
		await waitFor(() => expect(screen.getByTestId('favorites-custom-quizzes-list')).toBeTruthy());

		expect(screen.getByTestId(`favorite-custom-quiz-link-${id}`).getAttribute('href')).toBe(
			`/custom-quiz?quiz=${id}`
		);
		expect(screen.getByTestId(`favorite-custom-quiz-${id}`).textContent).toContain(
			'Accords majeurs'
		);
		expect(screen.getByTestId(`favorite-custom-quiz-${id}`).textContent).toContain('8 / 10');

		await fireEvent.click(screen.getByTestId(`custom-quiz-favorite-toggle-${id}`));
		await waitFor(() =>
			expect(screen.getByTestId('favorites-custom-quizzes-placeholder')).toBeTruthy()
		);
		expect(userDataStore.data?.favorites.customQuizzes).toEqual([]);
	}, 20_000);
});
