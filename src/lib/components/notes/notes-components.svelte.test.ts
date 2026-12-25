import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import FrequencyNoteSlider from './FrequencyNoteSlider.svelte';
import NoteFrequencyButtons from './NoteFrequencyButtons.svelte';
import NoteLengthSlider from './NoteLengthSlider.svelte';
import VolumeNuances from './VolumeNuances.svelte';

vi.mock('#lib/audio/note-player.ts', () => ({
	playFrequencyHz: vi.fn(),
	playNoteInfo: vi.fn()
}));

describe('notes components', () => {
	it('updates the displayed seconds and category as the length slider moves', async () => {
		render(NoteLengthSlider, { initialSeconds: 0.5 });
		expect(screen.getByTestId('note-length-seconds').textContent).toBe('0.5 s');
		expect(screen.getByTestId('note-length-category').textContent).toBe('Short');

		await fireEvent.input(screen.getByTestId('note-length-slider'), { target: { value: '2.5' } });

		expect(screen.getByTestId('note-length-seconds').textContent).toBe('2.5 s');
		expect(screen.getByTestId('note-length-category').textContent).toBe('Long');
	});

	it('selects volume nuances and updates the amplitude', async () => {
		render(VolumeNuances);
		await fireEvent.click(screen.getByTestId('nuance-button-pp'));
		expect(screen.getByTestId('volume-amplitude').textContent).toBe('15 %');
		await fireEvent.click(screen.getByTestId('nuance-button-ff'));
		expect(screen.getByTestId('volume-amplitude').textContent).toBe('100 %');
	});

	it('snaps the frequency-to-note slider and shows the offset when unsnapped', async () => {
		render(FrequencyNoteSlider);
		expect(screen.getByTestId('frequency-note-hz').textContent).toBe('440 Hz');
		expect(screen.getByTestId('frequency-note-name').textContent).toBe('A4');
		expect(screen.getByTestId('frequency-note-snap-toggle').getAttribute('aria-pressed')).toBe(
			'true'
		);

		await fireEvent.click(screen.getByTestId('frequency-note-snap-toggle'));
		await fireEvent.input(screen.getByTestId('frequency-note-slider'), {
			target: { value: '450' }
		});
		expect(screen.getByTestId('frequency-note-hz').textContent).toBe('450 Hz');
		expect(screen.getByTestId('frequency-note-offset')).toBeTruthy();

		await fireEvent.click(screen.getByTestId('frequency-note-snap-toggle'));
		expect(screen.getByTestId('frequency-note-hz').textContent).toBe('440 Hz');
		expect(screen.queryByTestId('frequency-note-offset')).toBeNull();
	});

	it('toggles Hz labels and selects notes in the frequency buttons block', async () => {
		render(NoteFrequencyButtons);
		expect(screen.getByTestId('note-frequency-selected').textContent?.trim()).toBe('A4');
		expect(screen.getByTestId('note-frequency-button-A4').textContent).toContain('Hz');

		await fireEvent.click(screen.getByTestId('note-frequency-hz-toggle'));
		expect(screen.getByTestId('note-frequency-hz-toggle').getAttribute('aria-pressed')).toBe(
			'false'
		);
		expect(screen.getByTestId('note-frequency-button-A4').textContent).not.toContain('Hz');

		await fireEvent.click(screen.getByTestId('note-frequency-button-A3'));
		expect(screen.getByTestId('note-frequency-selected').textContent?.trim()).toBe('A3');
	});
});
