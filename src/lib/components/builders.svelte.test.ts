import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ChordBuilder from './ChordBuilder.svelte';
import IntervalBuilder from './IntervalBuilder.svelte';
import NoteBuilder from './NoteBuilder.svelte';
import { notesInOctave } from '#lib/domain/index.ts';
import { configurePorts, resetPorts } from '#lib/audio/ports.ts';
import {
	createFakeAudioPort,
	createFakeClock,
	type FakeAudioPort,
	type FakeClock
} from '#lib/testing/ports.ts';

const notes = notesInOctave(4);
let audio: FakeAudioPort;
let clock: FakeClock;

beforeEach(() => {
	audio = createFakeAudioPort();
	clock = createFakeClock(0);
	configurePorts({ audio, clock });
});

afterEach(() => {
	resetPorts();
});

describe('NoteBuilder', () => {
	it('selects a single pitched note on the keyboard and replaces the selection', async () => {
		const onSelect = vi.fn();
		const onValidate = vi.fn();
		render(NoteBuilder, {
			notes,
			representation: 'keyboard',
			expectedIds: ['E4'],
			onSelect,
			onValidate
		});
		expect(screen.getByTestId('note-builder-keyboard')).toBeTruthy();
		await fireEvent.click(screen.getByTestId('note-builder-key-C4'));
		expect(onSelect).toHaveBeenLastCalledWith(['C4']);
		expect(screen.getByTestId('note-builder-key-C4').getAttribute('aria-pressed')).toBe('true');

		await fireEvent.click(screen.getByTestId('note-builder-key-E4'));
		expect(onSelect).toHaveBeenLastCalledWith(['E4']);
		expect(screen.getByTestId('note-builder-key-C4').getAttribute('aria-pressed')).toBe('false');
		expect(screen.getByTestId('note-builder-key-E4').getAttribute('aria-pressed')).toBe('true');

		const validate = screen.getByTestId('note-builder-validate');
		expect(validate.hasAttribute('disabled')).toBe(false);
		await fireEvent.click(validate);
		expect(onValidate).toHaveBeenCalledWith(['E4'], true);
		expect(screen.getByTestId('note-builder-feedback').getAttribute('data-correct')).toBe('true');
	});

	it('auditions held keys on the keyboard through the audio port', async () => {
		render(NoteBuilder, {
			notes,
			representation: 'keyboard',
			expectedIds: ['E4'],
			onSelect: vi.fn()
		});
		const key = screen.getByTestId('note-builder-key-C4');
		await fireEvent.pointerDown(key, { pointerId: 1, button: 0 });
		expect(audio.calls).toContainEqual({
			method: 'pressNote',
			args: [expect.objectContaining({ id: 'C4' })]
		});
		await waitFor(() =>
			expect(screen.getByTestId('note-builder-key-C4').getAttribute('data-pressed')).toBe('true')
		);
		await fireEvent.pointerUp(key, { pointerId: 1 });
		clock.advance(120);
		expect(audio.calls).toContainEqual({
			method: 'releaseNote',
			args: [expect.objectContaining({ id: 'C4' })]
		});
		await waitFor(() =>
			expect(screen.getByTestId('note-builder-key-C4').getAttribute('data-pressed')).toBeNull()
		);
	});

	it('selects a pitched note on the no-timeline piano roll', async () => {
		const onSelect = vi.fn();
		render(NoteBuilder, {
			notes,
			representation: 'piano-roll',
			expectedIds: ['D4'],
			onSelect
		});
		expect(screen.getByTestId('note-builder-piano-roll')).toBeTruthy();
		expect(screen.queryByTestId('note-builder-piano-roll-ruler')).toBeNull();
		await fireEvent.click(screen.getByTestId('note-builder-cell-D4'));
		expect(onSelect).toHaveBeenLastCalledWith(['D4']);
		expect(screen.getByTestId('note-builder-cell-D4').getAttribute('aria-pressed')).toBe('true');
		await fireEvent.click(screen.getByTestId('note-builder-cell-C4'));
		expect(onSelect).toHaveBeenLastCalledWith(['C4']);
		expect(screen.getByTestId('note-builder-cell-D4').getAttribute('aria-pressed')).toBe('false');
	});

	it('locks selection and validation when disabled and excludes staff', async () => {
		const onSelect = vi.fn();
		const onValidate = vi.fn();
		const { unmount } = render(NoteBuilder, {
			notes,
			representation: 'keyboard',
			expectedIds: ['C4'],
			disabled: true,
			onSelect,
			onValidate
		});
		expect(screen.getByTestId('note-builder-control').getAttribute('data-disabled')).toBe('true');
		await fireEvent.click(screen.getByTestId('note-builder-key-C4'));
		expect(onSelect).not.toHaveBeenCalled();
		expect(screen.getByTestId('note-builder-key-C4').hasAttribute('disabled')).toBe(true);
		expect(screen.getByTestId('note-builder-validate').hasAttribute('disabled')).toBe(true);
		await fireEvent.click(screen.getByTestId('note-builder-validate'));
		expect(onValidate).not.toHaveBeenCalled();
		unmount();

		render(NoteBuilder, { notes, representation: 'staff', onSelect });
		expect(screen.getByTestId('note-builder-incompatible')).toBeTruthy();
		expect(screen.queryByTestId('note-builder-keyboard')).toBeNull();
		expect(screen.queryByTestId('note-builder-validate')).toBeNull();
	});
});

