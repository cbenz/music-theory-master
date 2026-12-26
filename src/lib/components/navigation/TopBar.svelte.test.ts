import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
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

		await fireEvent.click(screen.getByTestId('user-menu-trigger'));
		await waitFor(() => expect(screen.getByTestId('user-menu-favorites')).toBeTruthy());
		expect(screen.queryByTestId('user-menu-about')).toBeNull();
	});
});
