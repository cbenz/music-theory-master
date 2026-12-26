import { render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configurePorts, resetPorts } from '#lib/audio/ports.ts';
import { createFakeAudioPort, createFakeClock } from '#lib/testing/ports.ts';
import { createDefaultUserData } from '#lib/domain/index.ts';
import { userDataStore } from '#lib/state/user-data.svelte.ts';

const mockPage = vi.hoisted(() => ({
	params: { activityId: 'explore-note-names' },
	url: new URL('http://localhost/explore/explore-note-names')
}));

vi.mock('$app/paths', () => ({
	resolve: (path: string, params: Record<string, string> = {}) =>
		path.replace(/\[(\w+)\]/g, (_, key: string) => params[key] ?? '')
}));
vi.mock('$app/state', () => ({ page: mockPage }));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));

import ExplorePage from './+page.svelte';

beforeEach(() => {
	configurePorts({ audio: createFakeAudioPort(), clock: createFakeClock(0) });
	userDataStore.data = {
		...createDefaultUserData('en'),
		settings: { hideStaff: false, noteNaming: 'solfege', keyboardNoteNames: true }
	};
	userDataStore.ready = true;
	userDataStore.storageUnavailable = false;
	mockPage.params.activityId = 'explore-note-names';
	mockPage.url = new URL('http://localhost/explore/explore-note-names');
});

afterEach(() => {
	vi.restoreAllMocks();
	resetPorts();
});

describe('Explore page', () => {
	it('applies the saved note naming to the note-names explorer and records the visit', async () => {
		render(ExplorePage);
		await waitFor(() =>
			expect(screen.getByTestId('explore-note-name').textContent).toContain('Do4')
		);
		expect(screen.getByTestId('note-representation-key-C4').textContent).toContain('Do');
		expect(screen.getByTestId('explore-back').getAttribute('href')).toBe('/sections/notes');

		await waitFor(() =>
			expect(userDataStore.data?.exploreVisits['explore-note-names']?.visited).toBe(true)
		);
	});

	it('renders the chords explore tool with its default chord', async () => {
		mockPage.params.activityId = 'explore-chords';
		mockPage.url = new URL('http://localhost/explore/explore-chords');

		render(ExplorePage);
		await waitFor(() => expect(screen.getByTestId('chord-explore-symbol').textContent).toBe('C'));
		expect(screen.getByTestId('chord-explore-notes').textContent).toContain('C · E · G');
		expect(screen.getByTestId('explore-back').getAttribute('href')).toBe(
			'/sections/chords-section'
		);
	});
});