describe('IntervalBuilder', () => {
	it('enforces two-note cardinality on the keyboard and evaluates order independently', async () => {
		const onSelect = vi.fn();
		const onValidate = vi.fn();
		render(IntervalBuilder, {
			notes,
			representation: 'keyboard',
			expectedIds: ['C4', 'E4'],
			onSelect,
			onValidate
		});
		await fireEvent.click(screen.getByTestId('interval-builder-key-C4'));
		expect(screen.getByTestId('interval-builder-validate').hasAttribute('disabled')).toBe(true);
		await fireEvent.click(screen.getByTestId('interval-builder-key-E4'));
		expect(onSelect).toHaveBeenLastCalledWith(['C4', 'E4']);
		expect(screen.getByTestId('interval-builder-validate').hasAttribute('disabled')).toBe(false);

		await fireEvent.click(screen.getByTestId('interval-builder-key-G4'));
		expect(onSelect).toHaveBeenLastCalledWith(['C4', 'E4']);
		expect(screen.getByTestId('interval-builder-key-G4').getAttribute('aria-pressed')).toBe(
			'false'
		);

		await fireEvent.click(screen.getByTestId('interval-builder-key-C4'));
		expect(onSelect).toHaveBeenLastCalledWith(['E4']);
		await fireEvent.click(screen.getByTestId('interval-builder-key-C4'));
		expect(onSelect).toHaveBeenLastCalledWith(['E4', 'C4']);

		await fireEvent.click(screen.getByTestId('interval-builder-validate'));
		expect(onValidate).toHaveBeenCalledWith(['E4', 'C4'], true);
	});

	it('selects two notes on the no-timeline piano roll and rejects staff', async () => {
		const onSelect = vi.fn();
		const { unmount } = render(IntervalBuilder, {
			notes,
			representation: 'piano-roll',
			expectedIds: ['C4', 'G4'],
			onSelect
		});
		await fireEvent.click(screen.getByTestId('interval-builder-cell-C4'));
		await fireEvent.click(screen.getByTestId('interval-builder-cell-G4'));
		await fireEvent.click(screen.getByTestId('interval-builder-cell-E4'));
		expect(onSelect).toHaveBeenLastCalledWith(['C4', 'G4']);
		expect(screen.getByTestId('interval-builder-cell-G4').getAttribute('aria-pressed')).toBe(
			'true'
		);
		unmount();

		render(IntervalBuilder, { notes, representation: 'staff', onSelect });
		expect(screen.getByTestId('interval-builder-incompatible')).toBeTruthy();
		expect(screen.queryByTestId('interval-builder-validate')).toBeNull();
	});
});

describe('ChordBuilder', () => {
	it('builds a full pitched note set on the keyboard and caps cardinality', async () => {
		const onSelect = vi.fn();
		const onValidate = vi.fn();
		render(ChordBuilder, {
			notes,
			representation: 'keyboard',
			expectedIds: ['C4', 'E4', 'G4'],
			onSelect,
			onValidate
		});
		await fireEvent.click(screen.getByTestId('chord-builder-key-C4'));
		await fireEvent.click(screen.getByTestId('chord-builder-key-E4'));
		expect(screen.getByTestId('chord-builder-validate').hasAttribute('disabled')).toBe(true);
		await fireEvent.click(screen.getByTestId('chord-builder-key-G4'));
		expect(screen.getByTestId('chord-builder-validate').hasAttribute('disabled')).toBe(false);
		await fireEvent.click(screen.getByTestId('chord-builder-key-B4'));
		expect(onSelect).toHaveBeenLastCalledWith(['C4', 'E4', 'G4']);
		expect(screen.getByTestId('chord-builder-key-B4').getAttribute('aria-pressed')).toBe('false');
		await fireEvent.click(screen.getByTestId('chord-builder-validate'));
		expect(onValidate).toHaveBeenCalledWith(['C4', 'E4', 'G4'], true);
	});

	it('supports a four-note chord on the no-timeline piano roll and locks when disabled', async () => {
		const onSelect = vi.fn();
		const onValidate = vi.fn();
		const { unmount } = render(ChordBuilder, {
			notes,
			representation: 'piano-roll',
			expectedIds: ['C4', 'E4', 'G4', 'B4'],
			cardinality: 4,
			onSelect,
			onValidate
		});
		for (const id of ['C4', 'E4', 'G4', 'B4']) {
			await fireEvent.click(screen.getByTestId(`chord-builder-cell-${id}`));
		}
		expect(onSelect).toHaveBeenLastCalledWith(['C4', 'E4', 'G4', 'B4']);
		await fireEvent.click(screen.getByTestId('chord-builder-validate'));
		expect(onValidate).toHaveBeenCalledWith(['C4', 'E4', 'G4', 'B4'], true);
		unmount();
		onSelect.mockClear();

		render(ChordBuilder, {
			notes,
			representation: 'keyboard',
			expectedIds: ['C4', 'E4', 'G4'],
			disabled: true,
			onSelect
		});
		expect(screen.getByTestId('chord-builder-control').getAttribute('data-disabled')).toBe('true');
		await fireEvent.click(screen.getByTestId('chord-builder-key-C4'));
		expect(onSelect).not.toHaveBeenCalled();
		expect(screen.getByTestId('chord-builder-key-C4').hasAttribute('disabled')).toBe(true);
	});

	it('is incompatible with staff', () => {
		render(ChordBuilder, { notes, representation: 'staff', onSelect: vi.fn() });
		expect(screen.getByTestId('chord-builder-incompatible')).toBeTruthy();
		expect(screen.queryByTestId('chord-builder-keyboard')).toBeNull();
	});
});
