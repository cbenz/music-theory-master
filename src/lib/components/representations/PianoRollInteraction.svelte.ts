import {
	eventsOverlap,
	type PianoRollEvent,
	type PianoRollMode,
	type PianoRollPitchRow,
	type RepresentationNote,
	type TimeScale
} from './piano-layout.ts';
import {
	handleEventKeyboardKey,
	type EventKeyboardLayout,
	type KeyboardEventChange
} from './event-keyboard.ts';
import {
	commitSelectionIntent,
	selectionRectFromPoints,
	selectionRectsIntersect,
	type MarqueeBox,
	type SelectionOptions,
	type SelectionRect
} from './selection.ts';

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

function isMousePointer(pointer: PointerEvent | MouseEvent): boolean {
	return 'pointerType' in pointer && pointer.pointerType === 'mouse';
}

export type PianoRollInteractionLayout = {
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
	createOnPlainClick: boolean;
	selectable: boolean;
	disabled: boolean;
	mode: PianoRollMode;
	defaultNote: RepresentationNote | null;
	explicitDuration: boolean;
	surface: 'timeline' | 'event-list' | 'pitch-picker';
	allowBoxSelect: boolean;
};

export type PianoRollInteractionConfig = {
	getLayout: () => PianoRollInteractionLayout;
	getEvents: () => readonly PianoRollEvent[];
	getNotes: () => readonly RepresentationNote[];
	getSelectedEventIds?: () => readonly string[];
	getSelectedNoteIds?: () => readonly string[];
	getViewport: () => HTMLElement | null;
	getContainer: () => HTMLElement | null;
	getOnEventSelectionChange?: () =>
		((eventIds: readonly string[], options?: SelectionOptions) => void) | undefined;
	getOnSelectionChange?: () =>
		((ids: readonly string[], options?: SelectionOptions) => void) | undefined;
	getOnNoteSelect?: () =>
		((note: RepresentationNote, options?: SelectionOptions) => void) | undefined;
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

type BoxGesture = {
	kind: 'box';
	selectionKind: 'events' | 'notes';
	startX: number;
	startY: number;
	additive: boolean;
	moved: boolean;
	lastX: number;
	lastY: number;
};

type Gesture = DrawGesture | MoveGesture | ResizeGesture | BoxGesture;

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

export class PianoRollInteraction {
	draft = $state<PianoRollEvent | null>(null);
	previewEvent = $state<PianoRollEvent | null>(null);
	focusedEventId = $state<string | null>(null);
	marquee = $state<MarqueeBox | null>(null);

	private gesture: Gesture | null = null;
	private suppressClick = false;
	private suppressClickTimer: ReturnType<typeof setTimeout> | null = null;
	private rafId: number | null = null;
	private autoScrollDirection = 0;

	constructor(private readonly config: PianoRollInteractionConfig) {}

	destroy() {
		this.clearGesture();
		if (this.suppressClickTimer !== null) {
			clearTimeout(this.suppressClickTimer);
			this.suppressClickTimer = null;
		}
	}

	private minimumDuration(layout: PianoRollInteractionLayout): number {
		return layout.snapStep > 0
			? layout.snapStep
			: defaultSnapStep(layout.timeScale, layout.beatsPerBar);
	}

	private rhythmMaxDuration(layout: PianoRollInteractionLayout, start: number): number {
		let max = layout.explicitDuration ? Math.max(0, layout.timelineTotal - start) : Infinity;
		for (const event of this.config.getEvents()) {
			if (event.start <= start && start < event.start + event.duration) return 0;
			if (event.start > start) max = Math.min(max, event.start - start);
		}
		return max;
	}

	private overlapsInRhythm(
		layout: PianoRollInteractionLayout,
		candidate: PianoRollEvent,
		ignoreId?: string
	): boolean {
		if (layout.mode !== 'rhythm') return false;
		const ignored = ignoreId ?? candidate.id;
		return this.config
			.getEvents()
			.some((event) => event.id !== ignored && eventsOverlap(candidate, event));
	}

	private defaultDrawDuration(layout: PianoRollInteractionLayout, start: number): number {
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
		this.marquee = null;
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

	private boxSelectEnabled(layout: PianoRollInteractionLayout): boolean {
		return layout.allowBoxSelect && layout.selectable && !layout.disabled;
	}

	handleLanePointerDown(rowKey: string, pointer: PointerEvent | MouseEvent, lane: HTMLElement) {
		const layout = this.config.getLayout();
		if (layout.disabled) return;
		const modified = pointer.ctrlKey || pointer.metaKey;
		if (
			(layout.createOnPlainClick || modified) &&
			layout.editable &&
			(layout.createOnPlainClick || !this.boxSelectEnabled(layout))
		) {
			this.beginDraw(rowKey, pointer, lane);
			return;
		}
		if (this.boxSelectEnabled(layout)) {
			this.startBoxGesture(pointer, 'events');
			return;
		}
		if (!pointer.shiftKey && !(isMousePointer(pointer) && pointer.button !== 0)) {
			this.clearSelection('events');
		}
		this.beginDraw(rowKey, pointer, lane);
	}

	handleRowsPointerDown(pointer: PointerEvent | MouseEvent) {
		const layout = this.config.getLayout();
		if (layout.disabled) return;
		const modified = pointer.ctrlKey || pointer.metaKey;
		if (
			(layout.createOnPlainClick || modified) &&
			layout.editable &&
			layout.surface === 'timeline'
		) {
			const target = pointer.target instanceof Element ? pointer.target : null;
			const lane = target?.closest<HTMLElement>('[data-piano-roll-lane]') ?? null;
			const rowKey = lane?.dataset.pianoRollLane;
			if (lane && rowKey) {
				this.beginDraw(rowKey, pointer, lane);
				return;
			}
		}
		if (layout.surface === 'timeline') {
			if (this.boxSelectEnabled(layout)) this.startBoxGesture(pointer, 'events');
			else if (!pointer.shiftKey) this.clearSelection('events');
			return;
		}
		const kind = layout.surface === 'event-list' ? 'events' : 'notes';
		if (this.boxSelectEnabled(layout)) this.startBoxGesture(pointer, kind);
		else if (!pointer.shiftKey) this.clearSelection(kind);
	}

	private startBoxGesture(pointer: PointerEvent | MouseEvent, selectionKind: 'events' | 'notes') {
		const layout = this.config.getLayout();
		if (!this.boxSelectEnabled(layout)) return;
		if (isMousePointer(pointer) && pointer.button !== 0) return;
		if (pointer.cancelable) pointer.preventDefault();
		this.clearGesture();
		this.gesture = {
			kind: 'box',
			selectionKind,
			startX: pointer.clientX,
			startY: pointer.clientY,
			additive: pointer.shiftKey,
			moved: false,
			lastX: pointer.clientX,
			lastY: pointer.clientY
		};
		this.attachListeners();
	}

	private updateBoxGesture(pointer: PointerEvent | MouseEvent) {
		const gesture = this.gesture;
		if (!gesture || gesture.kind !== 'box') return;
		const dx = pointer.clientX - gesture.startX;
		const dy = pointer.clientY - gesture.startY;
		if (!gesture.moved && Math.hypot(dx, dy) <= DRAG_THRESHOLD) return;
		gesture.moved = true;
		gesture.lastX = pointer.clientX;
		gesture.lastY = pointer.clientY;
		if (pointer.cancelable) pointer.preventDefault();
		const containerRect = this.config.getContainer()?.getBoundingClientRect();
		if (!containerRect) return;
		const raw = selectionRectFromPoints(
			gesture.startX,
			gesture.startY,
			pointer.clientX,
			pointer.clientY
		);
		this.marquee = {
			left: raw.left - containerRect.left,
			top: raw.top - containerRect.top,
			width: raw.right - raw.left,
			height: raw.bottom - raw.top
		};
	}

	private finishBoxGesture(pointer: PointerEvent | MouseEvent) {
		const gesture = this.gesture;
		if (!gesture || gesture.kind !== 'box') return;
		const moved =
			gesture.moved ||
			Math.hypot(pointer.clientX - gesture.startX, pointer.clientY - gesture.startY) >
				DRAG_THRESHOLD;
		const rect = selectionRectFromPoints(
			gesture.startX,
			gesture.startY,
			pointer.clientX,
			pointer.clientY
		);
		const { selectionKind, additive } = gesture;
		this.clearGesture();
		if (!moved) {
			if (!additive) this.clearSelection(selectionKind);
			return;
		}
		this.suppressClick = true;
		this.scheduleSuppressClickReset();
		this.commitBoxSelection(this.collectBoxSelection(rect, selectionKind), additive, selectionKind);
	}

	private collectBoxSelection(rect: SelectionRect, kind: 'events' | 'notes'): string[] {
		const container = this.config.getContainer();
		if (!container) return [];
		if (kind === 'events') {
			const ids: string[] = [];
			for (const element of container.querySelectorAll<HTMLElement>('[data-event-id]')) {
				const eventId = element.dataset.eventId;
				if (!eventId || eventId === '__draft__') continue;
				if (selectionRectsIntersect(rect, element.getBoundingClientRect())) ids.push(eventId);
			}
			return ids;
		}
		const ids: string[] = [];
		for (const element of container.querySelectorAll<HTMLElement>(
			'button[data-row-id][data-note-id]'
		)) {
			const noteId = element.dataset.noteId;
			if (!noteId) continue;
			if (selectionRectsIntersect(rect, element.getBoundingClientRect())) ids.push(noteId);
		}
		return ids;
	}

	private commitBoxSelection(ids: readonly string[], additive: boolean, kind: 'events' | 'notes') {
		if (kind === 'events') {
			commitSelectionIntent({
				hitIds: ids,
				selectedIds: this.config.getSelectedEventIds?.() ?? [],
				additive,
				onSelectionChange:
					this.config.getOnEventSelectionChange?.() ?? this.config.getOnSelectionChange?.(),
				onSelect: (id, options) => {
					const event = this.config.getEvents().find((candidate) => candidate.id === id);
					if (event) this.config.onEventSelect?.(event, options);
				}
			});
			return;
		}
		commitSelectionIntent({
			hitIds: ids,
			selectedIds: this.config.getSelectedNoteIds?.() ?? [],
			additive,
			onSelectionChange: this.config.getOnSelectionChange?.(),
			onSelect: (id, options) => {
				const note = this.config.getNotes().find((candidate) => candidate.id === id);
				const onNoteSelect = this.config.getOnNoteSelect?.();
				if (note && onNoteSelect) onNoteSelect(note, options);
			}
		});
	}

	private clearSelection(kind: 'events' | 'notes') {
		if (kind === 'events') {
			const bulk = this.config.getOnEventSelectionChange?.();
			if (bulk) {
				bulk([]);
				return;
			}
			this.config.getOnSelectionChange?.()?.([]);
			return;
		}
		this.config.getOnSelectionChange?.()?.([]);
	}

	private keyboardLayout(layout: PianoRollInteractionLayout): EventKeyboardLayout {
		return {
			items: this.config
				.getEvents()
				.filter((event) => event.id !== '__draft__')
				.map((event) => ({
					id: event.id,
					start: event.start,
					duration: event.duration,
					note: event.note,
					readonly: event.readonly === true
				})),
			selectedIds: this.config.getSelectedEventIds?.() ?? [],
			availableNotes: layout.pitchRows
				.map((row) => row.note)
				.filter((note): note is RepresentationNote => note !== null)
				.map((note) => ({ id: note.id, midi: note.midi })),
			snapStep: layout.snapStep,
			timelineTotal: layout.timelineTotal,
			explicitDuration: layout.explicitDuration,
			mode: layout.mode,
			disabled: layout.disabled,
			selectable: layout.selectable,
			editable: layout.editable,
			allowMove: layout.allowMove,
			allowResize: layout.allowResize
		};
	}

	private eventById(id: string): PianoRollEvent | undefined {
		return this.config.getEvents().find((event) => event.id === id);
	}

	handleKeyDown(keyEvent: KeyboardEvent) {
		if (keyEvent.defaultPrevented) return;
		const layout = this.config.getLayout();
		if (layout.disabled) return;
		const intents = handleEventKeyboardKey(keyEvent, {
			layout: this.keyboardLayout(layout),
			focusedId: this.focusedEventId
		});
		if (intents.length === 0) return;

		for (const intent of intents) {
			if (intent.kind === 'focus') {
				this.focusedEventId = intent.id;
				continue;
			}
			if (intent.kind === 'selected') {
				const event = this.eventById(intent.id);
				if (event) this.selectEvent(event, intent.additive);
				continue;
			}
			if (intent.kind === 'selectionChanged') {
				this.applySelectionChanged(intent.ids);
				continue;
			}
			if (intent.kind === 'updated') {
				this.applyKeyboardUpdates(layout, intent.changes);
				continue;
			}
			if (intent.kind === 'deleted') {
				this.deleteSelected(intent.ids);
			}
		}
	}

	private applySelectionChanged(ids: readonly string[]) {
		const bulk = this.config.getOnEventSelectionChange?.();
		if (bulk) {
			bulk(ids);
			return;
		}
		if (ids.length > 1) {
			const events = ids
				.map((id) => this.eventById(id))
				.filter((event): event is PianoRollEvent => event !== undefined);
			events.forEach((event, index) => {
				this.selectEvent(event, index > 0);
			});
			return;
		}
		if (ids.length === 1) {
			const event = this.eventById(ids[0] ?? '');
			if (event) this.selectEvent(event, false);
			return;
		}
		this.clearSelection('events');
	}

	private applyKeyboardUpdates(
		layout: PianoRollInteractionLayout,
		changes: readonly KeyboardEventChange[]
	) {
		const events = this.config.getEvents();
		const notes = this.config.getNotes();
		const candidates: PianoRollEvent[] = [];
		for (const change of changes) {
			const event = events.find((candidate) => candidate.id === change.item.id);
			if (!event) continue;
			const nextNote =
				notes.find((candidate) => candidate.midi === change.next.note.midi) ?? event.note;
			candidates.push({
				...event,
				start: change.next.start,
				duration: change.next.duration,
				note: nextNote
			});
		}
		if (candidates.length === 0) return;
		if (!this.updatesAvoidRhythmOverlap(layout, candidates)) return;
		for (const candidate of candidates) this.config.onEventUpdate?.(candidate);
	}

	private updatesAvoidRhythmOverlap(
		layout: PianoRollInteractionLayout,
		candidates: readonly PianoRollEvent[]
	): boolean {
		if (layout.mode !== 'rhythm') return true;
		const existing = this.config.getEvents();
		const unaffected = existing.filter(
			(event) => !candidates.some((candidate) => candidate.id === event.id)
		);
		for (let index = 0; index < candidates.length; index += 1) {
			const candidate = candidates[index];
			if (!candidate) continue;
			for (const other of unaffected) {
				if (eventsOverlap(candidate, other)) return false;
			}
			for (let next = index + 1; next < candidates.length; next += 1) {
				const other = candidates[next];
				if (other && eventsOverlap(candidate, other)) return false;
			}
		}
		return true;
	}

	beginDraw(rowKey: string, pointer: PointerEvent | MouseEvent, lane: HTMLElement) {
		const layout = this.config.getLayout();
		if (layout.disabled || !layout.editable) return;
		const isModified = 'ctrlKey' in pointer && (pointer.ctrlKey || pointer.metaKey);
		if (!layout.createOnPlainClick && !isModified) return;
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
		if (!gesture || gesture.kind === 'box') return;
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
		if (gesture.kind === 'box') {
			this.updateBoxGesture(event);
			return;
		}
		this.updateGesture(event.clientX, event.clientY);
		this.maybeAutoScroll(event.clientX);
	};

	private finishGesture(commit: boolean) {
		const gesture = this.gesture;
		if (!gesture || gesture.kind === 'box') return;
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
		if (created) {
			this.config.onEventCreate?.(created);
			this.config.onEventSelect?.(created);
		}
		if (updated) this.config.onEventUpdate?.(updated);
	}

	handlePointerUp = (event: PointerEvent | MouseEvent) => {
		if (this.gesture?.kind === 'box') {
			this.finishBoxGesture(event);
			return;
		}
		this.finishGesture(true);
	};

	private selectEvent(event: PianoRollEvent, additive: boolean) {
		const select = this.config.onEventSelect;
		if (!select) return;
		if (additive) select(event, { additive: true });
		else select(event);
	}

	handleEventClick(event: PianoRollEvent, clickEvent: { shiftKey?: boolean } = {}) {
		if (this.suppressClick) {
			this.suppressClick = false;
			return;
		}
		const layout = this.config.getLayout();
		if (layout.disabled || !layout.selectable) return;
		if (clickEvent.shiftKey) this.selectEvent(event, true);
		else this.selectEvent(event, false);
	}

	handleNoteClick(note: RepresentationNote, clickEvent: { shiftKey?: boolean } = {}) {
		if (this.suppressClick) {
			this.suppressClick = false;
			return;
		}
		const layout = this.config.getLayout();
		if (layout.disabled || !layout.selectable) return;
		const onNoteSelect = this.config.getOnNoteSelect?.();
		if (!onNoteSelect) return;
		if (clickEvent.shiftKey) onNoteSelect(note, { additive: true });
		else onNoteSelect(note);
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
