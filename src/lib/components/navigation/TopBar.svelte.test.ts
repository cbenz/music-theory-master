import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
vi.mock('$app/state', () => ({
	page: { url: new URL('http://localhost/topics/note-names/tutorial') }
}));
import TopBar from './TopBar.svelte';

describe('TopBar', () => {
	it('links the brand mark to the home and exposes About directly in the top bar', async () => {
		render(TopBar, { dueCount: 0 });

		const logo = screen.getByRole('link', { name: 'Music Theory Master' });
		expect(logo.getAttribute('href')).toBe('/');
		const brandIcon = logo.querySelector('[data-testid="brand-icon"]');
		expect(brandIcon).toBeTruthy();
		expect(brandIcon?.querySelector('svg.lucide-music')).toBeTruthy();

		const about = screen.getByTestId('topbar-about-link');
		expect(about.getAttribute('href')).toBe('/about');
		expect(about.textContent?.trim()).toBe('About');

		const bench = screen.getByTestId('topbar-bench-link');
		expect(bench.getAttribute('href')).toBe('/bench');
		expect(bench.textContent?.trim()).toBe('Visual bench');

		await fireEvent.click(screen.getByTestId('user-menu-trigger'));
		await waitFor(() => expect(screen.getByTestId('user-menu-favorites')).toBeTruthy());
		const customQuiz = screen.getByTestId('user-menu-custom-quiz');
		expect(customQuiz.getAttribute('href')).toBe('/custom-quiz');
		expect(customQuiz.textContent?.trim()).toBe('Custom quiz');
		expect(screen.queryByTestId('user-menu-about')).toBeNull();
	});

	it('opens the report dialog prefilled with the current URL, Topic, activity and locale', async () => {
		render(TopBar, { dueCount: 0 });
		await fireEvent.click(screen.getByTestId('report-flag'));
		await waitFor(() => expect(screen.getByTestId('report-flag-dialog')).toBeTruthy());

		const block = screen.getByTestId<HTMLTextAreaElement>('report-flag-block').value;
		expect(block).toContain('- URL: http://localhost/topics/note-names/tutorial');
		expect(block).toContain('- Locale: en');
		expect(block).toContain('- Topic: Note names');
		expect(block).toContain('- Activity: Tutorial');
	});
});
