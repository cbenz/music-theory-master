import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
import UserMenu from './UserMenu.svelte';

describe('UserMenu', () => {
	it('exposes Favorites, Review and Settings only, with the due review count', async () => {
		render(UserMenu, { dueCount: 1 });
		const trigger = screen.getByTestId('user-menu-trigger');
		expect(trigger.querySelector('svg.lucide-user-round')).toBeTruthy();
		expect(trigger.textContent?.trim()).toBe('');

		await fireEvent.click(trigger);
		await waitFor(() => expect(screen.getByTestId('user-menu-favorites')).toBeTruthy());
		expect(screen.getByTestId('user-menu-favorites').getAttribute('href')).toBe('/favorites');
		expect(screen.getByTestId('user-menu-review').getAttribute('href')).toBe('/review');
		expect(screen.getByTestId('user-menu-settings').getAttribute('href')).toBe('/settings');
		expect(screen.getByTestId('user-menu-review-due-count').textContent).toBe('1');
		expect(screen.getByTestId('user-menu-favorites').querySelector('svg.lucide-star')).toBeTruthy();
		expect(screen.getByTestId('user-menu-review').querySelector('svg.lucide-history')).toBeTruthy();
		expect(
			screen.getByTestId('user-menu-settings').querySelector('svg.lucide-settings')
		).toBeTruthy();
		expect(screen.queryByTestId('user-menu-pinned')).toBeNull();
		expect(screen.queryByTestId('user-menu-data')).toBeNull();
	});
});
