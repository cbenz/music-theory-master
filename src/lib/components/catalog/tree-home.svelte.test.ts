import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
vi.mock('$app/paths', () => ({
	resolve: (path: string, params: Record<string, string> = {}) =>
		path.replace(/\[(\w+)\]/g, (_, key: string) => params[key] ?? '')
}));
vi.mock('$app/state', () => ({
	page: { url: new URL('http://localhost/') }
}));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
import { createDefaultUserData, type UserData } from '#lib/domain/index.ts';
import Home from './Home.svelte';
import SectionOverview from './SectionOverview.svelte';
import Tree from './Tree.svelte';

function withTutorialDone(data: UserData, topicId: string): UserData {
	return {
		...data,
		topicProgress: {
			...data.topicProgress,
			[topicId]: {
				topicId,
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

describe('home navigation', () => {
	it('shows the three calls to action with their targets', async () => {
		const data = withTutorialDone(createDefaultUserData('en'), 'frequency');
		render(Home, { data });
		await waitFor(() => expect(screen.getByTestId('home')).toBeTruthy());

		expect(screen.getByTestId('home-next-tutorial').getAttribute('href')).toBe(
			'/topics/sound-colour/tutorial'
		);
		expect(screen.getByTestId('home-new-quiz').getAttribute('href')).toBe('/topics/frequency/quiz');
		expect(screen.getByTestId('home-review').getAttribute('href')).toBe('/review');
	}, 20_000);

	it('falls back to Review for the new quiz CTA when no eligible quiz remains', async () => {
		render(Home, { data: createDefaultUserData('en') });
		await waitFor(() => expect(screen.getByTestId('home')).toBeTruthy());

		expect(screen.getByTestId('home-next-tutorial').getAttribute('href')).toBe(
			'/topics/frequency/tutorial'
		);
		expect(screen.getByTestId('home-new-quiz').getAttribute('href')).toBe('/review');
		expect(screen.getByTestId('home-review').getAttribute('href')).toBe('/review');
	}, 20_000);
});

describe('tree', () => {
	it('opens and closes Section cards and links Topics and Sections to their v3 routes', async () => {
		render(Tree);
		await waitFor(() => expect(screen.getByTestId('tree')).toBeTruthy());

		const intervals = screen.getByTestId('section-card-intervals-section');
		expect(intervals.getAttribute('data-expanded')).toBe('false');
		await fireEvent.click(intervals);
		expect(intervals.getAttribute('data-expanded')).toBe('true');
		await fireEvent.click(screen.getByTestId('section-toggle-intervals-section'));
		expect(intervals.getAttribute('data-expanded')).toBe('false');

		await fireEvent.click(screen.getByTestId('tree-open-all'));
		expect(screen.getByTestId('section-card-sound-acoustics').getAttribute('data-expanded')).toBe(
			'true'
		);
		await fireEvent.click(screen.getByTestId('tree-close-all'));
		expect(screen.getByTestId('section-card-sound-acoustics').getAttribute('data-expanded')).toBe(
			'false'
		);

		expect(screen.getByTestId('section-title-intervals-section').getAttribute('href')).toBe(
			'/sections/intervals-section'
		);
		expect(screen.getByTestId('topic-title-note-names').getAttribute('href')).toBe(
			'/topics/note-names'
		);
		expect(screen.getByTestId('topic-tutorial-note-names').getAttribute('href')).toBe(
			'/topics/note-names/tutorial'
		);
		expect(screen.getByTestId('topic-quiz-note-names').getAttribute('href')).toBe(
			'/topics/note-names/quiz'
		);
		expect(screen.queryByTestId('topic-explorer-note-names')).toBeNull();
		expect(screen.getByTestId('section-explorer-notes')).toBeTruthy();
		expect(screen.getByTestId('section-quiz-scales-keys').getAttribute('href')).toBe(
			'/sections/scales-keys/quiz'
		);
	}, 20_000);

	it('keeps Done disabled until a Tutorial has been completed and opens virtual collections as Topics', async () => {
		render(Tree);
		await waitFor(() => expect(screen.getByTestId('tree')).toBeTruthy());

		expect(screen.getByTestId('section-title-representations').getAttribute('href')).toBe(
			'/sections/representations'
		);
		await fireEvent.click(screen.getByTestId('section-toggle-representations'));
		expect(screen.getByTestId('collection-title-virtual-keyboard').getAttribute('href')).toBe(
			'/topics/virtual-keyboard'
		);
		expect(screen.getByTestId('collection-tutorial-virtual-keyboard').getAttribute('href')).toBe(
			'/topics/virtual-keyboard/tutorial'
		);
		expect(screen.getByTestId('collection-quiz-virtual-keyboard').getAttribute('href')).toBe(
			'/topics/virtual-keyboard/quiz'
		);

		await fireEvent.click(screen.getByTestId('status-menu-note-names'));
		await waitFor(() =>
			expect(screen.getByTestId('status-done-note-names').getAttribute('aria-disabled')).toBe(
				'true'
			)
		);
	}, 20_000);

	it('expands, highlights and reveals the owning Topic from a highlight target', async () => {
		render(Tree, { highlightId: 'intervals' });
		await waitFor(() => expect(screen.getByTestId('tree')).toBeTruthy());

		expect(screen.getByTestId('section-card-intervals-section').getAttribute('data-expanded')).toBe(
			'true'
		);
		expect(screen.getByTestId('topic-row-intervals').getAttribute('data-highlighted')).toBe('true');
	}, 20_000);
});

describe('section overview', () => {
	it('lists ordered Topics with Tutorial and Quiz links, the Section quiz and Explore dropdown', async () => {
		render(SectionOverview, { sectionId: 'notes', data: createDefaultUserData('en') });
		await waitFor(() => expect(screen.getByTestId('section-page')).toBeTruthy());

		expect(screen.getByRole('heading', { level: 1, name: 'Notes' })).toBeTruthy();
		const topicRows = screen.getAllByTestId(/^section-topic-row-/);
		expect(topicRows[0].getAttribute('data-testid')).toBe('section-topic-row-frequency-to-note');

		const row = screen.getByTestId('section-topic-row-note-names');
		expect(
			row.querySelector('[data-testid="section-topic-link-note-names"]')?.getAttribute('href')
		).toBe('/topics/note-names');
		expect(
			row.querySelector('[data-testid="section-topic-tutorial-note-names"]')?.getAttribute('href')
		).toBe('/topics/note-names/tutorial');
		expect(
			row.querySelector('[data-testid="section-topic-quiz-note-names"]')?.getAttribute('href')
		).toBe('/topics/note-names/quiz');
		expect(screen.getByTestId('section-page-quiz').getAttribute('href')).toBe(
			'/sections/notes/quiz'
		);
		expect(screen.getByTestId('section-page-explorer')).toBeTruthy();
	}, 20_000);

	it('shows virtual representation Topics under the Representations Section', async () => {
		render(SectionOverview, { sectionId: 'representations', data: createDefaultUserData('en') });
		await waitFor(() => expect(screen.getByTestId('section-page')).toBeTruthy());

		expect(screen.getByTestId('section-topic-link-virtual-keyboard').getAttribute('href')).toBe(
			'/topics/virtual-keyboard'
		);
		expect(screen.getByTestId('section-topic-tutorial-virtual-keyboard').getAttribute('href')).toBe(
			'/topics/virtual-keyboard/tutorial'
		);
		expect(screen.getByTestId('section-topic-quiz-virtual-keyboard').getAttribute('href')).toBe(
			'/topics/virtual-keyboard/quiz'
		);
	}, 20_000);
});
