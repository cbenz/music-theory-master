import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NotePlayground from './NotePlayground.svelte';
import { configurePorts, resetPorts } from '#lib/audio/ports.ts';
import { createFakeAudioPort, createFakeClock, type FakeAudioPort } from '#lib/testing/ports.ts';

let audio: FakeAudioPort;

beforeEach(() => {
	audio = createFakeAudioPort();
	configurePorts({ audio, clock: createFakeClock(0) });
});

afterEach(() => {
	resetPorts();
});

describe('NotePlayground keyboard naming', () => {
	it('hides key names when the activity override is false and the local toggle can show them', async () => {
		const onselect = vi.fn();
		render(NotePlayground, {
			representations: ['keyboard'],
			keyboardNoteNamesOverride: false,
			globalKeyboardNoteNames: true,
			allowKeyboardNoteNamesToggle: true,
			onselect
		});

		const key = screen.getByTestId('piano-key-C4');
		expect(key.textContent).not.toContain('C');
		expect(key.getAttribute('aria-label')).toMatch(/Key 1/);

		await fireEvent.click(screen.getByTestId('tutorial-keyboard-note-names-toggle'));
		expect(key.textContent).toContain('C');

		await fireEvent.click(screen.getByTestId('tutorial-keyboard-note-names-toggle'));
		expect(key.textContent).not.toContain('C');

		await fireEvent.click(key);
		expect(onselect).toHaveBeenCalled();
		expect(audio.calls.some((call) => call.method === 'playNote')).toBe(true);
	});
});
