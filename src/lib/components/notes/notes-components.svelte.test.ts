import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import FrequencyNoteSlider from './FrequencyNoteSlider.svelte';
import PitchClassSlider from './PitchClassSlider.svelte';
import OctaveMatchSliders from './OctaveMatchSliders.svelte';
import InteractivePitchBlock from './InteractivePitchBlock.svelte';
import MovableStaffNote from './MovableStaffNote.svelte';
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
		expect(screen.getByTestId('frequency-note-snap-toggle').getAttribute('data-state')).toBe(
			'checked'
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
		expect(screen.getByTestId('note-frequency-hz-toggle').getAttribute('data-state')).toBe(
			'unchecked'
		);
		expect(screen.getByTestId('note-frequency-button-A4').textContent).not.toContain('Hz');

		await fireEvent.click(screen.getByTestId('note-frequency-button-A3'));
		expect(screen.getByTestId('note-frequency-selected').textContent?.trim()).toBe('A3');
		expect(audio.calls.some((call) => call.method === 'playNote')).toBe(true);
	});
});

describe('octave-match sliders block', () => {
	it('presents a readonly playable reference note and a selectable second slider', async () => {
		const selected: string[] = [];
		render(OctaveMatchSliders, {
			referenceNoteId: 'C4',
			onselect: (note: { id: string }) => selected.push(note.id)
		});

		const reference = screen.getByTestId<HTMLInputElement>('octave-match-reference-slider');
		expect(reference.disabled).toBe(true);
		expect(reference.getAttribute('aria-readonly')).toBe('true');
		expect(screen.getByTestId('octave-match-reference-note').getAttribute('data-note-id')).toBe(
			'C4'
		);
		expect(document.querySelectorAll('[data-slider-block]')).toHaveLength(2);
		expect(document.querySelectorAll('[data-slot="slider"]')).toHaveLength(2);

		await fireEvent.click(screen.getByTestId('octave-match-reference-play'));
		expect(
			audio.calls.some(
				(call) => call.method === 'playNote' && (call.args[0] as { id?: string }).id === 'C4'
			)
		).toBe(true);

		const target = screen.getByTestId<HTMLInputElement>('octave-match-target-slider');
		expect(target.disabled).toBe(false);
		await fireEvent.input(target, { target: { value: '14' } });
		expect(screen.getByTestId('octave-match-target-note').getAttribute('data-note-id')).toBe('D5');
		await fireEvent.input(target, { target: { value: '12' } });
		expect(screen.getByTestId('octave-match-target-note').getAttribute('data-note-id')).toBe('C5');
		expect(selected).toEqual(['D5', 'C5']);
		expect(
			audio.calls.some(
				(call) => call.method === 'playNote' && (call.args[0] as { id?: string }).id === 'C5'
			)
		).toBe(true);
	});
});

describe('keyboard interactive block', () => {
	it('renders multiple octaves with hidden note names, plays notes and reports each selection', async () => {
		const played: string[] = [];
		render(InteractivePitchBlock, {
			representation: 'keyboard',
			startOctave: 4,
			octaves: 2,
			onplay: (noteId: string) => played.push(noteId)
		});

		expect(screen.getByTestId('keyboard-block').getAttribute('data-octaves')).toBe('2');
		expect(screen.getByTestId('keyboard-block').getAttribute('data-show-note-names')).toBe('false');
		const c4 = screen.getByTestId('keyboard-block-key-C4');
		const c5 = screen.getByTestId('keyboard-block-key-C5');
		expect(c4.textContent).not.toContain('C');
		expect(c4.getAttribute('aria-label')).toMatch(/Key/);
		expect(c5.getAttribute('aria-label')).toMatch(/Key/);

		await fireEvent.click(screen.getByTestId('keyboard-block-key-C#4'));
		await fireEvent.click(c4);
		await fireEvent.click(c5);

		expect(played).toEqual(['C#4', 'C4', 'C5']);
		expect(
			audio.calls
				.filter((call) => call.method === 'playNote')
				.map((call) => (call.args[0] as { id?: string }).id)
		).toEqual(['C#4', 'C4', 'C5']);
		expect(c5.getAttribute('aria-pressed')).toBe('true');
		expect(c4.getAttribute('aria-pressed')).toBe('false');
	});

	it('respects a configurable octave span and number of octaves', () => {
		render(InteractivePitchBlock, { representation: 'keyboard', startOctave: 2, octaves: 3 });
		expect(screen.getByTestId('keyboard-block-key-C2')).toBeTruthy();
		expect(screen.getByTestId('keyboard-block-key-B4')).toBeTruthy();
		expect(screen.queryByTestId('keyboard-block-key-C5')).toBeNull();
	});
});

