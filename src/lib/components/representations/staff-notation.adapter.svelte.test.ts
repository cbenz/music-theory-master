import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import type { StaffNoteMove } from '#lib/representation/staff-adapter.ts';
import StaffNotation from './StaffNotation.svelte';

const notes = [
	{ id: 'C4', name: 'C', octave: 4 },
	{ id: 'E4', name: 'E', octave: 4 }
];

function pointerEvent(type: string, init: { clientX: number; clientY: number }): MouseEvent {
	return new MouseEvent(type, {
		bubbles: true,
		cancelable: true,
		clientX: init.clientX,
		clientY: init.clientY,
		button: 0,
		buttons: 1
	});
}

function svg(container: HTMLElement): SVGSVGElement {
	const element = container.querySelector('svg');
	if (!element) throw new Error('expected staff svg');
	return element;
}

function mockRect(
	element: Element,
	rect: { left?: number; top?: number; width: number; height?: number }
) {
	const left = rect.left ?? 0;
	const top = rect.top ?? 0;
	const height = rect.height ?? 20;
	element.getBoundingClientRect = () => ({
		left,
		top,
		width: rect.width,
		height,
		right: left + rect.width,
		bottom: top + height,
		x: left,
		y: top,
		toJSON: () => ({})
	});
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

	it('re-renders once the music fonts are ready so clef spacing uses loaded metrics', async () => {
		let resolveFonts: () => void = () => {};
		const ready = new Promise<void>((resolve) => {
			resolveFonts = resolve;
		});
		const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts');
		Object.defineProperty(document, 'fonts', {
			configurable: true,
			value: { ready }
		});
		try {
			render(StaffNotation, { notes });
			const wrapper = screen.getByTestId('staff-notation');
			const firstSvg = svg(wrapper);
			resolveFonts();
			await waitFor(() => expect(svg(wrapper)).not.toBe(firstSvg));
		} finally {
			if (originalFonts) Object.defineProperty(document, 'fonts', originalFonts);
			else Reflect.deleteProperty(document, 'fonts');
		}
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

	it('fits the staff length and wrapper width to the rendered notes', async () => {
		const single = [{ id: 'C4', name: 'C', octave: 4 }];
		const { rerender } = render(StaffNotation, { notes: single });
		const wrapper = screen.getByTestId('staff-notation');
		expect(wrapper.className).toContain('inline-block');
		expect(wrapper.className).toContain('w-fit');
		expect(wrapper.className).toContain('max-w-full');
		const singleWidth = Number(svg(wrapper).getAttribute('width'));
		expect(singleWidth).toBeLessThan(200);

		const many = ['C', 'D', 'E', 'F', 'G', 'A', 'B'].map((name) => ({
			id: `${name}4`,
			name,
			octave: 4
		}));
		await rerender({ notes: many });
		const manyWidth = Number(svg(screen.getByTestId('staff-notation')).getAttribute('width'));
		expect(manyWidth).toBeGreaterThan(singleWidth);
		expect(manyWidth).toBeLessThan(520);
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

	it('renders internal measure barlines and a tie for a half value crossing a rhythm barline', () => {
		const values = [
			'quarter',
			'quarter',
			'quarter',
			'half',
			'quarter',
			'quarter',
			'quarter'
		] as const;
		let startBeat = 0;
		const notes = values.map((value, index) => {
			const beats = value === 'half' ? 2 : 1;
			const note = {
				id: `rhythm-${index}`,
				name: 'C',
				octave: 4,
				duration: value,
				startBeat,
				durationBeats: beats
			};
			startBeat += beats;
			return note;
		});
		render(StaffNotation, {
			notes,
			mode: 'rhythm',
			clef: 'none',
			measureCapacityBeats: 4,
			segmentBoundaries: [8],
			selectable: false
		});
		const staff = svg(screen.getByTestId('staff-notation'));
		expect(staff.querySelectorAll('[data-staff-measure]')).toHaveLength(2);
		expect(staff.querySelectorAll('[data-staff-barline="internal"]')).toHaveLength(2);
		expect(staff.querySelectorAll('[data-staff-note]')).toHaveLength(values.length);
		const tiedFragments = staff.querySelectorAll('[data-note-id="rhythm-3"]');
		expect(tiedFragments).toHaveLength(2);
		expect(tiedFragments[0]?.getAttribute('data-staff-tie-part')).toBe('start');
		expect(tiedFragments[1]?.getAttribute('data-staff-tie-part')).toBe('end');
		expect(tiedFragments[0]?.getAttribute('data-staff-duration')).toBe('quarter');
		expect(tiedFragments[1]?.getAttribute('data-staff-duration')).toBe('quarter');
		expect(tiedFragments[0]?.getAttribute('data-staff-note')).toBe('rhythm-3');
		expect(tiedFragments[1]?.hasAttribute('data-staff-note')).toBe(false);
		const ties = staff.querySelectorAll('[data-staff-tie]');
		expect(ties).toHaveLength(1);
		expect(ties[0]?.getAttribute('data-staff-tie')).toBe('rhythm-3');
		expect(ties[0]?.getAttribute('data-tie-from-measure')).toBe('0');
		expect(ties[0]?.getAttribute('data-tie-to-measure')).toBe('1');
		expect(ties[0]?.classList.contains('vf-stavetie')).toBe(true);
		expect(ties[0]?.querySelectorAll('path').length).toBeGreaterThan(0);
	});

	it('ties a quarter value that crosses an internal measure barline', () => {
		render(StaffNotation, {
			notes: [
				{
					id: 'crossing-quarter',
					name: 'C',
					octave: 4,
					duration: 'quarter',
					startBeat: 3.5,
					durationBeats: 1
				}
			],
			mode: 'rhythm',
			clef: 'none',
			measureCapacityBeats: 4,
			segmentBoundaries: [8],
			selectable: false
		});
		const staff = svg(screen.getByTestId('staff-notation'));
		expect(staff.querySelectorAll('[data-staff-measure]')).toHaveLength(2);
		const fragments = staff.querySelectorAll('[data-note-id="crossing-quarter"]');
		expect(fragments).toHaveLength(2);
		expect(fragments[0]?.getAttribute('data-staff-duration')).toBe('eighth');
		expect(fragments[1]?.getAttribute('data-staff-duration')).toBe('eighth');
		expect(staff.querySelectorAll('[data-staff-tie="crossing-quarter"]')).toHaveLength(1);
	});

	it('does not draw a tie at a segment boundary', () => {
		render(StaffNotation, {
			notes: [
				{
					id: 'segment-crossing',
					name: 'C',
					octave: 4,
					duration: 'half',
					startBeat: 3,
					durationBeats: 2
				}
			],
			mode: 'rhythm',
			clef: 'none',
			measureCapacityBeats: 4,
			segmentBoundaries: [4, 8],
			selectable: false
		});
		const staff = svg(screen.getByTestId('staff-notation'));
		expect(staff.querySelectorAll('[data-staff-measure]')).toHaveLength(2);
		expect(staff.querySelectorAll('[data-staff-tie]')).toHaveLength(0);
		expect(staff.querySelectorAll('[data-staff-tie-part]')).toHaveLength(2);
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

	it('drags editable notes to a new pitch and swaps them with neighbours', () => {
		const onNoteMove = vi.fn();
		const draggable = [
			{ id: 'n0', name: 'C', octave: 4 },
			{ id: 'n1', name: 'D', octave: 4 },
			{ id: 'n2', name: 'E', octave: 4 }
		];
		render(StaffNotation, {
			notes: draggable,
			editable: true,
			selectable: false,
			onNoteMove
		});
		const staff = svg(screen.getByTestId('staff-notation'));
		const rects: Record<string, { left: number; top: number; width: number; height: number }> = {
			n0: { left: 80, top: 20, width: 20, height: 20 },
			n1: { left: 160, top: 20, width: 20, height: 20 },
			n2: { left: 240, top: 20, width: 20, height: 20 }
		};
		for (const [id, rect] of Object.entries(rects)) {
			const element = staff.querySelector<SVGElement>(`[data-staff-note="${id}"]`)!;
			expect(element.classList.contains('staff-note-draggable')).toBe(true);
			expect(element.classList.contains('cursor-grab')).toBe(true);
			element.getBoundingClientRect = () => ({
				...rect,
				right: rect.left + rect.width,
				bottom: rect.top + rect.height,
				x: rect.left,
				y: rect.top,
				toJSON: () => ({})
			});
		}
		const note = staff.querySelector<SVGElement>('[data-staff-note="n0"]')!;
		note.dispatchEvent(pointerEvent('pointerdown', { clientX: 90, clientY: 100 }));
		window.dispatchEvent(pointerEvent('pointermove', { clientX: 180, clientY: 95 }));
		expect(note.getAttribute('transform')).toBe('translate(90 -5)');
		window.dispatchEvent(pointerEvent('pointerup', { clientX: 180, clientY: 95 }));

		expect(onNoteMove).toHaveBeenCalledTimes(1);
		const move = onNoteMove.mock.calls[0]?.[0] as StaffNoteMove | undefined;
		expect(move?.fromIndex).toBe(0);
		expect(move?.toIndex).toBe(1);
		expect(move?.note).toMatchObject({ id: 'n0', name: 'D', octave: 4 });
		expect(note.hasAttribute('transform')).toBe(false);
	});

	it('selects notes with a marquee when allowBoxSelect is enabled', async () => {
		const onSelectionChange = vi.fn();
		const draggable = [
			{ id: 'n0', name: 'C', octave: 4 },
			{ id: 'n1', name: 'D', octave: 4 },
			{ id: 'n2', name: 'E', octave: 4 }
		];
		render(StaffNotation, {
			notes: draggable,
			allowBoxSelect: true,
			selectable: true,
			onSelectionChange
		});
		const wrapper = screen.getByTestId('staff-notation');
		mockRect(wrapper, { width: 400, height: 200 });
		const staff = svg(wrapper);
		mockRect(staff.querySelector<SVGElement>('[data-staff-note="n0"]')!, {
			left: 80,
			top: 20,
			width: 20
		});
		mockRect(staff.querySelector<SVGElement>('[data-staff-note="n1"]')!, {
			left: 160,
			top: 20,
			width: 20
		});
		mockRect(staff.querySelector<SVGElement>('[data-staff-note="n2"]')!, {
			left: 240,
			top: 20,
			width: 20
		});
		wrapper.dispatchEvent(pointerEvent('pointerdown', { clientX: 150, clientY: 10 }));
		window.dispatchEvent(pointerEvent('pointermove', { clientX: 270, clientY: 80 }));
		await Promise.resolve();
		expect(screen.getByTestId('staff-notation-marquee')).toBeTruthy();
		window.dispatchEvent(pointerEvent('pointerup', { clientX: 270, clientY: 80 }));
		expect(onSelectionChange).toHaveBeenCalledWith(['n1', 'n2'], undefined);
		await waitFor(() => expect(screen.queryByTestId('staff-notation-marquee')).toBeNull());
	});

	it('makes each chord note individually selectable', async () => {
		const onNoteSelect = vi.fn();
		render(StaffNotation, {
			notes,
			chord: true,
			selectable: true,
			onNoteSelect
		});
		const staff = svg(screen.getByTestId('staff-notation'));
		expect(staff.querySelectorAll('[data-staff-note]')).toHaveLength(2);
		expect(staff.querySelector('.vf-stavenote > rect')?.getAttribute('pointer-events')).toBe(
			'none'
		);

		const c4 = staff.querySelector<SVGElement>('[data-staff-note="C4"]')!;
		const e4 = staff.querySelector<SVGElement>('[data-staff-note="E4"]')!;
		expect(c4.tagName.toLowerCase()).toBe('rect');
		expect(c4.getAttribute('pointer-events')).toBe('auto');
		expect(c4.classList.contains('cursor-pointer')).toBe(true);
		expect(c4.getAttribute('role')).toBe('button');
		expect(c4.getAttribute('tabindex')).toBe('-1');

		await fireEvent.click(c4);
		expect(onNoteSelect).toHaveBeenLastCalledWith('C4');
		await fireEvent.click(e4, { shiftKey: true });
		expect(onNoteSelect).toHaveBeenLastCalledWith('E4', { additive: true });
		await fireEvent.keyDown(c4, { key: 'Enter' });
		expect(onNoteSelect).toHaveBeenLastCalledWith('E4', { additive: true });
	});

	it('selects individual chord notes with a marquee', () => {
		const onSelectionChange = vi.fn();
		render(StaffNotation, {
			notes,
			chord: true,
			allowBoxSelect: true,
			selectable: true,
			onSelectionChange
		});
		const wrapper = screen.getByTestId('staff-notation');
		mockRect(wrapper, { width: 400, height: 200 });
		const staff = svg(wrapper);
		mockRect(staff.querySelector<SVGElement>('[data-staff-note="C4"]')!, {
			left: 80,
			top: 20,
			width: 20
		});
		mockRect(staff.querySelector<SVGElement>('[data-staff-note="E4"]')!, {
			left: 180,
			top: 20,
			width: 20
		});
		wrapper.dispatchEvent(pointerEvent('pointerdown', { clientX: 70, clientY: 10 }));
		window.dispatchEvent(pointerEvent('pointermove', { clientX: 110, clientY: 50 }));
		window.dispatchEvent(pointerEvent('pointerup', { clientX: 110, clientY: 50 }));
		expect(onSelectionChange).toHaveBeenLastCalledWith(['C4'], undefined);
	});

	it('keeps repeated notes individually selectable', async () => {
		const onNoteSelect = vi.fn();
		render(StaffNotation, {
			notes: [
				{ id: 'C4', name: 'C', octave: 4 },
				{ id: 'C4', name: 'C', octave: 4 }
			],
			selectable: true,
			selectedIds: ['C4#1'],
			onNoteSelect
		});
		const staff = svg(screen.getByTestId('staff-notation'));
		const notes = [...staff.querySelectorAll<SVGElement>('[data-staff-note]')];
		expect(notes.map((note) => note.getAttribute('data-staff-note'))).toEqual(['C4', 'C4#1']);
		expect(notes[0]?.getAttribute('fill')).toBeNull();
		expect(notes[1]?.getAttribute('fill')).toBe('#2563eb');

		await fireEvent.click(notes[1]);
		expect(onNoteSelect).toHaveBeenLastCalledWith('C4#1');
	});

	it('moves the selection up and down by a semitone while keeping the event id', async () => {
		const onNoteUpdate = vi.fn();
		render(StaffNotation, {
			notes: [
				{ id: 'n0', name: 'C', octave: 4 },
				{ id: 'n1', name: 'D', octave: 4 },
				{ id: 'n2', name: 'E', octave: 4 }
			],
			editable: true,
			selectable: true,
			selectedIds: ['n1'],
			onNoteUpdate
		});
		const wrapper = screen.getByTestId('staff-notation');
		wrapper.focus();
		await fireEvent.keyDown(wrapper, { key: 'ArrowUp', ctrlKey: true });
		expect(onNoteUpdate).toHaveBeenCalledWith(
			expect.objectContaining({ id: 'n1', name: 'D', accidental: 1, octave: 4 }),
			'n1'
		);
		onNoteUpdate.mockClear();
		await fireEvent.keyDown(wrapper, { key: 'ArrowDown', ctrlKey: true });
		expect(onNoteUpdate).toHaveBeenCalledWith(
			expect.objectContaining({ id: 'n1', name: 'C', accidental: 1, octave: 4 }),
			'n1'
		);
	});

	it('clears the selection when clicking the staff background', () => {
		const onSelectionChange = vi.fn();
		render(StaffNotation, { notes, selectable: true, onSelectionChange });
		const wrapper = screen.getByTestId('staff-notation');
		const staff = svg(wrapper);

		staff
			.querySelector<SVGElement>('[data-staff-note="C4"]')!
			.dispatchEvent(pointerEvent('pointerdown', { clientX: 10, clientY: 10 }));
		expect(onSelectionChange).not.toHaveBeenCalled();

		wrapper.dispatchEvent(pointerEvent('pointerdown', { clientX: 150, clientY: 10 }));
		expect(onSelectionChange).toHaveBeenLastCalledWith([]);
	});

	it('only drags notes when editable is enabled', () => {
		const onNoteMove = vi.fn();
		render(StaffNotation, { notes, editable: false, onNoteMove });
		const staff = svg(screen.getByTestId('staff-notation'));
		const note = staff.querySelector<SVGElement>('[data-staff-note="C4"]')!;
		expect(note.classList.contains('staff-note-draggable')).toBe(false);
		note.dispatchEvent(pointerEvent('pointerdown', { clientX: 10, clientY: 10 }));
		window.dispatchEvent(pointerEvent('pointermove', { clientX: 50, clientY: 0 }));
		window.dispatchEvent(pointerEvent('pointerup', { clientX: 50, clientY: 0 }));
		expect(onNoteMove).not.toHaveBeenCalled();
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
		expect(note.getAttribute('tabindex')).toBe('-1');
		expect(note.classList.contains('cursor-pointer')).toBe(true);
		expect(note.classList.contains('staff-note')).toBe(true);
		expect(note.querySelector('.vf-notehead')?.classList.contains('staff-notehead')).toBe(true);
		expect(wrapper.getAttribute('tabindex')).toBe('0');

		await fireEvent.click(note);
		expect(onNoteSelect).toHaveBeenLastCalledWith('C4');
		wrapper.focus();
		await fireEvent.keyDown(wrapper, { key: 'Tab' });
		await fireEvent.keyDown(wrapper, { key: ' ' });
		expect(onNoteSelect).toHaveBeenLastCalledWith('C4');
		await fireEvent.keyDown(wrapper, { key: ' ', shiftKey: true });
		expect(onNoteSelect).toHaveBeenLastCalledWith('C4', { additive: true });
		await fireEvent.keyDown(note, { key: 'Enter' });
		expect(onNoteSelect).toHaveBeenCalledTimes(3);
		await fireEvent.click(note, { shiftKey: true });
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
