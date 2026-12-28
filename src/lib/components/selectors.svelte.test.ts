import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import ChordSelector from './ChordSelector.svelte';
import IntervalSelector from './IntervalSelector.svelte';
import NoteSelector from './NoteSelector.svelte';

describe('NoteSelector component subsets', () => {
	it('selects a letter and an accidental as a whole answer', async () => {
		const onSelect = vi.fn();
		const { rerender } = render(NoteSelector, {
			allowAccidentals: true,
			onSelect
		});
		await fireEvent.click(screen.getByTestId('note-note-F'));
		expect(onSelect).toHaveBeenLastCalledWith({ name: 'F' });
		await rerender({ allowAccidentals: true, selected: { name: 'F' }, onSelect });
		await fireEvent.click(screen.getByTestId('accidental-note-sharp'));
		expect(onSelect).toHaveBeenLastCalledWith({ name: 'F', accidental: 1 });
	});

	it('selects only the letter when the accidental component is omitted', async () => {
		const onSelect = vi.fn();
		render(NoteSelector, {
			components: ['letter'],
			selected: { name: 'C', accidental: 1 },
			onSelect
		});
		expect(screen.queryByTestId('accidental-note-sharp')).toBeNull();
		await fireEvent.click(screen.getByTestId('note-note-D'));
		expect(onSelect).toHaveBeenLastCalledWith({ name: 'D' });
	});

	it('shows or hides the letter and accidental through showLetter and showAccidental', async () => {
		const onSelect = vi.fn();
		const { rerender } = render(NoteSelector, {
			showLetter: false,
			showAccidental: true,
			onSelect
		});
		expect(screen.queryByTestId('note-note-C')).toBeNull();
		await fireEvent.click(screen.getByTestId('accidental-note-sharp'));
		expect(onSelect).toHaveBeenLastCalledWith({ accidental: 1 });

		await rerender({ showLetter: false, showAccidental: false, onSelect });
		expect(screen.queryByTestId('note-note-C')).toBeNull();
		expect(screen.queryByTestId('accidental-note-sharp')).toBeNull();

		await rerender({ showLetter: true, showAccidental: false, onSelect });
		await fireEvent.click(screen.getByTestId('note-note-D'));
		expect(onSelect).toHaveBeenLastCalledWith({ name: 'D' });
	});

	it('selects only the accidental when the letter component is omitted', async () => {
		const onSelect = vi.fn();
		render(NoteSelector, {
			components: ['accidental'],
			onSelect
		});
		expect(screen.queryByTestId('note-note-C')).toBeNull();
		await fireEvent.click(screen.getByTestId('accidental-note-flat'));
		expect(onSelect).toHaveBeenLastCalledWith({ accidental: -1 });
	});

	it('locks every button with disabled and rejects an incompatible representation', async () => {
		const onSelect = vi.fn();
		const { rerender } = render(NoteSelector, {
			allowAccidentals: true,
			disabled: true,
			onSelect
		});
		expect(screen.getByTestId<HTMLButtonElement>('note-note-C').disabled).toBe(true);
		expect(screen.getByTestId<HTMLButtonElement>('accidental-note-sharp').disabled).toBe(true);
		await fireEvent.click(screen.getByTestId('note-note-C'));
		expect(onSelect).not.toHaveBeenCalled();

		await rerender({ allowAccidentals: true, representation: 'piano-roll', onSelect });
		expect(screen.getByTestId('note-selector-incompatible')).toBeTruthy();
		expect(screen.queryByTestId('note-note-C')).toBeNull();
	});
});

