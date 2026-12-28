import {
	eventsOverlap,
	type PianoRollEvent,
	type PianoRollMode,
	type PianoRollPitchRow,
	type RepresentationNote,
	type TimeScale
} from './piano-layout.ts';
import type { SelectionOptions } from './selection.ts';

export type SnapMode = 'nearest' | 'floor' | 'ceil';

export function defaultSnapStep(timeScale: TimeScale, beatsPerBar = 4): number {
	if (timeScale === 'bars') return 0.25 / Math.max(1, beatsPerBar);
	return 0.25;
}

export function snapValue(value: number, step: number, mode: SnapMode = 'nearest'): number {
	if (!(step > 0)) return clean(value);
	let snapped: number;
	if (mode === 'floor') {
		snapped = Math.floor((value + 1e-9) / step) * step;
	} else if (mode === 'ceil') {
		snapped = Math.ceil((value - 1e-9) / step) * step;
	} else {
		snapped = Math.round(value / step) * step;
	}
	return clean(snapped);
}

function clean(value: number): number {
	const cleaned = Number(value.toFixed(10));
	return Object.is(cleaned, -0) ? 0 : cleaned;
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export type PianoRollEditorLayout = {
	pitchRows: readonly PianoRollPitchRow[];
	timelineTotal: number;
	displayTotal: number;
	timeScale: TimeScale;
	beatsPerBar: number;
	snapStep: number;
	defaultDuration: number;
	allowMove: boolean;
	allowResize: boolean;
	editable: boolean;
	selectable: boolean;
	disabled: boolean;
	mode: PianoRollMode;
	defaultNote: RepresentationNote | null;
	explicitDuration: boolean;
};

export type PianoRollEditorConfig = {
	getLayout: () => PianoRollEditorLayout;
	getEvents: () => readonly PianoRollEvent[];
	getSelectedEventIds?: () => readonly string[];
	getViewport: () => HTMLElement | null;
	onEventCreate?: (event: PianoRollEvent) => void;
	onEventUpdate?: (event: PianoRollEvent) => void;
	onEventDelete?: (event: PianoRollEvent) => void;
	onEventSelect?: (event: PianoRollEvent, options?: SelectionOptions) => void;
};

type DrawGesture = {
	kind: 'draw';
	lane: HTMLElement;
	note: RepresentationNote;
	start: number;
	startX: number;
	startY: number;
	moved: boolean;
	lastX: number;
	lastY: number;
};

type MoveGesture = {
	kind: 'move';
	lane: HTMLElement;
	event: PianoRollEvent;
	originalRowIndex: number;
	pointerStartTime: number;
	startX: number;
	startY: number;
	moved: boolean;
	selectedOnPointerDown: boolean;
	lastX: number;
	lastY: number;
	preview: PianoRollEvent | null;
};

type ResizeGesture = {
	kind: 'resize';
	lane: HTMLElement;
	event: PianoRollEvent;
	side: 'left' | 'right';
	startX: number;
	startY: number;
	moved: boolean;
	lastX: number;
	lastY: number;
	preview: PianoRollEvent | null;
};

type Gesture = DrawGesture | MoveGesture | ResizeGesture;

const ROW_HEIGHT = 32;
const DRAG_THRESHOLD = 3;
const EDGE_SCROLL = 32;

let eventCounter = 0;

function createEventId(existing: readonly PianoRollEvent[]): string {
	const ids = new Set(existing.map((event) => event.id));
	let id: string;
	do {
		eventCounter += 1;
		id = `event-${eventCounter}`;
	} while (ids.has(id));
	return id;
}

function sameEvent(left: PianoRollEvent, right: PianoRollEvent): boolean {
	return (
		left.id === right.id &&
		left.start === right.start &&
		left.duration === right.duration &&
		left.note.id === right.note.id &&
		left.note.midi === right.note.midi
	);
}

export class PianoRollEditor {
	draft = $state<PianoRollEvent | null>(null);
	previewEvent = $state<PianoRollEvent | null>(null);

	private gesture: Gesture | null = null;
	private suppressClick = false;
	private suppressClickTimer: ReturnType<typeof setTimeout> | null = null;
	private rafId: number | null = null;
	private autoScrollDirection = 0;

	constructor(private readonly config: PianoRollEditorConfig) {}

	destroy() {
		this.clearGesture();
		if (this.suppressClickTimer !== null) {
			clearTimeout(this.suppressClickTimer);
			this.suppressClickTimer = null;
		}
	}

	private minimumDuration(layout: PianoRollEditorLayout): number {
		return layout.snapStep > 0
			? layout.snapStep
			: defaultSnapStep(layout.timeScale, layout.beatsPerBar);
	}

	private rhythmMaxDuration(layout: PianoRollEditorLayout, start: number): number {
		let max = layout.explicitDuration ? Math.max(0, layout.timelineTotal - start) : Infinity;
		for (const event of this.config.getEvents()) {
			if (event.start <= start && start < event.start + event.duration) return 0;
			if (event.start > start) max = Math.min(max, event.start - start);
		}
		return max;
	}

	private overlapsInRhythm(
		layout: PianoRollEditorLayout,
		candidate: PianoRollEvent,
		ignoreId?: string
	): boolean {
		if (layout.mode !== 'rhythm') return false;
		const ignored = ignoreId ?? candidate.id;
		return this.config
			.getEvents()
			.some((event) => event.id !== ignored && eventsOverlap(candidate, event));
	}

	private defaultDrawDuration(layout: PianoRollEditorLayout, start: number): number {
		const minimum = this.minimumDuration(layout);
		const maxDuration = layout.explicitDuration
			? Math.max(minimum, layout.timelineTotal - start)
			: Infinity;
		let duration = clean(Math.min(maxDuration, Math.max(minimum, layout.defaultDuration)));
		if (layout.mode === 'rhythm') {
			duration = clean(Math.min(duration, this.rhythmMaxDuration(layout, start)));
		}
		return duration;
	}

	private timeAt(clientX: number, lane: HTMLElement): number {
		const rect = lane.getBoundingClientRect();
		const total = this.config.getLayout().displayTotal;
		if (rect.width <= 0) return 0;
		const ratio = (clientX - rect.left) / rect.width;
		return clamp(ratio * total, 0, total);
	}

	private attachListeners() {
		window.addEventListener('pointermove', this.handlePointerMove);
		window.addEventListener('pointerup', this.handlePointerUp);
		window.addEventListener('pointercancel', this.handlePointerCancel);
	}

	private detachListeners() {
		window.removeEventListener('pointermove', this.handlePointerMove);
		window.removeEventListener('pointerup', this.handlePointerUp);
		window.removeEventListener('pointercancel', this.handlePointerCancel);
	}

	private stopAutoScroll() {
		this.autoScrollDirection = 0;
		if (this.rafId !== null) {
			cancelAnimationFrame(this.rafId);
			this.rafId = null;
		}
	}

	private clearGesture() {
		this.detachListeners();
		this.stopAutoScroll();
		this.gesture = null;
		this.draft = null;
		this.previewEvent = null;
	}

	private scheduleSuppressClickReset() {
		if (this.suppressClickTimer !== null) clearTimeout(this.suppressClickTimer);
		this.suppressClickTimer = setTimeout(() => {
			this.suppressClick = false;
			this.suppressClickTimer = null;
		}, 0);
	}

	handlePointerCancel = () => {
		this.clearGesture();
	};

	beginDraw(rowKey: string, pointer: PointerEvent | MouseEvent, lane: HTMLElement) {
		const layout = this.config.getLayout();
		if (layout.disabled || !layout.editable) return;
		const row = layout.pitchRows.find((candidate) => candidate.key === rowKey);
		const note = row?.note ?? layout.defaultNote;
		if (!note) return;

		this.clearGesture();
		const pointerTime = this.timeAt(pointer.clientX, lane);
		const start = clamp(snapValue(pointerTime, layout.snapStep, 'floor'), 0, layout.timelineTotal);
		const duration = this.defaultDrawDuration(layout, start);
		if (!(duration > 0)) return;
		this.draft = {
			id: '__draft__',
			note,
			start,
			duration
		};
		this.gesture = {
			kind: 'draw',
			lane,
			note,
			start,
			startX: pointer.clientX,
			startY: pointer.clientY,
			moved: false,
			lastX: pointer.clientX,
			lastY: pointer.clientY
		};
		this.attachListeners();
	}

	beginMove(
		event: PianoRollEvent,
		rowKey: string,
		pointer: PointerEvent | MouseEvent,
		lane: HTMLElement
	) {
		const layout = this.config.getLayout();
		if (layout.disabled) return;
		if (!layout.editable || !layout.allowMove || event.readonly) return;

		const selectedIds = this.config.getSelectedEventIds?.() ?? [];
		const alreadySelected = selectedIds.includes(event.id);
		const selectedOnPointerDown = layout.selectable && !alreadySelected;
		if (selectedOnPointerDown) {
			this.selectEvent(event, pointer.shiftKey);
		}

		this.clearGesture();
		const rowIndex = layout.pitchRows.findIndex((candidate) => candidate.key === rowKey);
		this.gesture = {
			kind: 'move',
			lane,
			event,
			originalRowIndex: rowIndex,
			pointerStartTime: this.timeAt(pointer.clientX, lane),
			startX: pointer.clientX,
			startY: pointer.clientY,
			moved: false,
			selectedOnPointerDown,
			lastX: pointer.clientX,
			lastY: pointer.clientY,
			preview: null
		};
		this.attachListeners();
	}

	beginResize(
		event: PianoRollEvent,
		side: 'left' | 'right',
		pointer: PointerEvent | MouseEvent,
		lane: HTMLElement
	) {
		const layout = this.config.getLayout();
		if (layout.disabled) return;
		if (!layout.editable || !layout.allowResize || event.readonly) return;

		this.clearGesture();
		this.gesture = {
			kind: 'resize',
			lane,
			event,
			side,
			startX: pointer.clientX,
			startY: pointer.clientY,
			moved: false,
			lastX: pointer.clientX,
			lastY: pointer.clientY,
			preview: null
		};
		this.attachListeners();
	}

	private updateGesture(clientX: number, clientY: number) {
		const gesture = this.gesture;
		if (!gesture) return;
		const layout = this.config.getLayout();

		if (gesture.kind === 'draw') {
			const dx = clientX - gesture.startX;
			const dy = clientY - gesture.startY;
			const moved = gesture.moved || Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD;
			gesture.moved = moved;
			gesture.lastX = clientX;
			gesture.lastY = clientY;
			if (!moved) return;
			if (!layout.allowResize) {
				this.draft = {
					id: '__draft__',
					note: gesture.note,
					start: gesture.start,
					duration: this.defaultDrawDuration(layout, gesture.start)
				};
				return;
			}
			const pointerTime = this.timeAt(clientX, gesture.lane);
			const minimum = this.minimumDuration(layout);
			const end = snapValue(pointerTime, layout.snapStep, 'nearest');
			let duration = Math.max(minimum, end - gesture.start);
			if (layout.explicitDuration) {
				duration = Math.min(duration, Math.max(minimum, layout.timelineTotal - gesture.start));
			}
			if (layout.mode === 'rhythm') {
				duration = Math.min(duration, this.rhythmMaxDuration(layout, gesture.start));
			}
			if (duration > 0) {
				this.draft = {
					id: '__draft__',
					note: gesture.note,
					start: gesture.start,
					duration: clean(duration)
				};
			}
			return;
		}

		const dx = clientX - gesture.startX;
		const dy = clientY - gesture.startY;
		const moved = gesture.moved || Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD;
		if (!moved) return;
		gesture.moved = true;
		gesture.lastX = clientX;
		gesture.lastY = clientY;

		if (gesture.kind === 'move') {
			const pointerTime = this.timeAt(clientX, gesture.lane);
			const delta = pointerTime - gesture.pointerStartTime;
			let nextStart = snapValue(gesture.event.start + delta, layout.snapStep, 'nearest');
			nextStart = Math.max(0, nextStart);
			if (layout.explicitDuration) {
				nextStart = Math.min(nextStart, Math.max(0, layout.timelineTotal - gesture.event.duration));
			}

			let nextNote = gesture.event.note;
			const canPitch = layout.mode !== 'rhythm' && layout.pitchRows.length > 1;
			if (canPitch) {
				const rowDelta = Math.round(dy / ROW_HEIGHT);
				const targetIndex = clamp(
					gesture.originalRowIndex + rowDelta,
					0,
					layout.pitchRows.length - 1
				);
				nextNote = layout.pitchRows[targetIndex]?.note ?? gesture.event.note;
			}

			const preview = { ...gesture.event, start: clean(nextStart), note: nextNote };
			const unchanged = sameEvent(preview, gesture.event);
			if (!unchanged && this.overlapsInRhythm(layout, preview, gesture.event.id)) return;
			gesture.preview = unchanged ? null : preview;
			this.previewEvent = gesture.preview;
			return;
		}

		// Resize gesture.
		const pointerTime = this.timeAt(clientX, gesture.lane);
		const minimum = this.minimumDuration(layout);
		const eventEnd = gesture.event.start + gesture.event.duration;
		let preview: PianoRollEvent;
		if (gesture.side === 'right') {
			let nextEnd = snapValue(pointerTime, layout.snapStep, 'nearest');
			if (layout.explicitDuration) nextEnd = Math.min(nextEnd, layout.timelineTotal);
			const duration = clean(Math.max(minimum, nextEnd - gesture.event.start));
			preview = { ...gesture.event, duration };
		} else {
			let nextStart = snapValue(pointerTime, layout.snapStep, 'nearest');
			nextStart = Math.max(0, Math.min(nextStart, eventEnd - minimum));
			const duration = clean(eventEnd - nextStart);
			preview = { ...gesture.event, start: clean(nextStart), duration };
		}
		const unchanged = sameEvent(preview, gesture.event);
		if (!unchanged && this.overlapsInRhythm(layout, preview, gesture.event.id)) return;
		gesture.preview = unchanged ? null : preview;
		this.previewEvent = gesture.preview;
	}

	private maybeAutoScroll(clientX: number) {
		const gesture = this.gesture;
		if (!gesture) return;
		const viewport = this.config.getViewport();
		if (!viewport || viewport.clientWidth <= 0 || viewport.scrollWidth <= viewport.clientWidth) {
			this.stopAutoScroll();
			return;
		}
		const rect = viewport.getBoundingClientRect();
		const maxScroll = viewport.scrollWidth - viewport.clientWidth;
		const nearLeft = clientX < rect.left + EDGE_SCROLL && viewport.scrollLeft > 0;
		const nearRight = clientX > rect.right - EDGE_SCROLL && viewport.scrollLeft < maxScroll;
		if (!nearLeft && !nearRight) {
			this.stopAutoScroll();
			return;
		}
		this.autoScrollDirection = nearLeft ? -1 : 1;
		if (this.rafId !== null || typeof requestAnimationFrame !== 'function') return;
		const tick = () => {
			this.rafId = null;
			const active = this.gesture;
			if (!active) return;
			const currentViewport = this.config.getViewport();
			if (!currentViewport) return;
			const max = currentViewport.scrollWidth - currentViewport.clientWidth;
			if (max <= 0) {
				this.autoScrollDirection = 0;
				return;
			}
			const currentRect = currentViewport.getBoundingClientRect();
			const distance =
				this.autoScrollDirection < 0
					? active.lastX - currentRect.left
					: currentRect.right - active.lastX;
			const speed = Math.max(2, Math.min(18, 18 - Math.max(0, distance)));
			const before = currentViewport.scrollLeft;
			const next = Math.max(0, Math.min(max, before + this.autoScrollDirection * speed));
			if (next !== before) {
				currentViewport.scrollLeft = next;
				this.updateGesture(active.lastX, active.lastY);
			}
			const stillNear =
				this.autoScrollDirection < 0
					? active.lastX < currentRect.left + EDGE_SCROLL && currentViewport.scrollLeft > 0
					: active.lastX > currentRect.right - EDGE_SCROLL && currentViewport.scrollLeft < max;
			if (stillNear) {
				this.rafId = requestAnimationFrame(tick);
			} else {
				this.autoScrollDirection = 0;
			}
		};
		this.rafId = requestAnimationFrame(tick);
	}

	handlePointerMove = (event: PointerEvent | MouseEvent) => {
		const gesture = this.gesture;
		if (!gesture) return;
		gesture.lastX = event.clientX;
		gesture.lastY = event.clientY;
		this.updateGesture(event.clientX, event.clientY);
		this.maybeAutoScroll(event.clientX);
	};

	private finishGesture(commit: boolean) {
		const gesture = this.gesture;
		if (!gesture) return;
		const layout = this.config.getLayout();
		let created: PianoRollEvent | null = null;
		let updated: PianoRollEvent | null = null;
		let selectedOnPointerDown = false;

		if (gesture.kind === 'draw') {
			if (commit) {
				const duration =
					layout.allowResize && gesture.moved && this.draft
						? this.draft.duration
						: this.defaultDrawDuration(layout, gesture.start);
				if (duration > 0) {
					created = {
						id: createEventId(this.config.getEvents()),
						note: gesture.note,
						start: gesture.start,
						duration: clean(duration)
					};
				}
			}
		} else if (gesture.kind === 'move') {
			selectedOnPointerDown = gesture.selectedOnPointerDown;
			if (!selectedOnPointerDown && gesture.moved) {
				selectedOnPointerDown = true;
			}
			if (commit && gesture.preview && !sameEvent(gesture.preview, gesture.event)) {
				updated = gesture.preview;
			}
		} else if (commit && gesture.preview && !sameEvent(gesture.preview, gesture.event)) {
			updated = gesture.preview;
		}

		this.clearGesture();
		if (selectedOnPointerDown) {
			this.suppressClick = true;
			this.scheduleSuppressClickReset();
		}
		if (created) this.config.onEventCreate?.(created);
		if (updated) this.config.onEventUpdate?.(updated);
	}

	handlePointerUp = () => {
		this.finishGesture(true);
	};

	private selectEvent(event: PianoRollEvent, additive: boolean) {
		const select = this.config.onEventSelect;
		if (!select) return;
		if (additive) select(event, { additive: true });
		else select(event);
	}

	handleEventClick(event: PianoRollEvent, options?: SelectionOptions) {
		if (this.suppressClick) {
			this.suppressClick = false;
			return;
		}
		const layout = this.config.getLayout();
		if (layout.disabled || !layout.selectable) return;
		if (options?.additive) this.config.onEventSelect?.(event, options);
		else this.config.onEventSelect?.(event);
	}

	handleEventKeyDown(event: PianoRollEvent, keyEvent: KeyboardEvent) {
		const layout = this.config.getLayout();
		if (layout.disabled) return;

		if (keyEvent.key === 'Enter' || keyEvent.key === ' ') {
			if (layout.selectable && this.config.onEventSelect) {
				keyEvent.preventDefault();
				this.selectEvent(event, keyEvent.shiftKey);
				this.suppressClick = true;
				this.scheduleSuppressClickReset();
			}
			return;
		}

		if (!layout.editable || event.readonly) return;
		const step = this.minimumDuration(layout);

		if (keyEvent.key === 'Delete' || keyEvent.key === 'Backspace') {
			keyEvent.preventDefault();
			const selected = this.config.getSelectedEventIds?.() ?? [];
			if (selected.includes(event.id)) {
				this.deleteSelected(selected);
			} else {
				this.config.onEventDelete?.(event);
			}
			return;
		}

		if (keyEvent.key === 'ArrowLeft' || keyEvent.key === 'ArrowRight') {
			const direction = keyEvent.key === 'ArrowRight' ? 1 : -1;
			if (keyEvent.shiftKey) {
				if (!layout.allowResize) return;
				const minimum = this.minimumDuration(layout);
				const duration = clean(Math.max(minimum, event.duration + direction * step));
				if (duration === event.duration) return;
				const candidate = { ...event, duration };
				if (this.overlapsInRhythm(layout, candidate, event.id)) return;
				keyEvent.preventDefault();
				this.config.onEventUpdate?.(candidate);
				return;
			}
			if (!layout.allowMove) return;
			let start = clean(Math.max(0, event.start + direction * step));
			if (layout.explicitDuration) {
				start = Math.min(start, Math.max(0, layout.timelineTotal - event.duration));
			}
			if (start === event.start) return;
			const candidate = { ...event, start };
			if (this.overlapsInRhythm(layout, candidate, event.id)) return;
			keyEvent.preventDefault();
			this.config.onEventUpdate?.(candidate);
			return;
		}

		if (keyEvent.key === 'ArrowUp' || keyEvent.key === 'ArrowDown') {
			if (!layout.allowMove || layout.mode === 'rhythm') return;
			const rows = layout.pitchRows.filter(
				(row): row is { key: string; note: RepresentationNote } => row.note !== null
			);
			const index = rows.findIndex(
				(row) => row.note.id === event.note.id || row.note.midi === event.note.midi
			);
			if (index === -1) return;
			const target = keyEvent.key === 'ArrowUp' ? rows[index - 1] : rows[index + 1];
			if (!target) return;
			keyEvent.preventDefault();
			this.config.onEventUpdate?.({ ...event, note: target.note });
		}
	}

	deleteSelected(selectedEventIds: readonly string[]) {
		const layout = this.config.getLayout();
		if (layout.disabled || !layout.editable) return;
		const targets = this.config
			.getEvents()
			.filter((event) => !event.readonly && selectedEventIds.includes(event.id));
		for (const target of targets) {
			this.config.onEventDelete?.(target);
		}
	}
}
