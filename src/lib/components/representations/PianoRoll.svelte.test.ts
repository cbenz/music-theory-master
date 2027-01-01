import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { chromaticNoteIds, notesInOctave, spelledNoteFromId } from '#lib/domain/index.ts';
import BenchPianoRollExample from '../BenchPianoRollExample.svelte';
import PianoRoll from './PianoRoll.svelte';
import PianoRollViewer from './PianoRollViewer.svelte';
import type { PianoRollEvent } from './piano-layout.ts';
import { defaultSnapStep, snapValue } from './PianoRollInteraction.svelte.ts';

const octave = notesInOctave(4);
const renderRoll = (props: import('svelte').ComponentProps<typeof PianoRoll>) =>
	render(PianoRoll, { props });
const renderViewer = (props: import('svelte').ComponentProps<typeof PianoRollViewer>) =>
	render(PianoRollViewer, { props });
const note = (id: string) => octave.find((candidate) => candidate.id === id)!;

function mockRect(
	element: Element,
	rect: { left?: number; top?: number; width: number; height?: number }
) {
	const left = rect.left ?? 0;
	const top = rect.top ?? 0;
	const height = rect.height ?? 28;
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

function pointerEvent(
	type: string,
	init: {
		clientX: number;
		clientY: number;
		pointerId?: number;
		shiftKey?: boolean;
		ctrlKey?: boolean;
	}
) {
	return new MouseEvent(type, {
		bubbles: true,
		cancelable: true,
		clientX: init.clientX,
		clientY: init.clientY,
		button: 0,
		buttons: 1,
		shiftKey: init.shiftKey ?? false,
		ctrlKey: init.ctrlKey ?? false
	});
}

function firePointer(
	target: EventTarget,
	type: string,
	init: { clientX: number; clientY: number; shiftKey?: boolean; ctrlKey?: boolean }
) {
	const event = pointerEvent(type, { ...init, pointerId: 7 });
	Object.defineProperty(event, 'pointerId', { value: 7 });
	target.dispatchEvent(event);
	return event;
}

describe('PianoRollInteraction helpers', () => {
	it('derives the default snap step from the time scale and snaps values', () => {
		expect(defaultSnapStep('beats', 4)).toBe(0.25);
		expect(defaultSnapStep('seconds', 4)).toBe(0.25);
		expect(defaultSnapStep('bars', 4)).toBe(0.0625);
		expect(snapValue(1.13, 0.25, 'nearest')).toBe(1.25);
		expect(snapValue(1.13, 0.25, 'floor')).toBe(1);
		expect(snapValue(1.13, 0, 'nearest')).toBe(1.13);
	});
});

describe('PianoRollViewer', () => {
	it('raises actionable rows and lanes to 40px on phone widths', () => {
		const events = [{ id: 'c4', note: note('C4'), start: 0, duration: 2 }];
		renderViewer({
			notes: octave,
			events,
			timelineTotal: 4,
			editable: true
		});
		expect(screen.getByTestId('piano-roll-row-C4').className).toContain('h-10');
		expect(screen.getByTestId('piano-roll-lane-C4').className).toContain('h-10');
	});

	it('renders rows, ruler and events statelessly without edit controls', () => {
		const events = [{ id: 'c4', note: note('C4'), start: 0, duration: 2 }];
		renderViewer({
			notes: octave,
			events,
			timelineTotal: 4,
			editable: false
		});
		expect(screen.getByTestId('piano-roll-cell-c4')).toBeTruthy();
		expect(screen.getByTestId('piano-roll-lane-C4')).toBeTruthy();
		expect(screen.queryByTestId('piano-roll-delete')).toBeNull();
		expect(screen.queryByTestId('piano-roll-cell-c4-resize-left')).toBeNull();
	});

	it('hides the pitch label column in rhythm mode', () => {
		renderViewer({
			notes: octave,
			events: [{ id: 'c4', note: note('C4'), start: 0, duration: 2 }],
			mode: 'rhythm',
			timelineTotal: 4
		});
		const row = screen.getByTestId('piano-roll-row-rhythm');
		expect(row.querySelector('.sr-only')).toBeNull();
		expect(row.textContent?.trim()).toBe('');
		const rulerRow =
			screen.getByTestId('piano-roll-ruler').parentElement?.parentElement?.parentElement;
		expect(rulerRow?.querySelector('span.w-10')).toBeNull();
	});

	it('marks overlapping rhythm events as errors and leaves pitched overlaps valid', async () => {
		const events = [
			{ id: 'a', note: note('C4'), start: 0, duration: 2 },
			{ id: 'b', note: note('G4'), start: 1, duration: 1 },
			{ id: 'c', note: note('E4'), start: 2, duration: 1 }
		];
		const { rerender } = renderRoll({ notes: octave, events, mode: 'rhythm', duration: 4 });
		const a = screen.getByTestId('piano-roll-cell-a');
		const b = screen.getByTestId('piano-roll-cell-b');
		const c = screen.getByTestId('piano-roll-cell-c');
		expect(a.getAttribute('data-overlap')).toBe('true');
		expect(a.className).toContain('border-destructive');
		expect(b.getAttribute('data-overlap')).toBe('true');
		expect(b.className).toContain('border-destructive');
		expect(c.getAttribute('data-overlap')).toBeNull();
		expect(c.className).toContain('border-primary/60');

		await rerender({ notes: octave, events, mode: 'pitched', duration: 4 });
		expect(screen.getByTestId('piano-roll-cell-a').getAttribute('data-overlap')).toBeNull();
		expect(screen.getByTestId('piano-roll-cell-b').getAttribute('data-overlap')).toBeNull();
	});

	it('exposes raw pointer and keyboard intents as callbacks without owning state', async () => {
		const onEventClick = vi.fn();
		const onKeyDown = vi.fn();
		const events = [{ id: 'c4', note: note('C4'), start: 0, duration: 2 }];
		renderViewer({
			notes: octave,
			events,
			timelineTotal: 4,
			selectable: true,
			editable: true,
			selectedEventIds: ['c4'],
			onEventClick,
			onKeyDown
		});
		const root = screen.getByTestId('piano-roll');
		root.focus();
		await fireEvent.keyDown(root, { key: 'ArrowRight', ctrlKey: true });
		expect(onKeyDown).toHaveBeenCalledTimes(1);
		await fireEvent.click(screen.getByTestId('piano-roll-cell-c4'), { shiftKey: true });
		expect(onEventClick).toHaveBeenCalledWith(
			expect.objectContaining({ id: 'c4' }),
			expect.objectContaining({ shiftKey: true })
		);
	});
});

describe('PianoRoll editing', () => {
	it('keeps the requested duration while extending scrollable content to fit late events', () => {
		renderRoll({
			notes: octave,
			events: [{ id: 'late', note: note('C4'), start: 2, duration: 1 }],
			duration: 1
		});
		const timeline = screen.getByTestId('piano-roll-timeline');
		expect(timeline.style.minWidth).toBe('384px');
		expect(screen.getByTestId('piano-roll').getAttribute('data-duration')).toBe('1');
		expect(
			screen.getAllByTestId('piano-roll-ruler-label').map((label) => label.textContent)
		).toEqual(['1']);
		const bar = screen.getByTestId('piano-roll-cell-late');
		expect(parseFloat(bar.style.left)).toBeCloseTo(66.6667, 3);
		expect(parseFloat(bar.style.width)).toBeCloseTo(33.3333, 3);
	});

	it('draws a snapped event by dragging horizontally on an empty cell', async () => {
		const onEventCreate = vi.fn();
		renderRoll({
			notes: octave,
			events: [{ id: 'base', note: note('G4'), start: 0, duration: 4 }],
			displayedNoteIds: ['C4', 'G4'],
			editable: true,
			snapStep: 0.25,
			duration: 4,
			timeScale: 'beats',
			onEventCreate
		});
		const lane = screen.getByTestId('piano-roll-lane-C4');
		mockRect(lane, { width: 400 });
		firePointer(lane, 'pointerdown', { ctrlKey: true, clientX: 100, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 250, clientY: 14 });
		await Promise.resolve();
		expect(screen.getByTestId('piano-roll-cell-__draft__')).toBeTruthy();
		firePointer(window, 'pointerup', { clientX: 250, clientY: 14 });

		expect(onEventCreate).toHaveBeenCalledTimes(1);
		const created = onEventCreate.mock.calls[0]?.[0] as PianoRollEvent | undefined;
		expect(created).toMatchObject({ note: { id: 'C4' }, start: 1, duration: 1.5 });
		expect(typeof created?.id).toBe('string');
	});

	it('keeps defaultDuration for drag-drawn events when allowResize is false', () => {
		const onEventCreate = vi.fn();
		renderRoll({
			notes: octave,
			events: [{ id: 'base', note: note('G4'), start: 0, duration: 4 }],
			displayedNoteIds: ['C4', 'G4'],
			editable: true,
			allowResize: false,
			snapStep: 0.25,
			defaultDuration: 0.5,
			duration: 4,
			onEventCreate
		});
		const lane = screen.getByTestId('piano-roll-lane-C4');
		mockRect(lane, { width: 400 });
		firePointer(lane, 'pointerdown', { ctrlKey: true, clientX: 100, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 300, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 300, clientY: 10 });

		expect(onEventCreate).toHaveBeenCalledWith(
			expect.objectContaining({ start: 1, duration: 0.5 })
		);
	});

	it('creates an event with defaultDuration on a click without movement', () => {
		const onEventCreate = vi.fn();
		renderRoll({
			notes: octave,
			events: [{ id: 'base', note: note('G4'), start: 0, duration: 4 }],
			displayedNoteIds: ['C4', 'G4'],
			editable: true,
			snapStep: 0.25,
			defaultDuration: 0.5,
			duration: 4,
			onEventCreate
		});
		const lane = screen.getByTestId('piano-roll-lane-C4');
		mockRect(lane, { width: 400 });
		firePointer(lane, 'pointerdown', { ctrlKey: true, clientX: 100, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 102, clientY: 11 });

		expect(onEventCreate).toHaveBeenCalledWith(
			expect.objectContaining({ start: 1, duration: 0.5 })
		);
	});

	it('disables snapping when snapStep is zero', () => {
		const onEventCreate = vi.fn();
		renderRoll({
			notes: octave,
			events: [{ id: 'base', note: note('G4'), start: 0, duration: 4 }],
			displayedNoteIds: ['C4', 'G4'],
			editable: true,
			snapStep: 0,
			duration: 4,
			onEventCreate
		});
		const lane = screen.getByTestId('piano-roll-lane-C4');
		mockRect(lane, { width: 400 });
		firePointer(lane, 'pointerdown', { ctrlKey: true, clientX: 103, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 247, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 247, clientY: 10 });

		const created = onEventCreate.mock.calls[0]?.[0] as PianoRollEvent | undefined;
		expect(created?.start).toBeCloseTo(1.03);
		expect(created?.duration).toBeCloseTo(1.44);
	});

	it('creates an event on a plain click when createOnPlainClick is enabled', () => {
		const onEventCreate = vi.fn();
		renderRoll({
			notes: octave,
			events: [{ id: 'base', note: note('G4'), start: 0, duration: 4 }],
			displayedNoteIds: ['C4', 'G4'],
			editable: true,
			createOnPlainClick: true,
			snapStep: 1,
			defaultDuration: 1,
			duration: 4,
			onEventCreate
		});
		const lane = screen.getByTestId('piano-roll-lane-C4');
		expect(lane.className).toContain('cursor-pointer');
		mockRect(lane, { width: 400 });
		firePointer(lane, 'pointerdown', { clientX: 200, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 200, clientY: 10 });

		expect(onEventCreate).toHaveBeenCalledTimes(1);
		const created = onEventCreate.mock.calls[0]?.[0] as PianoRollEvent | undefined;
		expect(created?.note.id).toBe('C4');
		expect(created?.start).toBe(2);
		expect(created?.duration).toBe(1);
	});

	it('keeps requiring Ctrl for a plain click by default', () => {
		const onEventCreate = vi.fn();
		renderRoll({
			notes: octave,
			events: [{ id: 'base', note: note('G4'), start: 0, duration: 4 }],
			displayedNoteIds: ['C4', 'G4'],
			editable: true,
			snapStep: 1,
			defaultDuration: 1,
			duration: 4,
			onEventCreate
		});
		const lane = screen.getByTestId('piano-roll-lane-C4');
		expect(lane.className).not.toContain('cursor-pointer');
		mockRect(lane, { width: 400 });
		firePointer(lane, 'pointerdown', { clientX: 200, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 200, clientY: 10 });

		expect(onEventCreate).not.toHaveBeenCalled();
	});

	it('does not draw when editable is false', () => {
		const onEventCreate = vi.fn();
		renderRoll({
			notes: octave,
			events: [{ id: 'base', note: note('G4'), start: 0, duration: 4 }],
			displayedNoteIds: ['C4', 'G4'],
			editable: false,
			onEventCreate
		});
		const lane = screen.getByTestId('piano-roll-lane-C4');
		mockRect(lane, { width: 400 });
		firePointer(lane, 'pointerdown', { ctrlKey: true, clientX: 100, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 250, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 250, clientY: 10 });
		expect(onEventCreate).not.toHaveBeenCalled();
	});

	it('moves an event freely on time and pitch during the same drag', () => {
		const onEventUpdate = vi.fn();
		renderRoll({
			notes: [note('E4'), note('D4'), note('C4')],
			events: [{ id: 'e1', note: note('E4'), start: 0, duration: 1 }],
			editable: true,
			snapStep: 0.25,
			duration: 4,
			onEventUpdate
		});
		const bar = screen.getByTestId('piano-roll-cell-e1');
		const lane = bar.closest('[data-piano-roll-lane]')!;
		mockRect(lane, { width: 400 });
		firePointer(bar, 'pointerdown', { clientX: 40, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 80, clientY: 42 });
		firePointer(window, 'pointerup', { clientX: 80, clientY: 42 });

		expect(onEventUpdate).toHaveBeenCalledTimes(1);
		expect(onEventUpdate).toHaveBeenCalledWith(
			expect.objectContaining({
				id: 'e1',
				note: note('D4'),
				start: 0.5,
				duration: 1
			})
		);
	});

	it('moves an event to another pitch locked to the pitch axis', () => {
		const onEventUpdate = vi.fn();
		renderRoll({
			notes: [note('E4'), note('D4'), note('C4')],
			events: [{ id: 'e1', note: note('E4'), start: 0, duration: 1 }],
			editable: true,
			snapStep: 0.25,
			duration: 4,
			onEventUpdate
		});
		const bar = screen.getByTestId('piano-roll-cell-e1');
		const lane = bar.closest('[data-piano-roll-lane]')!;
		mockRect(lane, { width: 400 });
		firePointer(bar, 'pointerdown', { clientX: 40, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 42, clientY: 42 });
		firePointer(window, 'pointerup', { clientX: 42, clientY: 42 });

		expect(onEventUpdate).toHaveBeenCalledWith(
			expect.objectContaining({
				id: 'e1',
				note: note('D4'),
				start: 0
			})
		);
	});

	it('trims drawn rhythm events to the free gap before the next event', () => {
		const onEventCreate = vi.fn();
		renderRoll({
			notes: octave,
			mode: 'rhythm',
			events: [{ id: 'existing', note: note('G4'), start: 2, duration: 2 }],
			editable: true,
			snapStep: 0.25,
			duration: 4,
			onEventCreate
		});
		const lane = screen.getByTestId('piano-roll-lane-rhythm');
		mockRect(lane, { width: 400 });
		firePointer(lane, 'pointerdown', { ctrlKey: true, clientX: 20, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 300, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 300, clientY: 10 });

		expect(onEventCreate).toHaveBeenCalledWith(expect.objectContaining({ start: 0, duration: 2 }));

		onEventCreate.mockClear();
		firePointer(lane, 'pointerdown', { ctrlKey: true, clientX: 210, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 210, clientY: 10 });
		expect(onEventCreate).not.toHaveBeenCalled();
	});

	it('blocks moving and resizing rhythm events into overlaps', () => {
		const onEventUpdate = vi.fn();
		renderRoll({
			notes: octave,
			mode: 'rhythm',
			events: [
				{ id: 'e1', note: note('C4'), start: 0, duration: 1 },
				{ id: 'e2', note: note('G4'), start: 2, duration: 1 }
			],
			selectedEventIds: ['e1'],
			editable: true,
			snapStep: 0.25,
			duration: 4,
			onEventUpdate
		});
		const bar = screen.getByTestId('piano-roll-cell-e1');
		const lane = bar.closest('[data-piano-roll-lane]')!;
		mockRect(lane, { width: 400 });

		firePointer(bar, 'pointerdown', { clientX: 0, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 150, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 150, clientY: 10 });
		expect(onEventUpdate).not.toHaveBeenCalled();

		const right = screen.getByTestId('piano-roll-cell-e1-resize-right');
		firePointer(right, 'pointerdown', { clientX: 100, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 250, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 250, clientY: 10 });
		expect(onEventUpdate).not.toHaveBeenCalled();

		firePointer(bar, 'pointerdown', { clientX: 0, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 300, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 300, clientY: 10 });
		expect(onEventUpdate).toHaveBeenCalledWith(
			expect.objectContaining({ id: 'e1', start: 3, duration: 1 })
		);
		onEventUpdate.mockClear();

		firePointer(right, 'pointerdown', { clientX: 100, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 200, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 200, clientY: 10 });
		expect(onEventUpdate).toHaveBeenCalledWith(expect.objectContaining({ id: 'e1', duration: 2 }));
	});

	it('blocks keyboard moves and resizes that would overlap in rhythm mode', async () => {
		const onEventUpdate = vi.fn();
		renderRoll({
			notes: octave,
			mode: 'rhythm',
			events: [
				{ id: 'e1', note: note('C4'), start: 1, duration: 1 },
				{ id: 'e2', note: note('G4'), start: 1.5, duration: 1 }
			],
			selectedEventIds: ['e1'],
			editable: true,
			snapStep: 0.25,
			duration: 4,
			onEventUpdate
		});
		const bar = screen.getByTestId('piano-roll-cell-e1');
		await fireEvent.keyDown(bar, { key: 'ArrowRight', ctrlKey: true });
		await fireEvent.keyDown(bar, { key: 'ArrowRight', ctrlKey: true, shiftKey: true });
		expect(onEventUpdate).not.toHaveBeenCalled();
	});

	it('only moves in time in rhythm mode', () => {
		const onEventUpdate = vi.fn();
		renderRoll({
			notes: octave,
			mode: 'rhythm',
			events: [{ id: 'e1', note: note('C4'), start: 0, duration: 1 }],
			editable: true,
			snapStep: 0.25,
			duration: 4,
			onEventUpdate
		});
		const bar = screen.getByTestId('piano-roll-cell-e1');
		const lane = bar.closest('[data-piano-roll-lane]')!;
		mockRect(lane, { width: 400 });
		firePointer(bar, 'pointerdown', { clientX: 40, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 40, clientY: 74 });
		firePointer(window, 'pointerup', { clientX: 40, clientY: 74 });
		expect(onEventUpdate).not.toHaveBeenCalled();

		firePointer(bar, 'pointerdown', { clientX: 40, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 100, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 100, clientY: 10 });
		expect(onEventUpdate).toHaveBeenCalledWith(
			expect.objectContaining({ note: note('C4'), start: 0.5 })
		);
	});

	it('resizes from both handles with a minimum of one snap step', () => {
		const onEventUpdate = vi.fn();
		renderRoll({
			notes: octave,
			events: [{ id: 'e1', note: note('C4'), start: 1, duration: 1 }],
			selectedEventIds: ['e1'],
			editable: true,
			snapStep: 0.25,
			duration: 4,
			onEventUpdate
		});
		const right = screen.getByTestId('piano-roll-cell-e1-resize-right');
		const left = screen.getByTestId('piano-roll-cell-e1-resize-left');
		const lane = screen.getByTestId('piano-roll-cell-e1').closest('[data-piano-roll-lane]')!;
		mockRect(lane, { width: 400 });

		firePointer(right, 'pointerdown', { clientX: 200, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 300, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 300, clientY: 10 });
		expect(onEventUpdate).toHaveBeenLastCalledWith(
			expect.objectContaining({ start: 1, duration: 2 })
		);

		firePointer(right, 'pointerdown', { clientX: 200, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 110, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 110, clientY: 10 });
		expect(onEventUpdate).toHaveBeenLastCalledWith(
			expect.objectContaining({ start: 1, duration: 0.25 })
		);

		firePointer(left, 'pointerdown', { clientX: 100, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 60, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 60, clientY: 10 });
		expect(onEventUpdate).toHaveBeenLastCalledWith(
			expect.objectContaining({ start: 0.5, duration: 1.5 })
		);
	});

	it('gates resize, move and per-event readonly while keeping selection available', async () => {
		const onEventUpdate = vi.fn();
		const onEventSelect = vi.fn();
		const events = [
			{ id: 'editable', note: note('C4'), start: 1, duration: 1 },
			{ id: 'locked', note: note('D4'), start: 1, duration: 1, readonly: true }
		];
		const { rerender } = renderRoll({
			notes: octave,
			events,
			selectedEventIds: ['editable', 'locked'],
			editable: true,
			allowResize: false,
			allowMove: false,
			duration: 4,
			snapStep: 0.25,
			onEventUpdate,
			onEventSelect
		});

		expect(screen.queryByTestId('piano-roll-cell-editable-resize-right')).toBeNull();
		const editableBar = screen.getByTestId('piano-roll-cell-editable');
		mockRect(editableBar.closest('[data-piano-roll-lane]')!, { width: 400 });
		firePointer(editableBar, 'pointerdown', { clientX: 100, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 200, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 200, clientY: 10 });
		expect(onEventUpdate).not.toHaveBeenCalled();
		await fireEvent.click(editableBar);
		expect(onEventSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'editable' }));

		await rerender({
			notes: octave,
			events,
			selectedEventIds: ['locked'],
			editable: true,
			allowResize: true,
			allowMove: true,
			duration: 4,
			snapStep: 0.25,
			onEventUpdate,
			onEventSelect
		});
		expect(screen.queryByTestId('piano-roll-cell-locked-resize-right')).toBeNull();
		const lockedBar = screen.getByTestId('piano-roll-cell-locked');
		mockRect(lockedBar.closest('[data-piano-roll-lane]')!, { width: 400 });
		firePointer(lockedBar, 'pointerdown', { clientX: 100, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 200, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 200, clientY: 10 });
		expect(onEventUpdate).not.toHaveBeenCalled();
		onEventSelect.mockClear();
		await fireEvent.click(lockedBar);
		expect(onEventSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'locked' }));
	});

	it('keeps the delete toolbar slot stable when selection changes', async () => {
		const events = [{ id: 'e1', note: note('C4'), start: 1, duration: 1 }];
		const { rerender } = renderRoll({
			notes: octave,
			events,
			selectedEventIds: [],
			editable: true,
			duration: 4
		});
		const toolbar = screen.getByTestId('piano-roll-toolbar');
		expect(toolbar.className).toContain('h-10');
		expect(screen.queryByTestId('piano-roll-delete')).toBeNull();

		await rerender({
			notes: octave,
			events,
			selectedEventIds: ['e1'],
			editable: true,
			duration: 4
		});
		expect(screen.getByTestId('piano-roll-toolbar')).toBe(toolbar);
		expect(screen.getByTestId('piano-roll-delete')).toBeTruthy();
	});

	it('moves selected events across pitch rows with Ctrl+arrows while keeping the keyboard focus separate', async () => {
		render(BenchPianoRollExample, {
			props: {
				id: 'focus',
				label: 'Focus',
				propsCode: '',
				notes: [note('E4'), note('D4'), note('C4')],
				initialEvents: [{ id: 'e1', note: note('E4'), start: 0, duration: 1 }],
				editable: true,
				selectable: true,
				duration: 4,
				snapStep: 0.25
			}
		});
		const root = screen.getByTestId('bench-roll-example-focus-roll');
		root.focus();
		await fireEvent.keyDown(root, { key: 'Tab' });
		await fireEvent.keyDown(root, { key: ' ' });
		await fireEvent.keyDown(root, { key: 'ArrowDown', ctrlKey: true });
		await waitFor(() => {
			const moved = screen.getByTestId('bench-roll-example-focus-cell-e1');
			expect(moved.getAttribute('data-note-id')).toBe('D4');
			expect(moved.getAttribute('data-selected')).toBe('true');
		});
	});

	it('replaces selection without Shift, adds with Shift, toggles selected off and keeps selection while dragging', async () => {
		const events = [
			{ id: 'a', note: note('C4'), start: 0, duration: 1 },
			{ id: 'b', note: note('D4'), start: 1, duration: 1 }
		];
		render(BenchPianoRollExample, {
			props: {
				id: 'selection',
				label: 'Selection',
				propsCode: '',
				notes: [note('C4'), note('D4')],
				initialEvents: events,
				initialSelectedEventIds: ['a'],
				editable: true,
				selectable: true,
				duration: 4,
				snapStep: 0.25
			}
		});
		const a = () => screen.getByTestId('bench-roll-example-selection-cell-a');
		const b = () => screen.getByTestId('bench-roll-example-selection-cell-b');
		expect(a().getAttribute('data-selected')).toBe('true');

		await fireEvent.click(b());
		expect(b().getAttribute('data-selected')).toBe('true');
		expect(a().getAttribute('data-selected')).toBeNull();

		await fireEvent.click(a(), { shiftKey: true });
		expect(a().getAttribute('data-selected')).toBe('true');
		expect(b().getAttribute('data-selected')).toBe('true');

		await fireEvent.click(a());
		expect(a().getAttribute('data-selected')).toBe('true');
		expect(b().getAttribute('data-selected')).toBeNull();
		await fireEvent.click(a());
		expect(a().getAttribute('data-selected')).toBeNull();

		await fireEvent.click(a(), { shiftKey: true });
		await fireEvent.click(b(), { shiftKey: true });
		expect(a().getAttribute('data-selected')).toBe('true');
		expect(b().getAttribute('data-selected')).toBe('true');
		await fireEvent.click(a(), { shiftKey: true });
		expect(a().getAttribute('data-selected')).toBeNull();
		expect(b().getAttribute('data-selected')).toBe('true');

		const lane = b().closest('[data-piano-roll-lane]')!;
		mockRect(lane, { width: 400 });
		firePointer(b(), 'pointerdown', { clientX: 40, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 100, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 100, clientY: 10 });
		expect(b().getAttribute('data-selected')).toBe('true');
		expect(a().getAttribute('data-selected')).toBeNull();
	});

	it('does not move focus to the event on pointer down', async () => {
		render(BenchPianoRollExample, {
			props: {
				id: 'focus-deselect',
				label: 'Focus deselect',
				propsCode: '',
				notes: [note('C4'), note('D4')],
				initialEvents: [{ id: 'a', note: note('C4'), start: 0, duration: 1 }],
				initialSelectedEventIds: ['a'],
				editable: true,
				selectable: true,
				duration: 4,
				snapStep: 0.25
			}
		});
		const bar = screen.getByTestId('bench-roll-example-focus-deselect-cell-a');
		firePointer(bar, 'pointerdown', { clientX: 20, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 20, clientY: 10 });
		await fireEvent.click(bar, { shiftKey: true });
		expect(bar.getAttribute('data-selected')).toBeNull();
		expect(document.activeElement).not.toBe(bar);
	});

	it('removes selected events through the Lucide delete button and keyboard', async () => {
		const onEventDelete = vi.fn();
		const events = [
			{ id: 'editable', note: note('C4'), start: 1, duration: 1 },
			{ id: 'editable2', note: note('E4'), start: 2, duration: 1 },
			{ id: 'locked', note: note('D4'), start: 1, duration: 1, readonly: true }
		];
		renderRoll({
			notes: octave,
			events,
			selectedEventIds: ['editable', 'editable2', 'locked'],
			editable: true,
			duration: 4,
			onEventDelete
		});
		const button = screen.getByTestId('piano-roll-delete');
		expect(button.querySelector('svg')).toBeTruthy();
		expect(button.getAttribute('aria-label')).toBeTruthy();
		await fireEvent.click(button);
		expect(onEventDelete).toHaveBeenCalledTimes(2);
		expect(onEventDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 'editable' }));
		expect(onEventDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 'editable2' }));

		onEventDelete.mockClear();
		await fireEvent.keyDown(screen.getByTestId('piano-roll-cell-editable'), { key: 'Delete' });
		expect(onEventDelete).toHaveBeenCalledTimes(2);
		expect(onEventDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 'editable' }));
		expect(onEventDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 'editable2' }));

		onEventDelete.mockClear();
		await fireEvent.keyDown(screen.getByTestId('piano-roll-cell-locked'), { key: 'Backspace' });
		expect(onEventDelete).not.toHaveBeenCalled();
	});

	it('selects all events with Ctrl+A and clears them with Ctrl+Shift+A', async () => {
		const onEventSelectionChange = vi.fn();
		renderRoll({
			notes: [note('C4'), note('D4'), note('E4')],
			events: [
				{ id: 'a', note: note('C4'), start: 0, duration: 1 },
				{ id: 'b', note: note('E4'), start: 1, duration: 1 }
			],
			selectable: true,
			allowBoxSelect: true,
			duration: 4,
			onEventSelectionChange
		});
		const root = screen.getByTestId('piano-roll');
		root.focus();
		await fireEvent.keyDown(root, { key: 'a', ctrlKey: true });
		expect(onEventSelectionChange).toHaveBeenLastCalledWith(expect.arrayContaining(['a', 'b']));
		await fireEvent.keyDown(root, { key: 'a', ctrlKey: true, shiftKey: true });
		expect(onEventSelectionChange).toHaveBeenLastCalledWith([]);
	});

	it('supports keyboard selection, movement, pitch change and Ctrl+Shift resize on the selection', async () => {
		const onEventUpdate = vi.fn();
		const onEventSelect = vi.fn();
		const events = [{ id: 'e1', note: note('D4'), start: 1, duration: 1 }];
		renderRoll({
			notes: [note('E4'), note('D4'), note('C4')],
			events,
			editable: true,
			selectable: true,
			selectedEventIds: ['e1'],
			snapStep: 0.25,
			duration: 4,
			onEventUpdate,
			onEventSelect
		});
		const root = screen.getByTestId('piano-roll');
		root.focus();
		await fireEvent.keyDown(root, { key: 'Tab' });
		await fireEvent.keyDown(root, { key: ' ' });
		expect(onEventSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'e1' }));

		await fireEvent.keyDown(root, { key: 'ArrowRight', ctrlKey: true });
		expect(onEventUpdate).toHaveBeenLastCalledWith(
			expect.objectContaining({ start: 1.25, duration: 1 })
		);
		await fireEvent.keyDown(root, { key: 'ArrowLeft', ctrlKey: true });
		expect(onEventUpdate).toHaveBeenLastCalledWith(
			expect.objectContaining({ start: 0.75, duration: 1 })
		);
		await fireEvent.keyDown(root, { key: 'ArrowUp', ctrlKey: true });
		expect(onEventUpdate).toHaveBeenLastCalledWith(
			expect.objectContaining({ note: note('E4'), start: 1 })
		);
		await fireEvent.keyDown(root, { key: 'ArrowDown', ctrlKey: true });
		expect(onEventUpdate).toHaveBeenLastCalledWith(
			expect.objectContaining({ note: note('C4'), start: 1 })
		);
		await fireEvent.keyDown(root, { key: 'ArrowRight', ctrlKey: true, shiftKey: true });
		expect(onEventUpdate).toHaveBeenLastCalledWith(
			expect.objectContaining({ start: 1, duration: 1.25 })
		);
		await fireEvent.keyDown(root, { key: 'ArrowLeft', ctrlKey: true, shiftKey: true });
		expect(onEventUpdate).toHaveBeenLastCalledWith(
			expect.objectContaining({ start: 1, duration: 0.75 })
		);
	});

	it('steps Ctrl+arrows to the next rendered lane, including back down the ladder', async () => {
		render(BenchPianoRollExample, {
			props: {
				id: 'lanes',
				label: 'Lanes',
				propsCode: '',
				notes: [note('E4'), note('D4'), note('C4')],
				initialEvents: [{ id: 'e1', note: note('D4'), start: 0, duration: 1 }],
				initialSelectedEventIds: ['e1'],
				editable: true,
				selectable: true,
				duration: 4,
				snapStep: 0.25
			}
		});
		const root = screen.getByTestId('bench-roll-example-lanes-roll');
		root.focus();
		await fireEvent.keyDown(root, { key: 'ArrowUp', ctrlKey: true });
		await waitFor(() => {
			const moved = screen.getByTestId('bench-roll-example-lanes-cell-e1');
			expect(moved.getAttribute('data-note-id')).toBe('E4');
		});
		await fireEvent.keyDown(root, { key: 'ArrowDown', ctrlKey: true });
		await waitFor(() => {
			const moved = screen.getByTestId('bench-roll-example-lanes-cell-e1');
			expect(moved.getAttribute('data-note-id')).toBe('D4');
		});
		await fireEvent.keyDown(root, { key: 'ArrowDown', ctrlKey: true });
		await waitFor(() => {
			const moved = screen.getByTestId('bench-roll-example-lanes-cell-e1');
			expect(moved.getAttribute('data-note-id')).toBe('C4');
		});
	});

	it('steps Ctrl+arrows over hidden pitches to the next displayed lane', async () => {
		const onEventUpdate = vi.fn();
		const chromatic = chromaticNoteIds(4).map((id) => spelledNoteFromId(id)!);
		const chromaticNote = (id: string) => chromatic.find((candidate) => candidate.id === id)!;
		const notes = [chromaticNote('F4'), chromaticNote('F#4'), chromaticNote('G4')];
		const events = [{ id: 'e1', note: chromaticNote('F4'), start: 0, duration: 1 }];
		renderRoll({
			notes,
			events,
			displayedNoteIds: ['F4', 'G4'],
			editable: true,
			selectable: true,
			selectedEventIds: ['e1'],
			snapStep: 0.25,
			duration: 4,
			onEventUpdate
		});
		const root = screen.getByTestId('piano-roll');
		root.focus();
		await fireEvent.keyDown(root, { key: 'ArrowUp', ctrlKey: true });
		expect(onEventUpdate).toHaveBeenLastCalledWith(
			expect.objectContaining({ id: 'e1', note: chromaticNote('G4') })
		);
	});

	it('stops at the highest and lowest rendered lanes instead of inventing a note', async () => {
		const onEventUpdate = vi.fn();
		const events = [{ id: 'e1', note: note('E4'), start: 0, duration: 1 }];
		renderRoll({
			notes: [note('E4'), note('D4'), note('C4')],
			events,
			editable: true,
			selectable: true,
			selectedEventIds: ['e1'],
			snapStep: 0.25,
			duration: 4,
			onEventUpdate
		});
		const root = screen.getByTestId('piano-roll');
		root.focus();
		await fireEvent.keyDown(root, { key: 'ArrowUp', ctrlKey: true });
		expect(onEventUpdate).not.toHaveBeenCalled();

		await fireEvent.keyDown(root, { key: 'ArrowDown', ctrlKey: true });
		expect(onEventUpdate).toHaveBeenLastCalledWith(expect.objectContaining({ note: note('D4') }));
	});

	it('gates keyboard moves and resize with allowMove, allowResize and readonly', async () => {
		const onEventUpdate = vi.fn();
		const events = [{ id: 'e1', note: note('C4'), start: 1, duration: 1 }];
		const { rerender } = renderRoll({
			notes: octave,
			events,
			selectedEventIds: ['e1'],
			editable: true,
			allowMove: false,
			allowResize: false,
			snapStep: 0.25,
			duration: 4,
			onEventUpdate
		});
		const root = screen.getByTestId('piano-roll');
		root.focus();
		await fireEvent.keyDown(root, { key: 'ArrowRight', ctrlKey: true });
		await fireEvent.keyDown(root, { key: 'ArrowRight', ctrlKey: true, shiftKey: true });
		expect(onEventUpdate).not.toHaveBeenCalled();

		await rerender({
			notes: octave,
			events: [{ id: 'e1', note: note('C4'), start: 1, duration: 1, readonly: true }],
			selectedEventIds: ['e1'],
			editable: true,
			allowMove: true,
			allowResize: true,
			snapStep: 0.25,
			duration: 4,
			onEventUpdate
		});
		await fireEvent.keyDown(root, { key: 'ArrowRight', ctrlKey: true });
		expect(onEventUpdate).not.toHaveBeenCalled();
	});

	it('selects timeline events with a marquee when allowBoxSelect is enabled', async () => {
		const onEventSelectionChange = vi.fn();
		const events = [
			{ id: 'a', note: note('C4'), start: 0, duration: 1 },
			{ id: 'b', note: note('E4'), start: 1, duration: 1 },
			{ id: 'c', note: note('G4'), start: 2, duration: 1 }
		];
		renderRoll({
			notes: octave,
			events,
			editable: true,
			selectable: true,
			allowBoxSelect: true,
			duration: 4,
			onEventSelectionChange
		});
		const root = screen.getByTestId('piano-roll');
		mockRect(root, { width: 500, height: 200 });
		mockRect(screen.getByTestId('piano-roll-cell-a'), { left: 20, top: 20, width: 40, height: 20 });
		mockRect(screen.getByTestId('piano-roll-cell-b'), { left: 80, top: 50, width: 40, height: 20 });
		mockRect(screen.getByTestId('piano-roll-cell-c'), {
			left: 300,
			top: 20,
			width: 40,
			height: 20
		});
		const lane = screen.getByTestId('piano-roll-lane-D4');
		firePointer(lane, 'pointerdown', { clientX: 10, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 100, clientY: 80 });
		await Promise.resolve();
		expect(screen.getByTestId('piano-roll-marquee')).toBeTruthy();
		firePointer(window, 'pointerup', { clientX: 100, clientY: 80 });
		expect(onEventSelectionChange).toHaveBeenCalledWith(
			expect.arrayContaining(['a', 'b']),
			undefined
		);
		expect(onEventSelectionChange.mock.calls[0]?.[0]).toHaveLength(2);
		await waitFor(() => expect(screen.queryByTestId('piano-roll-marquee')).toBeNull());

		firePointer(lane, 'pointerdown', { clientX: 10, clientY: 10, shiftKey: true });
		firePointer(window, 'pointermove', { clientX: 100, clientY: 80 });
		firePointer(window, 'pointerup', { clientX: 100, clientY: 80 });
		expect(onEventSelectionChange).toHaveBeenLastCalledWith(expect.arrayContaining(['a', 'b']), {
			additive: true
		});
	});

	it('starts marquee selection from the gap between timeline lanes', async () => {
		const onEventSelectionChange = vi.fn();
		const events = [
			{ id: 'a', note: note('C4'), start: 0, duration: 1 },
			{ id: 'b', note: note('E4'), start: 1, duration: 1 }
		];
		renderRoll({
			notes: octave,
			events,
			editable: true,
			selectable: true,
			allowBoxSelect: true,
			duration: 4,
			onEventSelectionChange
		});
		mockRect(screen.getByTestId('piano-roll'), { width: 500, height: 200 });
		mockRect(screen.getByTestId('piano-roll-cell-a'), { left: 20, top: 20, width: 40, height: 20 });

		const down = firePointer(screen.getByTestId('piano-roll-rows'), 'pointerdown', {
			clientX: 10,
			clientY: 10
		});
		expect(down.defaultPrevented).toBe(true);
		firePointer(window, 'pointermove', { clientX: 100, clientY: 80 });
		await Promise.resolve();
		expect(screen.getByTestId('piano-roll-marquee')).toBeTruthy();
		firePointer(window, 'pointerup', { clientX: 100, clientY: 80 });
		expect(onEventSelectionChange).toHaveBeenCalledWith(['a'], undefined);
	});

	it('clears the selection when clicking the background without drag', () => {
		const onEventSelectionChange = vi.fn();
		const events = [
			{ id: 'a', note: note('C4'), start: 0, duration: 1 },
			{ id: 'b', note: note('E4'), start: 1, duration: 1 }
		];
		renderRoll({
			notes: octave,
			events,
			selectable: true,
			duration: 4,
			onEventSelectionChange
		});

		firePointer(screen.getByTestId('piano-roll-lane-D4'), 'pointerdown', {
			clientX: 10,
			clientY: 10
		});
		expect(onEventSelectionChange).toHaveBeenLastCalledWith([]);

		onEventSelectionChange.mockClear();
		firePointer(screen.getByTestId('piano-roll-cell-a'), 'pointerdown', {
			clientX: 20,
			clientY: 20
		});
		expect(onEventSelectionChange).not.toHaveBeenCalled();
	});

	it('clears the selection when a box-select pointerdown stays still', () => {
		const onEventSelectionChange = vi.fn();
		const events = [{ id: 'a', note: note('C4'), start: 0, duration: 1 }];
		renderRoll({
			notes: octave,
			events,
			selectable: true,
			allowBoxSelect: true,
			duration: 4,
			onEventSelectionChange
		});
		const rows = screen.getByTestId('piano-roll-rows');
		firePointer(rows, 'pointerdown', { clientX: 10, clientY: 10 });
		firePointer(window, 'pointerup', { clientX: 10, clientY: 10 });
		expect(onEventSelectionChange).toHaveBeenLastCalledWith([]);
	});

	it('omits the empty pitch label column in the no-timeline picker', () => {
		const { unmount } = renderViewer({ notes: octave });
		expect(screen.getByTestId('piano-roll-cell-C4').querySelector('.w-10')).toBeNull();
		unmount();

		renderViewer({ notes: octave, showNoteNames: true });
		expect(screen.getByTestId('piano-roll-cell-C4').querySelector('.w-10')).toBeTruthy();
	});

	it('renders events as full-width selectable rows when the timeline is disabled', async () => {
		const onEventSelect = vi.fn();
		const events = [
			{ id: 'a', note: note('C4'), start: 0, duration: 1 },
			{ id: 'b', note: note('E4'), start: 1, duration: 2 }
		];
		renderRoll({
			notes: octave,
			events,
			showTimeline: false,
			selectedEventIds: ['b'],
			onEventSelect
		});
		expect(screen.getByTestId('piano-roll').getAttribute('data-timeline')).toBe('false');
		expect(screen.getByTestId('piano-roll').getAttribute('data-event-list')).toBe('true');
		expect(screen.queryByTestId('piano-roll-ruler')).toBeNull();
		expect(screen.queryByTestId('piano-roll-lane-C4')).toBeNull();
		const row = screen.getByTestId('piano-roll-cell-a');
		expect(row.className).toContain('w-full');
		expect(screen.getByTestId('piano-roll-cell-b').getAttribute('data-selected')).toBe('true');
		await fireEvent.click(row);
		expect(onEventSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
	});

	it('selects full-width event rows with a marquee when the timeline is disabled', () => {
		const onEventSelectionChange = vi.fn();
		const events = [
			{ id: 'a', note: note('C4'), start: 0, duration: 1 },
			{ id: 'b', note: note('E4'), start: 1, duration: 2 }
		];
		renderRoll({
			notes: octave,
			events,
			showTimeline: false,
			selectable: true,
			allowBoxSelect: true,
			onEventSelectionChange
		});
		const root = screen.getByTestId('piano-roll');
		mockRect(root, { width: 500, height: 200 });
		mockRect(screen.getByTestId('piano-roll-cell-a'), {
			left: 20,
			top: 20,
			width: 400,
			height: 20
		});
		const rows = screen.getByTestId('piano-roll-rows');
		firePointer(rows, 'pointerdown', { clientX: 10, clientY: 10 });
		firePointer(window, 'pointermove', { clientX: 100, clientY: 60 });
		firePointer(window, 'pointerup', { clientX: 100, clientY: 60 });
		expect(onEventSelectionChange).toHaveBeenCalledWith(['a'], undefined);
	});

	it('keeps vertical page scroll on empty lanes, blocks touch on bars and captures the pointer', () => {
		const onEventCreate = vi.fn();
		renderRoll({
			notes: octave,
			events: [{ id: 'e1', note: note('C4'), start: 0, duration: 1 }],
			editable: true,
			duration: 4,
			onEventCreate
		});
		const lane = screen.getByTestId('piano-roll-lane-D4');
		const bar = screen.getByTestId('piano-roll-cell-e1');
		expect(lane.className).toContain('touch-pan-y');
		expect(bar.className).toContain('touch-none');

		const capture = vi.fn();
		(lane as HTMLElement & { setPointerCapture: typeof capture }).setPointerCapture = capture;
		mockRect(lane, { width: 400 });
		firePointer(lane, 'pointerdown', { clientX: 100, clientY: 10 });
		expect(capture).toHaveBeenCalledWith(7);
		firePointer(window, 'pointerup', { clientX: 100, clientY: 10 });
	});
});
