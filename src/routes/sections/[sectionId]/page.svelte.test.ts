import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultUserData } from '#lib/domain/index.ts';
import { userDataStore } from '#lib/state/user-data.svelte.ts';

const mockPage = vi.hoisted(() => ({
	params: { sectionId: 'notes' },
	url: new URL('http://localhost/sections/notes')
}));

vi.mock('$app/paths', () => ({
	resolve: (path: string, params: Record<string, string> = {}) =>
		path.replace(/\[(\w+)\]/g, (_, key: string) => params[key] ?? '')
}));
vi.mock('$app/state', () => ({ page: mockPage }));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));

import SectionPage from './+page.svelte';

beforeEach(() => {
	userDataStore.data = createDefaultUserData('en');
	userDataStore.ready = true;
	userDataStore.storageUnavailable = false;
	mockPage.params.sectionId = 'notes';
	mockPage.url = new URL('http://localhost/sections/notes');
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('Section page', () => {
	it('shows its breadcrumb, back highlight target and Explore dropdown entries', async () => {
		render(SectionPage);
		await waitFor(() => expect(screen.getByTestId('section-page')).toBeTruthy());

		expect(screen.getByRole('heading', { level: 1, name: 'Notes' })).toBeTruthy();
		const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
		expect(breadcrumb.textContent).toContain('Topics');
		expect(breadcrumb.textContent).toContain('Notes');
		expect(screen.getByTestId('section-back').getAttribute('href')).toBe('/?highlight=notes');

		await fireEvent.click(screen.getByTestId('section-page-explorer'));
		await waitFor(() =>
			expect(screen.getByTestId('explorer-option-explore-note-names')).toBeTruthy()
		);
	});
});
