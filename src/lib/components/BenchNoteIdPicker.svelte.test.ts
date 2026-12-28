import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { notesInOctave } from '#lib/domain/index.ts';
import BenchNoteIdPicker from './BenchNoteIdPicker.svelte';

describe('BenchNoteIdPicker', () => {
	it('keeps the clear button slot stable and selects all notes when null', async () => {
		const notes = notesInOctave(4);
		const note = notes[0];
		const onToggle = vi.fn();
		const onClear = vi.fn();
		const props = {
			label: 'highlightedIds',
			notes,
			selectedIds: [] as readonly string[] | null,
			selectedClass: 'chosen',
			testIdPrefix: 'pick',
			containerTestId: 'picker',
			canClear: false,
			onToggle,
			onClear
		};
		const { rerender } = render(BenchNoteIdPicker, { props });

		const clear = screen.getByTestId('pick-clear');
		expect(clear.className).toContain('invisible');
		expect(clear.hasAttribute('disabled')).toBe(true);
		await fireEvent.click(screen.getByTestId(`pick-${note.id}`));
		expect(onToggle).toHaveBeenCalledWith(note);

		await rerender({ ...props, selectedIds: [note.id], canClear: true });
		expect(screen.getByTestId('pick-clear').className).not.toContain('invisible');
		expect(screen.getByTestId(`pick-${note.id}`).getAttribute('aria-pressed')).toBe('true');
		expect(screen.getByTestId(`pick-${note.id}`).className).toContain('chosen');
		await fireEvent.click(screen.getByTestId('pick-clear'));
		expect(onClear).toHaveBeenCalledTimes(1);

		await rerender({ ...props, selectedIds: null, selectAllWhenNull: true });
		for (const candidate of notes) {
			expect(screen.getByTestId(`pick-${candidate.id}`).getAttribute('aria-pressed')).toBe('true');
		}
	});
});
