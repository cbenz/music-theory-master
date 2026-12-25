import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
vi.mock('#lib/audio/note-player.ts', () => ({
	playNoteInfo: vi.fn()
}));
import NotePlayground from './NotePlayground.svelte';

describe('NotePlayground keyboard naming', () => {
	it('hides key names when the activity override is false and the local toggle can show them', async () => {
		render(NotePlayground, {
			representations: ['keyboard'],
			keyboardNoteNamesOverride: false,
			globalKeyboardNoteNames: true,
			allowKeyboardNoteNamesToggle: true,
			onselect: vi.fn()
		});

		const key = screen.getByTestId('piano-key-C4');
		expect(key.textContent).not.toContain('C');
		expect(key.getAttribute('aria-label')).toMatch(/Key 1/);

		await fireEvent.click(screen.getByTestId('tutorial-keyboard-note-names-toggle'));
		expect(key.textContent).toContain('C');

		await fireEvent.click(screen.getByTestId('tutorial-keyboard-note-names-toggle'));
		expect(key.textContent).not.toContain('C');
	});
});
