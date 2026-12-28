import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import StaffNotation from './StaffNotation.svelte';

const notes = [
	{ id: 'C4', name: 'C', octave: 4 },
	{ id: 'E4', name: 'E', octave: 4 }
];

function svg(container: HTMLElement): SVGSVGElement {
	const element = container.querySelector('svg');
	if (!element) throw new Error('expected staff svg');
	return element;
}

describe('StaffNotation adapter', () => {
	it('renders treble, bass and alto clefs and hides the clef for clef none', async () => {
		const { rerender } = render(StaffNotation, { notes, clef: 'treble' });
		expect(svg(screen.getByTestId('staff-notation')).querySelectorAll('.vf-clef')).toHaveLength(1);
		expect(
			svg(screen.getByTestId('staff-notation')).querySelectorAll('.vf-stave path')
		).toHaveLength(5);

		await rerender({ notes, clef: 'none' });
		expect(svg(screen.getByTestId('staff-notation')).querySelectorAll('.vf-clef')).toHaveLength(0);
		expect(
			svg(screen.getByTestId('staff-notation')).querySelectorAll('.vf-stave path')
		).toHaveLength(5);
	});

	it('repositions notes in the new clef without changing their pitch', async () => {
		const single = [{ id: 'C4', name: 'C', octave: 4 }];
		const { rerender } = render(StaffNotation, { notes: single, clef: 'treble' });
		const noteY = () =>
			svg(screen.getByTestId('staff-notation'))
				.querySelector('[data-staff-note="C4"] .vf-notehead text')
				?.getAttribute('y');
		const trebleY = noteY();
		expect(trebleY).toBeTruthy();

		await rerender({ notes: single, clef: 'bass' });
		const bassY = noteY();
		expect(bassY).toBeTruthy();
		expect(bassY).not.toBe(trebleY);
		expect(
			svg(screen.getByTestId('staff-notation'))
				.querySelector('[data-staff-note]')
				?.getAttribute('data-note-id')
		).toBe('C4');
	});

	it('renders rhythm mode as one clef-less line with pitch-ignoring notes', () => {
		render(StaffNotation, {
			notes: [
				{ id: 'C4', name: 'C', octave: 4 },
				{ id: 'F#5', name: 'F', octave: 5, accidental: 1 },
				{ id: 'A3', name: 'A', octave: 3 }
			],
			clef: 'treble',
			mode: 'rhythm'
		});
		const staff = svg(screen.getByTestId('staff-notation'));
		expect(staff.querySelectorAll('.vf-clef')).toHaveLength(0);
		expect(staff.querySelectorAll('.vf-stave path')).toHaveLength(1);
		expect(staff.querySelectorAll('[data-staff-note]')).toHaveLength(3);
		expect(staff.querySelectorAll('.vf-accidental')).toHaveLength(0);
		const noteYs = [...staff.querySelectorAll('.vf-notehead text')].map((node) =>
			node.getAttribute('y')
		);
		expect(noteYs).toHaveLength(3);
		expect(new Set(noteYs).size).toBe(1);
	});

	it('keeps a one-line stave and moves the notehead vertically by semitone offset', () => {
		render(StaffNotation, {
			notes: [{ id: 'C#4', name: 'C#', octave: 4, duration: 'whole' }],
			clef: 'none',
			mode: 'rhythm',
			noteOffsetPx: -3
		});
		const staff = svg(screen.getByTestId('staff-notation'));
		expect(staff.querySelectorAll('.vf-stave path')).toHaveLength(1);
		expect(staff.querySelectorAll('.vf-clef')).toHaveLength(0);
		const note = staff.querySelector('[data-staff-note="C#4"]');
		expect(note?.getAttribute('transform')).toBe('translate(0 -3)');
	});

	it('renders a whole note without a stem on the rhythm line', () => {
		render(StaffNotation, {
			notes: [{ id: 'C4', name: 'C', octave: 4, duration: 'whole' }],
			clef: 'none',
			mode: 'rhythm'
		});
		const staff = svg(screen.getByTestId('staff-notation'));
		expect(staff.querySelectorAll('.vf-stave path')).toHaveLength(1);
		expect(staff.querySelectorAll('.vf-clef')).toHaveLength(0);
		expect(staff.querySelectorAll('[data-staff-note="C4"]')).toHaveLength(1);
		expect(staff.querySelectorAll('.vf-stem')).toHaveLength(0);
	});

	it('prevents native text selection and keeps keyboard activation on notes', async () => {
		const onNoteSelect = vi.fn();
		render(StaffNotation, {
			notes,
			selectable: true,
			onNoteSelect
		});
		const wrapper = screen.getByTestId('staff-notation');
		const canvas = wrapper.querySelector('div')!;
		expect(wrapper.className).toContain('select-none');
		expect(canvas.style.userSelect).toBe('none');

		const staff = svg(wrapper);
		const note = staff.querySelector<SVGElement>('[data-staff-note="C4"]')!;
		expect(note.getAttribute('role')).toBe('button');
		expect(note.getAttribute('tabindex')).toBe('0');
		expect(note.classList.contains('staff-note')).toBe(true);
		expect(note.querySelector('.vf-notehead')?.classList.contains('staff-notehead')).toBe(true);

		await fireEvent.click(note);
		expect(onNoteSelect).toHaveBeenLastCalledWith('C4');
		await fireEvent.keyDown(note, { key: 'Enter' });
		expect(onNoteSelect).toHaveBeenCalledTimes(2);
		await fireEvent.keyDown(note, { key: ' ' });
		expect(onNoteSelect).toHaveBeenCalledTimes(3);
		await fireEvent.click(note, { shiftKey: true });
		expect(onNoteSelect).toHaveBeenLastCalledWith('C4', { additive: true });
		await fireEvent.keyDown(note, { key: 'Enter', shiftKey: true });
		expect(onNoteSelect).toHaveBeenLastCalledWith('C4', { additive: true });
	});

	it('does not make notes interactive when disabled even with a callback', () => {
		render(StaffNotation, {
			notes,
			selectable: true,
			disabled: true,
			onNoteSelect: vi.fn()
		});
		expect(screen.getByTestId('staff-notation').querySelectorAll('[role="button"]')).toHaveLength(
			0
		);
	});
});
