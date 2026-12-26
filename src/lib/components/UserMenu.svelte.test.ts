import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
import UserMenu from './UserMenu.svelte';

describe('UserMenu', () => {
	it('exposes Favorites, Review and Settings only, with the due review count', async () => {
		render(UserMenu, { dueCount: 1 });
		await fireEvent.click(screen.getByTestId('user-menu-trigger'));
		await waitFor(() => expect(screen.getByTestId('user-menu-favorites')).toBeTruthy());
		expect(screen.getByTestId('user-menu-favorites').getAttribute('href')).toBe('/favorites');
		expect(screen.getByTestId('user-menu-review').getAttribute('href')).toBe('/review');
		expect(screen.getByTestId('user-menu-settings').getAttribute('href')).toBe('/settings');
		expect(screen.getByTestId('user-menu-review-due-count').textContent).toBe('1');
		expect(screen.queryByTestId('user-menu-pinned')).toBeNull();
		expect(screen.queryByTestId('user-menu-data')).toBeNull();
	});
});
