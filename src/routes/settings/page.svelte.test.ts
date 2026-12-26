import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configurePorts, resetPorts } from '#lib/audio/ports.ts';
import { createFakeAudioPort, createFakeClock } from '#lib/testing/ports.ts';
import { createDefaultUserData } from '#lib/domain/index.ts';
import { userDataStore } from '#lib/state/user-data.svelte.ts';
import SettingsPage from './+page.svelte';

vi.mock('$app/paths', () => ({
	resolve: (path: string, params: Record<string, string> = {}) =>
		path.replace(/\[(\w+)\]/g, (_, key: string) => params[key] ?? '')
}));

beforeEach(() => {
	configurePorts({ audio: createFakeAudioPort(), clock: createFakeClock(0) });
	userDataStore.data = createDefaultUserData('en');
	userDataStore.ready = true;
	userDataStore.storageUnavailable = false;
});

afterEach(() => {
	vi.restoreAllMocks();
	resetPorts();
});

describe('Settings page', () => {
	it('renders the display, representations and data sections and updates note naming previews', async () => {
		render(SettingsPage);
		await waitFor(() => expect(screen.getByTestId('settings-page')).toBeTruthy());

		expect(screen.getByRole('heading', { level: 3, name: 'Display' })).toBeTruthy();
		expect(screen.getByRole('heading', { level: 3, name: 'Representations' })).toBeTruthy();
		expect(screen.getByRole('heading', { level: 3, name: 'Data' })).toBeTruthy();

		expect(screen.getByTestId('note-naming-letters').getAttribute('aria-pressed')).toBe('true');
		expect(screen.getByTestId('note-representation-key-C4').textContent).toContain('C');
		expect(screen.getByTestId('keyboard-names-inheritance').textContent).toContain('Letters');

		await fireEvent.click(screen.getByTestId('note-naming-solfege'));
		await waitFor(() =>
			expect(screen.getByTestId('note-naming-solfege').getAttribute('aria-pressed')).toBe('true')
		);
		expect(screen.getByTestId('note-representation-key-C4').textContent).toContain('Do');
		expect(screen.getByTestId('keyboard-names-inheritance').textContent).toContain('Solfège');

		await fireEvent.click(screen.getByTestId('keyboard-note-names-switch'));
		await waitFor(() =>
			expect(screen.getByTestId('keyboard-note-names-switch').getAttribute('data-state')).toBe(
				'unchecked'
			)
		);
		expect(screen.getByTestId('note-representation-key-C4').textContent).not.toContain('Do');
		expect(userDataStore.data?.settings).toMatchObject({
			noteNaming: 'solfege',
			keyboardNoteNames: false
		});

		await fireEvent.click(screen.getByTestId('keyboard-note-names-switch'));
		await waitFor(() =>
			expect(screen.getByTestId('note-representation-key-C4').textContent).toContain('Do')
		);

		await fireEvent.click(screen.getByTestId('hide-staff-toggle'));
		await waitFor(() => expect(userDataStore.data?.settings.hideStaff).toBe(true));
	});

	it('explains note naming and keyboard note names in help popovers', async () => {
		render(SettingsPage);
		await waitFor(() => expect(screen.getByTestId('settings-page')).toBeTruthy());

		await fireEvent.click(screen.getByTestId('note-naming-help-trigger'));
		const noteHelp = await waitFor(() => screen.getByTestId('note-naming-help-content'));
		expect(noteHelp.textContent).toContain('Letters or solfège');
		await fireEvent.keyDown(document, { key: 'Escape' });
		await waitFor(() => expect(screen.queryByTestId('note-naming-help-content')).toBeNull());

		await fireEvent.click(screen.getByTestId('keyboard-names-help-trigger'));
		const keyboardHelp = await waitFor(() => screen.getByTestId('keyboard-names-help-content'));
		expect(keyboardHelp.textContent).toContain('local toggle');
	});
});
