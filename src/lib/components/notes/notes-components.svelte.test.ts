import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import FrequencyNoteSlider from './FrequencyNoteSlider.svelte';
import PitchClassSlider from './PitchClassSlider.svelte';
import NoteFrequencyButtons from './NoteFrequencyButtons.svelte';
import NoteLengthSlider from './NoteLengthSlider.svelte';
import VolumeNuances from './VolumeNuances.svelte';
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

describe('notes components', () => {
	it('updates the displayed seconds and category as the length slider moves', async () => {
		render(NoteLengthSlider, { initialSeconds: 0.5 });
		expect(screen.getByTestId('note-length-seconds').textContent).toBe('0.5 s');
		expect(screen.getByTestId('note-length-category').textContent).toBe('Short');

		await fireEvent.input(screen.getByTestId('note-length-slider'), { target: { value: '2.5' } });

		expect(screen.getByTestId('note-length-seconds').textContent).toBe('2.5 s');
		expect(screen.getByTestId('note-length-category').textContent).toBe('Long');
	});

	it('plays the selected length through the injected audio port', async () => {
		render(NoteLengthSlider, { initialSeconds: 0.5 });
		await fireEvent.click(screen.getByTestId('note-length-play'));
		expect(audio.calls).toContainEqual({
			method: 'playFrequencyHz',
			args: [440, { duration: 0.5 }]
		});
	});

	it('selects volume nuances and updates the amplitude', async () => {
		render(VolumeNuances);
		await fireEvent.click(screen.getByTestId('nuance-button-pp'));
		expect(screen.getByTestId('volume-amplitude').textContent).toBe('15 %');
		await fireEvent.click(screen.getByTestId('nuance-button-ff'));
		expect(screen.getByTestId('volume-amplitude').textContent).toBe('100 %');
		await fireEvent.click(screen.getByTestId('volume-play'));
		expect(audio.calls.some((call) => call.method === 'playFrequencyHz')).toBe(true);
	});

	it('shares the slider primitive and block layout between frequency and pitch-class sliders', () => {
		render(FrequencyNoteSlider);
		expect(document.querySelector('[data-slider-block]')).toBeTruthy();
		expect(document.querySelector('[data-slot="slider"]')).toBeTruthy();
	});

	it('plays each of the 12 pitch classes from C4 to B4 as the pitch-class slider moves', async () => {
		render(PitchClassSlider);
		const slider = screen.getByTestId('pitch-class-slider');
		expect(slider.getAttribute('min')).toBe('0');
		expect(slider.getAttribute('max')).toBe('11');
		expect(slider.getAttribute('step')).toBe('1');
		expect(document.querySelector('[data-slider-block]')).toBeTruthy();
		expect(document.querySelector('[data-slot="slider"]')).toBeTruthy();

		const noteIds = ['C4', 'C#4', 'D4', 'D#4', 'E4', 'F4', 'F#4', 'G4', 'G#4', 'A4', 'A#4', 'B4'];
		for (let index = 0; index < noteIds.length; index += 1) {
			await fireEvent.input(slider, { target: { value: String(index) } });
		}
		const played = audio.calls
			.filter((call) => call.method === 'playNote')
			.map((call) => (call.args[0] as { id?: string }).id);
		expect(played).toEqual(noteIds);
		expect(screen.getByTestId('pitch-class-note').getAttribute('data-note-id')).toBe('B4');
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

		await fireEvent.click(screen.getByTestId('frequency-note-play'));
		expect(audio.calls).toContainEqual({
			method: 'playFrequencyHz',
			args: [440]
		});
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
		expect(audio.calls.some((call) => call.method === 'playNote')).toBe(true);
	});
});
