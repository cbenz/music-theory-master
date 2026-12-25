import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
import UserMenu from './UserMenu.svelte';

describe('UserMenu', () => {
	it('exposes menu destinations and the due review count', async () => {
		render(UserMenu, { dueCount: 1 });
		await fireEvent.click(screen.getByTestId('user-menu-trigger'));
		await waitFor(() => expect(screen.getByTestId('user-menu-pinned')).toBeTruthy());
		expect(screen.getByTestId('user-menu-pinned').getAttribute('href')).toBe('/pinned');
		expect(screen.getByTestId('user-menu-review').getAttribute('href')).toBe('/quizzes');
		expect(screen.getByTestId('user-menu-data').getAttribute('href')).toBe('/settings#data');
		expect(screen.getByTestId('user-menu-settings').getAttribute('href')).toBe('/settings');
		expect(screen.getByTestId('user-menu-review-due-count').textContent).toBe('1');
	});
});