describe('piano-roll interactive block', () => {
	it('renders a no-timeline multi-octave pitch picker, plays notes and reports each selection', async () => {
		const played: string[] = [];
		render(InteractivePitchBlock, {
			representation: 'piano-roll',
			startOctave: 4,
			octaves: 2,
			onplay: (noteId: string) => played.push(noteId)
		});

		const block = screen.getByTestId('piano-roll-block');
		expect(block.getAttribute('data-octaves')).toBe('2');
		expect(block.getAttribute('data-show-note-names')).toBe('false');
		const roll = screen.getByTestId('piano-roll-block-roll');
		expect(roll.getAttribute('data-timeline')).toBe('false');
		expect(screen.queryByTestId('piano-roll-block-roll-ruler')).toBeNull();

		const c4 = screen.getByTestId('piano-roll-block-cell-C4');
		const c5 = screen.getByTestId('piano-roll-block-cell-C5');
		expect(c4.textContent).not.toContain('C');
		expect(c5.textContent).not.toContain('C');
		expect(c4.getAttribute('aria-label')).not.toMatch(/C4|C/);
		expect(c5.getAttribute('aria-label')).not.toMatch(/C5|C/);
		expect(c4.getAttribute('aria-label')).toMatch(/Pitch row/);

		await fireEvent.click(screen.getByTestId('piano-roll-block-cell-C#4'));
		await fireEvent.click(c4);
		await fireEvent.click(c5);

		expect(played).toEqual(['C#4', 'C4', 'C5']);
		expect(
			audio.calls
				.filter((call) => call.method === 'playNote')
				.map((call) => (call.args[0] as { id?: string }).id)
		).toEqual(['C#4', 'C4', 'C5']);
		expect(screen.getByTestId('piano-roll-block-cell-C5').getAttribute('aria-pressed')).toBe(
			'true'
		);
		expect(screen.getByTestId('piano-roll-block-cell-C4').getAttribute('aria-pressed')).toBe(
			'false'
		);
		// Selected rows must not reveal their note names when names are hidden.
		const selectedCell = screen.getByTestId('piano-roll-block-cell-C5');
		expect(selectedCell.textContent).not.toContain('C');
		expect(selectedCell.getAttribute('aria-label')).not.toContain('C5');
	});

	it('respects a configurable octave span and number of octaves', () => {
		render(InteractivePitchBlock, { representation: 'piano-roll', startOctave: 2, octaves: 3 });
		expect(screen.getByTestId('piano-roll-block-cell-C2')).toBeTruthy();
		expect(screen.getByTestId('piano-roll-block-cell-B4')).toBeTruthy();
		expect(screen.queryByTestId('piano-roll-block-cell-C5')).toBeNull();
	});
});

describe('movable staff note block', () => {
	it('renders a clef-less single-line staff with a movable whole note and moves it with up/down buttons', async () => {
		const changes: Array<{ id: string; distance: number }> = [];
		render(MovableStaffNote, {
			initialNoteId: 'C4',
			onchange: (note: { id: string }, distance: number) => changes.push({ id: note.id, distance })
		});

		const wrapper = screen.getByTestId('movable-staff-note');
		const staff = screen.getByTestId('movable-staff-note-staff');
		expect(staff.getAttribute('data-clef')).toBe('none');
		expect(staff.getAttribute('data-mode')).toBe('rhythm');
		expect(wrapper.getAttribute('data-note-id')).toBe('C4');
		expect(wrapper.getAttribute('data-semitone-distance')).toBe('0');

		const svg = staff.querySelector('svg')!;
		expect(svg.querySelectorAll('.vf-clef')).toHaveLength(0);
		expect(svg.querySelectorAll('.vf-stave path')).toHaveLength(1);
		expect(svg.querySelectorAll('[data-staff-note="C4"]')).toHaveLength(1);
		expect(svg.querySelectorAll('.vf-stem')).toHaveLength(0);

		expect(staff.querySelector('[data-staff-note="C4"]')?.getAttribute('transform')).toBe(
			'translate(0 0)'
		);
		await fireEvent.click(screen.getByTestId('movable-staff-note-up'));
		expect(wrapper.getAttribute('data-note-id')).toBe('C#4');
		expect(wrapper.getAttribute('data-semitone-distance')).toBe('1');
		expect(changes.at(-1)).toEqual({ id: 'C#4', distance: 1 });
		expect(staff.querySelector('[data-staff-note="C#4"]')?.getAttribute('transform')).toBe(
			'translate(0 -3)'
		);

		await fireEvent.click(screen.getByTestId('movable-staff-note-down'));
		await fireEvent.click(screen.getByTestId('movable-staff-note-down'));
		expect(wrapper.getAttribute('data-note-id')).toBe('B3');
		expect(wrapper.getAttribute('data-semitone-distance')).toBe('-1');
		expect(changes.at(-1)).toEqual({ id: 'B3', distance: -1 });
		expect(staff.querySelector('svg [data-staff-note="B3"]')).toBeTruthy();
		expect(
			audio.calls
				.filter((call) => call.method === 'playNote')
				.map((call) => (call.args[0] as { id?: string }).id)
		).toEqual(['C#4', 'C4', 'B3']);
	});

	it('reaches a fifth in either direction and clamps at the edges', async () => {
		const changes: number[] = [];
		render(MovableStaffNote, {
			initialNoteId: 'C4',
			onchange: (_note: { id: string }, distance: number) => changes.push(distance)
		});
		for (let step = 0; step < 7; step += 1) {
			await fireEvent.click(screen.getByTestId('movable-staff-note-up'));
		}
		expect(screen.getByTestId('movable-staff-note').getAttribute('data-note-id')).toBe('G4');
		expect(changes.at(-1)).toBe(7);
		for (let step = 0; step < 14; step += 1) {
			await fireEvent.click(screen.getByTestId('movable-staff-note-down'));
		}
		expect(screen.getByTestId('movable-staff-note').getAttribute('data-note-id')).toBe('F3');
		expect(changes.at(-1)).toBe(-7);
	});
});
