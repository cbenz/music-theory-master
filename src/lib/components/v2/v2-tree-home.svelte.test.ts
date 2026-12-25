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
import GuidedHome from './GuidedHome.svelte';
import V2Tree from './V2Tree.svelte';

describe('v2 tree', () => {
	it('opens and closes Section cards and links Topics to their modes', async () => {
		render(V2Tree);
		await waitFor(() => expect(screen.getByTestId('v2-tree')).toBeTruthy());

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

		expect(screen.getByTestId('topic-title-note-names').getAttribute('href')).toBe(
			'/topics/note-names'
		);
		expect(screen.getByTestId('topic-tutorial-note-names').getAttribute('href')).toBe(
			'/tutorials/note-names'
		);
		expect(screen.getByTestId('topic-quiz-note-names').getAttribute('href')).toBe(
			'/topics/note-names/quiz'
		);
		expect(screen.getByTestId('topic-explorer-note-names').getAttribute('href')).toBe(
			'/explore/explore-note-names'
		);
		expect(screen.getByTestId('section-quiz-scales-keys').getAttribute('href')).toBe(
			'/quizzes/quiz-scales-keys-recap'
		);
	});

	it('keeps Done disabled until a Tutorial has been completed and opens virtual collections', async () => {
		render(V2Tree);
		await waitFor(() => expect(screen.getByTestId('v2-tree')).toBeTruthy());

		await fireEvent.click(screen.getByTestId('section-toggle-representations'));
		expect(screen.getByTestId('collection-title-virtual-keyboard').getAttribute('href')).toBe(
			'/tutorials/virtual-keyboard'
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
	});
});

describe('guided home', () => {
	it('shows the next tutorial CTA and switches between path and tree surfaces', async () => {
		render(GuidedHome);
		await waitFor(() => expect(screen.getByTestId('guided-home')).toBeTruthy());

		const nextTutorial = screen.getByTestId('next-tutorial');
		expect(nextTutorial.getAttribute('href')).toBe('/tutorials/frequency');
		expect(screen.queryByTestId('next-quiz')).toBeNull();
		expect(screen.getByTestId('guided-path-list')).toBeTruthy();
		expect(screen.queryByTestId('v2-tree')).toBeNull();

		await fireEvent.click(screen.getByTestId('surface-tree'));
		expect(screen.getByTestId('v2-tree')).toBeTruthy();
		expect(screen.queryByTestId('guided-path-list')).toBeNull();

		await fireEvent.click(screen.getByTestId('surface-path'));
		expect(screen.getByTestId('guided-path-list')).toBeTruthy();
	});
});