describe('IntervalSelector', () => {
	it('selects a number and quality as a whole answer', async () => {
		const onSelect = vi.fn();
		const { rerender } = render(IntervalSelector, { onSelect });
		await fireEvent.click(screen.getByTestId('interval-number-5'));
		expect(onSelect).toHaveBeenLastCalledWith({ number: 5 });
		await rerender({ selected: { number: 5 }, onSelect });
		await fireEvent.click(screen.getByTestId('interval-quality-perfect'));
		expect(onSelect).toHaveBeenLastCalledWith({ number: 5, quality: 'perfect' });
	});

	it('selects single components when requested', async () => {
		const onSelect = vi.fn();
		const { rerender } = render(IntervalSelector, {
			components: ['number'],
			onSelect
		});
		expect(screen.queryByTestId('interval-quality-major')).toBeNull();
		await fireEvent.click(screen.getByTestId('interval-number-3'));
		expect(onSelect).toHaveBeenLastCalledWith({ number: 3 });

		await rerender({ components: ['quality'], onSelect });
		expect(screen.queryByTestId('interval-number-3')).toBeNull();
		await fireEvent.click(screen.getByTestId('interval-quality-minor'));
		expect(onSelect).toHaveBeenLastCalledWith({ quality: 'minor' });
	});

	it('disables invalid number-quality combinations and reports one passed in as selected', async () => {
		const onSelect = vi.fn();
		const { rerender } = render(IntervalSelector, {
			selected: { number: 5 },
			onSelect
		});
		expect(screen.getByTestId<HTMLButtonElement>('interval-quality-perfect').disabled).toBe(false);
		expect(screen.getByTestId<HTMLButtonElement>('interval-quality-major').disabled).toBe(true);
		expect(screen.getByTestId<HTMLButtonElement>('interval-quality-minor').disabled).toBe(true);
		await fireEvent.click(screen.getByTestId('interval-quality-major'));
		expect(onSelect).not.toHaveBeenCalled();

		await rerender({ selected: { number: 3, quality: 'perfect' }, onSelect });
		expect(screen.getByTestId('interval-selector-invalid')).toBeTruthy();
	});

	it('locks with disabled and rejects the piano roll representation', async () => {
		const onSelect = vi.fn();
		const { rerender } = render(IntervalSelector, { disabled: true, onSelect });
		expect(screen.getByTestId<HTMLButtonElement>('interval-number-5').disabled).toBe(true);
		expect(screen.getByTestId<HTMLButtonElement>('interval-quality-perfect').disabled).toBe(true);
		await fireEvent.click(screen.getByTestId('interval-number-5'));
		expect(onSelect).not.toHaveBeenCalled();

		await rerender({ representation: 'piano-roll', onSelect });
		expect(screen.getByTestId('interval-selector-incompatible')).toBeTruthy();
	});
});

describe('ChordSelector', () => {
	it('selects a root pitch class and quality from buttons', async () => {
		const onSelect = vi.fn();
		const { rerender } = render(ChordSelector, {
			allowAccidentals: true,
			onSelect
		});
		await fireEvent.click(screen.getByTestId('note-chord-root-B'));
		expect(onSelect).toHaveBeenLastCalledWith({ root: { name: 'B' } });
		await rerender({
			allowAccidentals: true,
			selected: { root: { name: 'B' } },
			onSelect
		});
		await fireEvent.click(screen.getByTestId('accidental-chord-root-flat'));
		expect(onSelect).toHaveBeenLastCalledWith({ root: { name: 'B', accidental: -1 } });

		await rerender({
			allowAccidentals: true,
			selected: { root: { name: 'B', accidental: -1 }, quality: 'major' },
			onSelect
		});
		await fireEvent.click(screen.getByTestId('chord-quality-minor'));
		expect(onSelect).toHaveBeenLastCalledWith({
			root: { name: 'B', accidental: -1 },
			quality: 'minor'
		});
	});

	it('selects only root or only quality when requested', async () => {
		const onSelect = vi.fn();
		const { rerender } = render(ChordSelector, {
			components: ['root'],
			allowAccidentals: false,
			onSelect
		});
		expect(screen.queryByTestId('chord-quality-major')).toBeNull();
		await fireEvent.click(screen.getByTestId('note-chord-root-C'));
		expect(onSelect).toHaveBeenLastCalledWith({ root: { name: 'C', accidental: 0 } });

		await rerender({ components: ['quality'], onSelect });
		expect(screen.queryByTestId('note-chord-root-C')).toBeNull();
		await fireEvent.click(screen.getByTestId('chord-quality-diminished'));
		expect(onSelect).toHaveBeenLastCalledWith({ quality: 'diminished' });
	});

	it('is button only, locks with disabled and rejects incompatible representations', async () => {
		const onSelect = vi.fn();
		const { rerender } = render(ChordSelector, {
			disabled: true,
			onSelect
		});
		expect(screen.queryByTestId('chord-keyboard')).toBeNull();
		expect(screen.queryByTestId('chord-staff')).toBeNull();
		expect(screen.getByTestId<HTMLButtonElement>('chord-quality-major').disabled).toBe(true);
		expect(screen.getByTestId<HTMLButtonElement>('note-chord-root-C').disabled).toBe(true);
		await fireEvent.click(screen.getByTestId('note-chord-root-C'));
		await fireEvent.click(screen.getByTestId('chord-quality-major'));
		expect(onSelect).not.toHaveBeenCalled();

		await rerender({ representation: 'piano-roll', onSelect });
		expect(screen.getByTestId('chord-selector-incompatible')).toBeTruthy();

		await rerender({ representation: 'audio', onSelect });
		expect(screen.getByTestId('chord-selector-incompatible')).toBeTruthy();

		await rerender({ representation: 'keyboard', onSelect });
		expect(screen.getByTestId('chord-quality-major')).toBeTruthy();
	});
});
