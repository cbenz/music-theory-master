<script lang="ts">
	import { Play, Square, Trash2 } from '@lucide/svelte';
	import { onDestroy } from 'svelte';
	import NoteName from '#lib/components/NoteName.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { formatNoteName, spelledNoteFromId, type NoteNaming } from '#lib/domain/index.ts';
	import { pointerCursorClass } from '#lib/representation/pointer-cursor.ts';
	import { handleEventKeyboardKey, type EventKeyboardLayout } from './event-keyboard.ts';
	import type {
		PianoRollEvent,
		PianoRollMode,
		RepresentationNote,
		TimeScale
	} from './piano-layout.ts';
	import {
		buildPianoRollPitchRows,
		findOverlappingEventIds,
		isAccidentalRepresentationNote
	} from './piano-layout.ts';
	import SelectionMarquee from './SelectionMarquee.svelte';
	import {
		commitSelectionIntent,
		selectionRectFromPoints,
		selectionRectsIntersect,
		type MarqueeBox,
		type SelectionOptions,
		type SelectionRect
	} from './selection.ts';
	import TimelineRuler from './TimelineRuler.svelte';
	import { m } from '#lib/paraglide/messages.js';

	let {
		notes,
		events = undefined,
		feedbackEvents = [],
		incorrectEventIds = [],
		showTimeline = true,
		selectedEventIds = [],
		highlightedEventIds = [],
		mode = 'pitched',
		displayedNoteIds = undefined,
		timelineTotal = 1,
		contentTotal = undefined,
		selectedIds = [],
		highlightedIds = [],
		disabled = false,
		selectable = true,
		editable = false,
		createOnPlainClick = false,
		playbackEventIds = [],
		playheadTime = null,
		showPlayButton = false,
		playbackPlaying = false,
		allowResize = true,
		allowMove = true,
		allowBoxSelect = false,
		snapStep = 0,
		showNoteNames = false,
		noteNaming = 'letters',
		timeScale = 'beats',
		beatsPerBar = 4,
		rulerSubdivisions = 2,
		pixelsPerUnit = 128,
		testIdPrefix = 'piano-roll-cell',
		containerTestId = 'piano-roll',
		showDeleteButton = false,
		viewportElement = $bindable(null),
		rowsElement = $bindable(null),
		onLanePointerDown,
		onEventPointerDown,
		onEventClick,
		onResizePointerDown,
		onDeleteSelected,
		onTogglePlayback,
		onFeedbackEventClick,
		onPitchRowClick,
		onEventSelectionChange,
		onEventUpdate,
		onEventDelete,
		onEventFocus,
		onNoteSelect,
		onSelectionChange,
		class: className = ''
	}: {
		notes: readonly RepresentationNote[];
		/** Pitch-by-time events. When provided, renders the timeline or no-timeline event list; otherwise the no-timeline pitch picker. */
		events?: readonly PianoRollEvent[];
		/** Read-only feedback events drawn over the timeline; interactive when `onFeedbackEventClick` is set. */
		feedbackEvents?: readonly PianoRollEvent[];
		/** Answer events to mark as incorrect. */
		incorrectEventIds?: readonly string[];
		/** Show the time ruler and time-positioned events; when false, events render as full-width rows. */
		showTimeline?: boolean;
		selectedEventIds?: readonly string[];
		highlightedEventIds?: readonly string[];
		mode?: PianoRollMode;
		/** Pitch rows to display. Events on hidden rows stay in `events` but are not rendered. */
		displayedNoteIds?: readonly string[];
		/** Displayed timeline length, in the active `timeScale` unit. */
		timelineTotal?: number;
		/** Scrollable timeline length including events beyond `timelineTotal`. */
		contentTotal?: number;
		/** No-timeline pitch-picker selection only. */
		selectedIds?: readonly string[];
		/** No-timeline pitch-picker highlight only. */
		highlightedIds?: readonly string[];
		disabled?: boolean;
		selectable?: boolean;
		editable?: boolean;
		/** Create an event on a plain click or drag in the background instead of requiring Ctrl/Cmd. */
		createOnPlainClick?: boolean;
		/** Note event ids currently sounding during answer playback. */
		playbackEventIds?: readonly string[];
		/** Playhead position in the active time unit, or null when stopped. */
		playheadTime?: number | null;
		showPlayButton?: boolean;
		playbackPlaying?: boolean;
		allowResize?: boolean;
		allowMove?: boolean;
		/** Allow selecting multiple items by dragging a rectangle over the background. */
		allowBoxSelect?: boolean;
		/** Snap step for the shared Note events keyboard contract. */
		snapStep?: number;
		showNoteNames?: boolean;
		noteNaming?: NoteNaming;
		timeScale?: TimeScale;
		beatsPerBar?: number;
		/** Subdivisions drawn inside each ruler unit; 1 shows only main ticks. */
		rulerSubdivisions?: number;
		/** Horizontal pixels occupied by one time unit. */
		pixelsPerUnit?: number;
		testIdPrefix?: string;
		containerTestId?: string;
		showDeleteButton?: boolean;
		viewportElement?: HTMLElement | null;
		rowsElement?: HTMLElement | null;
		onLanePointerDown?: (rowKey: string, pointer: PointerEvent, lane: HTMLElement) => void;
		onEventPointerDown?: (
			event: PianoRollEvent,
			pointer: PointerEvent,
			rowKey: string,
			lane: HTMLElement
		) => void;
		onEventClick?: (event: PianoRollEvent, options?: SelectionOptions) => void;
		onResizePointerDown?: (
			event: PianoRollEvent,
			side: 'left' | 'right',
			pointer: PointerEvent,
			lane: HTMLElement
		) => void;
		onDeleteSelected?: () => void;
		onTogglePlayback?: () => void;
		onFeedbackEventClick?: (event: PianoRollEvent) => void;
		onPitchRowClick?: (note: RepresentationNote) => void;
		onEventSelectionChange?: (eventIds: readonly string[], options?: SelectionOptions) => void;
		onEventUpdate?: (event: PianoRollEvent) => void;
		onEventDelete?: (event: PianoRollEvent) => void;
		onEventFocus?: (event: PianoRollEvent) => void;
		onNoteSelect?: (note: RepresentationNote, options?: SelectionOptions) => void;
		onSelectionChange?: (ids: readonly string[], options?: SelectionOptions) => void;
		class?: string;
	} = $props();

	let containerElement = $state<HTMLElement | null>(null);

	const hasEvents = $derived(events !== undefined);
	const isTimeline = $derived(hasEvents && showTimeline);
	const isEventList = $derived(hasEvents && !showTimeline);
	const isRhythm = $derived(isTimeline && mode === 'rhythm');
	const pitchRows = $derived(
		buildPianoRollPitchRows(notes, {
			displayedNoteIds,
			mode,
			timeline: isTimeline
		})
	);
	const displayedNotes = $derived(
		pitchRows.map((row) => row.note).filter((note): note is RepresentationNote => note !== null)
	);
	const renderedEvents = $derived(events ?? []);
	const overlappingEventIds = $derived(
		isRhythm ? findOverlappingEventIds(renderedEvents) : new Set<string>()
	);
	const eventTimelineExtent = $derived(
		Math.max(
			0,
			...renderedEvents.map((event) => event.start + event.duration),
			...feedbackEvents.map((event) => event.start + event.duration)
		)
	);
	const safeTimelineTotal = $derived(timelineTotal > 0 ? timelineTotal : 1);
	const contentTimelineTotal = $derived(
		Math.max(safeTimelineTotal, contentTotal ?? eventTimelineExtent, 1)
	);
	const timelineWidth = $derived(Math.max(0, contentTimelineTotal * pixelsPerUnit));
	const selectedEventIdSet = $derived(new Set(selectedEventIds));
	const playbackEventIdSet = $derived(new Set(playbackEventIds));
	const incorrectEventIdSet = $derived(new Set(incorrectEventIds));
	const highlightedEventIdSet = $derived(new Set(highlightedEventIds));
	const selectedIdSet = $derived(new Set(selectedIds));
	const selectedMidiSet = $derived(
		new Set(
			selectedIds
				.map((id) => spelledNoteFromId(id)?.midi)
				.filter((midi): midi is number => midi !== undefined)
		)
	);
	const highlightedIdSet = $derived(new Set(highlightedIds));
	const highlightedMidiSet = $derived(
		new Set(
			highlightedIds
				.map((id) => spelledNoteFromId(id)?.midi)
				.filter((midi): midi is number => midi !== undefined)
		)
	);
	const canSelectEvent = $derived(selectable && !disabled && onEventClick !== undefined);
	const canSelectNote = $derived(selectable && !disabled && onNoteSelect !== undefined);
	const canBoxSelect = $derived(allowBoxSelect && selectable && !disabled);

	type BoxGesture = {
		startX: number;
		startY: number;
		kind: 'events' | 'notes';
		additive: boolean;
		moved: boolean;
		lastX: number;
		lastY: number;
	};

	let marquee = $state<MarqueeBox | null>(null);
	let boxGesture: BoxGesture | null = null;
	let suppressBoxClick = false;
	let suppressBoxClickTimer: ReturnType<typeof setTimeout> | null = null;
	let focusedEventId = $state<string | null>(null);

	function clearSuppressBoxClick() {
		suppressBoxClick = false;
		if (suppressBoxClickTimer !== null) {
			clearTimeout(suppressBoxClickTimer);
			suppressBoxClickTimer = null;
		}
	}

	function scheduleSuppressBoxClickReset() {
		clearSuppressBoxClick();
		suppressBoxClick = true;
		suppressBoxClickTimer = setTimeout(() => {
			suppressBoxClick = false;
			suppressBoxClickTimer = null;
		}, 0);
	}

	function eventsForRow(row: { key: string; note: RepresentationNote | null }) {
		if (!row.note) return renderedEvents;
		const { note } = row;
		return renderedEvents.filter(
			(event) => event.note.id === note.id || event.note.midi === note.midi
		);
	}

	function feedbackForRow(row: { key: string; note: RepresentationNote | null }) {
		if (!row.note) return feedbackEvents;
		const { note } = row;
		return feedbackEvents.filter(
			(event) => event.note.id === note.id || event.note.midi === note.midi
		);
	}

	function isEventSelected(event: PianoRollEvent): boolean {
		return selectedEventIdSet.has(event.id);
	}

	function isEventHighlighted(event: PianoRollEvent): boolean {
		return highlightedEventIdSet.has(event.id);
	}

	function isEventPlaying(event: PianoRollEvent): boolean {
		return playbackEventIdSet.has(event.id);
	}

	function isEventIncorrect(event: PianoRollEvent): boolean {
		return incorrectEventIdSet.has(event.id);
	}

	function isEventOverlapping(event: PianoRollEvent): boolean {
		return overlappingEventIds.has(event.id);
	}

	function isSelected(note: RepresentationNote): boolean {
		return selectedIdSet.has(note.id) || selectedMidiSet.has(note.midi);
	}

	function isHighlighted(note: RepresentationNote): boolean {
		return highlightedIdSet.has(note.id) || highlightedMidiSet.has(note.midi);
	}

	function canResizeEvent(event: PianoRollEvent): boolean {
		return editable && allowResize && !disabled && !event.readonly;
	}

	function updateMarquee(clientX: number, clientY: number) {
		const gesture = boxGesture;
		const containerRect = containerElement?.getBoundingClientRect();
		if (!gesture || !containerRect) return;
		const raw = selectionRectFromPoints(gesture.startX, gesture.startY, clientX, clientY);
		marquee = {
			left: raw.left - containerRect.left,
			top: raw.top - containerRect.top,
			width: raw.right - raw.left,
			height: raw.bottom - raw.top
		};
	}

	function handleBoxPointerMove(event: PointerEvent) {
		const gesture = boxGesture;
		if (!gesture) return;
		const dx = event.clientX - gesture.startX;
		const dy = event.clientY - gesture.startY;
		if (!gesture.moved && Math.hypot(dx, dy) <= 3) return;
		gesture.moved = true;
		gesture.lastX = event.clientX;
		gesture.lastY = event.clientY;
		event.preventDefault();
		updateMarquee(event.clientX, event.clientY);
	}

	function collectBoxSelection(rect: SelectionRect, kind: 'events' | 'notes'): string[] {
		if (!containerElement) return [];
		if (kind === 'events') {
			const ids: string[] = [];
			for (const element of containerElement.querySelectorAll<HTMLElement>('[data-event-id]')) {
				const eventId = element.dataset.eventId;
				if (!eventId || eventId === '__draft__') continue;
				if (selectionRectsIntersect(rect, element.getBoundingClientRect())) ids.push(eventId);
			}
			return ids;
		}
		const ids: string[] = [];
		for (const element of containerElement.querySelectorAll<HTMLElement>(
			'button[data-row-id][data-note-id]'
		)) {
			const noteId = element.dataset.noteId;
			if (!noteId) continue;
			if (selectionRectsIntersect(rect, element.getBoundingClientRect())) ids.push(noteId);
		}
		return ids;
	}

	function commitBoxSelection(ids: readonly string[], additive: boolean, kind: 'events' | 'notes') {
		if (kind === 'events') {
			commitSelectionIntent({
				hitIds: ids,
				selectedIds: selectedEventIds,
				additive,
				onSelectionChange: onEventSelectionChange ?? onSelectionChange,
				onSelect: (id, options) => {
					const event = renderedEvents.find((candidate) => candidate.id === id);
					if (event) onEventClick?.(event, options);
				}
			});
			return;
		}
		commitSelectionIntent({
			hitIds: ids,
			selectedIds,
			additive,
			onSelectionChange,
			onSelect: (id, options) => {
				const note = notes.find((candidate) => candidate.id === id);
				if (note) onNoteSelect?.(note, options);
			}
		});
	}

	function clearSelection(kind: 'events' | 'notes') {
		if (kind === 'events') {
			if (onEventSelectionChange) {
				onEventSelectionChange([]);
				return;
			}
			onSelectionChange?.([]);
			return;
		}
		onSelectionChange?.([]);
	}

	function cleanupBoxGesture() {
		window.removeEventListener('pointermove', handleBoxPointerMove);
		window.removeEventListener('pointerup', handleBoxPointerUp);
		window.removeEventListener('pointercancel', handleBoxPointerCancel);
		boxGesture = null;
		marquee = null;
	}

	function startBoxGesture(event: PointerEvent, kind: 'events' | 'notes') {
		if (!canBoxSelect) return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		if (event.cancelable) event.preventDefault();
		cleanupBoxGesture();
		boxGesture = {
			startX: event.clientX,
			startY: event.clientY,
			kind,
			additive: event.shiftKey,
			moved: false,
			lastX: event.clientX,
			lastY: event.clientY
		};
		window.addEventListener('pointermove', handleBoxPointerMove);
		window.addEventListener('pointerup', handleBoxPointerUp);
		window.addEventListener('pointercancel', handleBoxPointerCancel);
	}

	function handleBoxPointerUp(event: PointerEvent) {
		const gesture = boxGesture;
		if (!gesture) return;
		const moved =
			gesture.moved ||
			Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) > 3;
		const rect = selectionRectFromPoints(
			gesture.startX,
			gesture.startY,
			event.clientX,
			event.clientY
		);
		const kind = gesture.kind;
		const additive = gesture.additive;
		cleanupBoxGesture();
		if (!moved) {
			if (!additive) clearSelection(kind);
			return;
		}
		scheduleSuppressBoxClickReset();
		commitBoxSelection(collectBoxSelection(rect, kind), additive, kind);
	}

	function handleBoxPointerCancel() {
		cleanupBoxGesture();
	}

	function focusContainer() {
		containerElement?.focus({ preventScroll: true });
	}

	function handleFocusIn(event: FocusEvent) {
		const target = event.target as Element | null;
		if (!target || target === containerElement) return;
		if (target.closest('[data-event-id], [data-row-id][data-note-id]')) {
			focusContainer();
		}
	}

	function handleRowsPointerDown(event: PointerEvent) {
		const target = event.target as Element | null;
		if (target?.closest('button, [data-event-id], [data-note-id]')) return;
		focusContainer();
		const modified = event.ctrlKey || event.metaKey;
		if ((createOnPlainClick || modified) && editable && isTimeline) {
			const eventTarget = event.target;
			const lane =
				eventTarget instanceof Element
					? eventTarget.closest<HTMLElement>('[data-piano-roll-lane]')
					: null;
			const rowKey = lane?.dataset.pianoRollLane;
			if (lane && rowKey) {
				onLanePointerDown?.(rowKey, event, lane);
				return;
			}
		}
		if (isTimeline) {
			if (canBoxSelect) startBoxGesture(event, 'events');
			else if (!event.shiftKey) clearSelection('events');
			return;
		}
		const kind = isEventList ? 'events' : 'notes';
		if (canBoxSelect) startBoxGesture(event, kind);
		else if (!event.shiftKey) clearSelection(kind);
	}

	function keyboardLayout(): EventKeyboardLayout {
		return {
			items: renderedEvents
				.filter((event) => event.id !== '__draft__')
				.map((event) => ({
					id: event.id,
					start: event.start,
					duration: event.duration,
					note: event.note,
					readonly: event.readonly === true
				})),
			selectedIds: selectedEventIds,
			availableNotes: displayedNotes.map((note) => ({ id: note.id, midi: note.midi })),
			snapStep,
			timelineTotal: safeTimelineTotal,
			explicitDuration: contentTotal !== undefined,
			mode,
			disabled,
			selectable,
			editable,
			allowMove,
			allowResize
		};
	}

	function eventFromKeyboardItem(id: string): PianoRollEvent | undefined {
		return renderedEvents.find((event) => event.id === id);
	}

	function handleKeyboardKeyDown(keyEvent: KeyboardEvent) {
		if (keyEvent.defaultPrevented) return;
		if (disabled) return;
		const layout = keyboardLayout();
		const intents = handleEventKeyboardKey(keyEvent, {
			layout,
			focusedId: focusedEventId
		});
		if (intents.length === 0) return;

		for (const intent of intents) {
			if (intent.kind === 'focus') {
				focusedEventId = intent.id;
				const event = eventFromKeyboardItem(intent.id);
				if (event) onEventFocus?.(event);
				continue;
			}
			if (intent.kind === 'selected') {
				const event = eventFromKeyboardItem(intent.id);
				if (!event) continue;
				if (intent.additive) onEventClick?.(event, { additive: true });
				else onEventClick?.(event);
				continue;
			}
			if (intent.kind === 'selectionChanged') {
				if (onEventSelectionChange) {
					onEventSelectionChange(intent.ids);
				} else if (intent.ids.length > 1) {
					const events = intent.ids
						.map((id) => eventFromKeyboardItem(id))
						.filter((event): event is PianoRollEvent => event !== undefined);
					events.forEach((event, index) => {
						if (index === 0) onEventClick?.(event);
						else onEventClick?.(event, { additive: true });
					});
				} else if (intent.ids.length === 1) {
					const event = eventFromKeyboardItem(intent.ids[0] ?? '');
					if (event) onEventClick?.(event);
				} else {
					clearSelection('events');
				}
				continue;
			}
			if (intent.kind === 'updated') {
				for (const change of intent.changes) {
					const event = eventFromKeyboardItem(change.item.id);
					if (!event) continue;
					const nextNote =
						notes.find((candidate) => candidate.midi === change.next.note.midi) ?? event.note;
					onEventUpdate?.({
						...event,
						start: change.next.start,
						duration: change.next.duration,
						note: nextNote
					});
				}
				continue;
			}
			if (intent.kind === 'deleted') {
				for (const id of intent.ids) {
					const event = eventFromKeyboardItem(id);
					if (event) onEventDelete?.(event);
				}
			}
		}
	}

	onDestroy(() => {
		cleanupBoxGesture();
		clearSuppressBoxClick();
	});

	function laneFor(target: EventTarget | null): HTMLElement | null {
		const element = target as Element | null;
		return (element?.closest('[data-piano-roll-lane]') as HTMLElement | null) ?? null;
	}

	type PointerCaptureTarget = EventTarget & {
		setPointerCapture(pointerId: number): void;
	};

	function hasPointerCapture(target: EventTarget): target is PointerCaptureTarget {
		const candidate = target as Partial<PointerCaptureTarget>;
		return typeof candidate.setPointerCapture === 'function';
	}

	function capturePointer(event: PointerEvent) {
		const target = event.currentTarget;
		const pointerId = event.pointerId;
		if (target && typeof pointerId === 'number' && hasPointerCapture(target)) {
			try {
				target.setPointerCapture(pointerId);
			} catch {
				// Pointer capture is best-effort in browsers and absent in jsdom.
			}
		}
	}

	function handleLanePointerDown(rowKey: string, event: PointerEvent) {
		if (disabled) return;
		event.stopPropagation();
		focusContainer();
		const modified = event.ctrlKey || event.metaKey;
		if ((createOnPlainClick || modified) && editable && (createOnPlainClick || !canBoxSelect)) {
			const lane = laneFor(event.currentTarget);
			if (!lane) return;
			capturePointer(event);
			onLanePointerDown?.(rowKey, event, lane);
			return;
		}
		if (canBoxSelect) {
			startBoxGesture(event, 'events');
			return;
		}
		const lane = laneFor(event.currentTarget);
		if (!lane) return;
		if (!event.shiftKey && !(event.pointerType === 'mouse' && event.button !== 0)) {
			clearSelection('events');
		}
		capturePointer(event);
		onLanePointerDown?.(rowKey, event, lane);
	}

	function handleEventPointerDown(event: PianoRollEvent, rowKey: string, pointer: PointerEvent) {
		pointer.stopPropagation();
		if (disabled) return;
		const lane = laneFor(pointer.currentTarget);
		if (!lane) return;
		capturePointer(pointer);
		onEventPointerDown?.(event, pointer, rowKey, lane);
	}

	function handleResizePointerDown(
		event: PianoRollEvent,
		side: 'left' | 'right',
		pointer: PointerEvent
	) {
		pointer.stopPropagation();
		if (disabled) return;
		const lane = laneFor(pointer.currentTarget);
		if (!lane) return;
		capturePointer(pointer);
		onResizePointerDown?.(event, side, pointer, lane);
	}

	function handleEventClick(event: PianoRollEvent, clickEvent: MouseEvent) {
		if (suppressBoxClick) {
			suppressBoxClick = false;
			return;
		}
		if (!canSelectEvent) return;
		if (clickEvent.shiftKey) onEventClick?.(event, { additive: true });
		else onEventClick?.(event);
	}

	function selectNote(note: RepresentationNote, clickEvent: MouseEvent) {
		if (suppressBoxClick) {
			suppressBoxClick = false;
			return;
		}
		if (!canSelectNote) return;
		if (clickEvent.shiftKey) onNoteSelect?.(note, { additive: true });
		else onNoteSelect?.(note);
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	class={[
		'relative flex flex-col gap-1 rounded-lg border bg-card p-3',
		'select-none',
		disabled ? 'opacity-60' : '',
		className
	]}
	data-testid={containerTestId}
	data-mode={mode}
	data-duration={safeTimelineTotal}
	data-selectable={selectable ? 'true' : 'false'}
	data-editable={editable ? 'true' : 'false'}
	data-create-on-plain-click={createOnPlainClick ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
	data-timeline={isTimeline ? 'true' : 'false'}
	data-event-list={isEventList ? 'true' : 'false'}
	aria-disabled={disabled ? 'true' : undefined}
	role="group"
	tabindex={isTimeline || isEventList ? 0 : undefined}
	onkeydown={handleKeyboardKeyDown}
	onfocusin={handleFocusIn}
	bind:this={containerElement}
>
	{#if isTimeline}
		{#if (editable && !disabled) || showPlayButton}
			<div
				class="flex h-10 shrink-0 justify-start gap-1 sm:h-9"
				data-testid={`${containerTestId}-toolbar`}
			>
				{#if showPlayButton}
					<Button
						variant="outline"
						size="icon"
						class="h-10 w-10 sm:h-9 sm:w-9"
						aria-label={playbackPlaying ? m.piano_roll_stop_playback() : m.piano_roll_play_answer()}
						title={playbackPlaying ? m.piano_roll_stop_playback() : m.piano_roll_play_answer()}
						aria-pressed={playbackPlaying}
						onclick={() => onTogglePlayback?.()}
						data-testid={`${containerTestId}-play`}
					>
						{#if playbackPlaying}
							<Square class="h-4 w-4" aria-hidden="true" />
						{:else}
							<Play class="h-4 w-4" aria-hidden="true" />
						{/if}
					</Button>
				{/if}
				{#if showDeleteButton && editable && !disabled}
					<Button
						variant="outline"
						size="icon"
						class="h-10 w-10 sm:h-9 sm:w-9"
						aria-label={m.piano_roll_delete_selected()}
						title={m.piano_roll_delete_selected()}
						data-testid={`${containerTestId}-delete`}
						onclick={() => onDeleteSelected?.()}
					>
						<Trash2 class="h-4 w-4" aria-hidden="true" />
					</Button>
				{/if}
			</div>
		{/if}
		<div
			class="overflow-x-auto"
			bind:this={viewportElement}
			data-testid={`${containerTestId}-viewport`}
		>
			<div
				class="relative flex flex-col gap-1"
				style={`min-width: ${timelineWidth}px`}
				data-testid={`${containerTestId}-timeline`}
			>
				<div class="flex items-center gap-2 px-2" aria-hidden="true">
					{#if !isRhythm}
						<span class="w-10 shrink-0"></span>
					{/if}
					<div class="flex min-w-0 flex-1 items-center">
						<div
							class="min-w-0"
							style={`width: ${(safeTimelineTotal / contentTimelineTotal) * 100}%`}
						>
							<TimelineRuler
								scale={timeScale}
								start={0}
								end={safeTimelineTotal}
								{beatsPerBar}
								subdivisions={rulerSubdivisions}
								testId={`${containerTestId}-ruler`}
							/>
						</div>
					</div>
				</div>
				<div
					class="flex max-h-96 flex-col gap-1 overflow-y-auto"
					bind:this={rowsElement}
					role="group"
					data-testid={`${containerTestId}-rows`}
					onpointerdown={handleRowsPointerDown}
				>
					{#each pitchRows as row (row.key)}
						<div
							class={[
								'flex h-10 items-center gap-2 rounded px-2 sm:h-7',
								row.note && isAccidentalRepresentationNote(row.note)
									? 'bg-foreground/[0.06]'
									: 'bg-secondary/30'
							]}
							data-row-id={row.key}
							data-testid={`${containerTestId}-row-${row.key}`}
						>
							{#if row.note}
								{#if onPitchRowClick}
									<button
										type="button"
										class={[
											'inline-flex h-5 w-10 shrink-0 cursor-pointer items-center justify-center rounded-sm border text-xs font-semibold hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
											isAccidentalRepresentationNote(row.note)
												? 'border-foreground bg-foreground text-background'
												: 'border-border bg-background text-muted-foreground'
										]}
										aria-label={formatNoteName(row.note.id, noteNaming)}
										data-testid={`${containerTestId}-row-${row.key}-play`}
										onclick={() => {
											if (row.note) onPitchRowClick(row.note);
										}}
									>
										<NoteName
											note={showNoteNames ? row.note.name : row.note.id}
											naming={noteNaming}
										/>
									</button>
								{:else}
									<span
										class={[
											'inline-flex h-5 w-10 shrink-0 items-center justify-center rounded-sm border text-xs font-semibold',
											isAccidentalRepresentationNote(row.note)
												? 'border-foreground bg-foreground text-background'
												: 'border-border bg-background text-muted-foreground'
										]}
									>
										<NoteName
											note={showNoteNames ? row.note.name : row.note.id}
											naming={noteNaming}
										/>
									</span>
								{/if}
							{/if}
							<div
								role="group"
								aria-label={row.note
									? formatNoteName(row.note.id, noteNaming)
									: m.piano_roll_rhythm_row()}
								class={[
									'relative h-10 flex-1 touch-pan-y overflow-hidden rounded-sm border border-border bg-card sm:h-5',
									editable && createOnPlainClick && !disabled ? 'cursor-pointer' : ''
								]}
								data-piano-roll-lane={row.key}
								data-testid={`${containerTestId}-lane-${row.key}`}
								onpointerdown={(event) => handleLanePointerDown(row.key, event)}
							>
								{#each eventsForRow(row) as event (event.id)}
									<button
										type="button"
										tabindex="-1"
										data-focused={focusedEventId === event.id ? 'true' : undefined}
										class={[
											focusedEventId === event.id ? 'roll-bar-focused' : '',
											'group absolute top-0 bottom-0 min-w-2 touch-none rounded-sm border px-1 text-xs leading-none transition-colors focus:outline-none',
											isEventPlaying(event)
												? 'border-violet-600 bg-violet-500/25 text-violet-950 dark:text-violet-50'
												: isEventIncorrect(event)
													? 'border-red-600 bg-red-500/20 text-red-900 dark:text-red-100'
													: isEventOverlapping(event)
														? 'border-destructive bg-destructive/15 text-destructive'
														: 'border-primary/60 bg-primary/15 text-foreground',
											event.id === '__draft__' ? 'border-dashed opacity-80' : '',
											isEventSelected(event) ? 'roll-bar-selected' : '',
											isEventHighlighted(event) ? 'roll-bar-highlighted' : '',
											canSelectEvent && !isEventSelected(event) ? 'hover:bg-accent/60' : '',
											pointerCursorClass({
												disabled,
												draggable: editable && !event.readonly && allowMove,
												selectable: canSelectEvent
											})
										]}
										style={`left: ${(event.start / contentTimelineTotal) * 100}%; width: ${(event.duration / contentTimelineTotal) * 100}%`}
										aria-pressed={isEventSelected(event)}
										aria-label={formatNoteName(event.note.id, noteNaming)}
										data-testid={`${testIdPrefix}-${event.id}`}
										data-event-id={event.id}
										data-note-id={event.note.id}
										data-start={event.start}
										data-duration={event.duration}
										data-selected={isEventSelected(event) ? 'true' : undefined}
										data-highlighted={isEventHighlighted(event) ? 'true' : undefined}
										data-readonly={event.readonly ? 'true' : undefined}
										data-overlap={isEventOverlapping(event) ? 'true' : undefined}
										data-incorrect={isEventIncorrect(event) ? 'true' : undefined}
										data-playing={isEventPlaying(event) ? 'true' : undefined}
										data-draft={event.id === '__draft__' ? 'true' : undefined}
										{disabled}
										onpointerdown={(pointer) => handleEventPointerDown(event, row.key, pointer)}
										onclick={(clickEvent) => handleEventClick(event, clickEvent)}
									>
										{#if canResizeEvent(event)}
											<span
												role="presentation"
												aria-hidden="true"
												class={[
													'absolute inset-y-0 -left-0.5 w-2 cursor-ew-resize touch-none rounded-sm bg-primary/70 transition-opacity',
													isEventSelected(event)
														? 'opacity-100'
														: 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
												]}
												data-testid={`${testIdPrefix}-${event.id}-resize-left`}
												onpointerdown={(pointer) => handleResizePointerDown(event, 'left', pointer)}
												onclick={(clickEvent) => clickEvent.stopPropagation()}
											></span>
											<span
												role="presentation"
												aria-hidden="true"
												class={[
													'absolute inset-y-0 -right-0.5 w-2 cursor-ew-resize touch-none rounded-sm bg-primary/70 transition-opacity',
													isEventSelected(event)
														? 'opacity-100'
														: 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
												]}
												data-testid={`${testIdPrefix}-${event.id}-resize-right`}
												onpointerdown={(pointer) =>
													handleResizePointerDown(event, 'right', pointer)}
												onclick={(clickEvent) => clickEvent.stopPropagation()}
											></span>
										{/if}
									</button>
								{/each}
								{#each feedbackForRow(row) as event (event.id)}
									{#if onFeedbackEventClick}
										<button
											type="button"
											class="absolute top-0 bottom-0 z-10 min-w-2 cursor-pointer rounded-sm border-2 border-dashed border-muted-foreground/60 bg-muted/60 p-0 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
											style={`left: ${(event.start / contentTimelineTotal) * 100}%; width: ${(event.duration / contentTimelineTotal) * 100}%`}
											aria-label={formatNoteName(event.note.id, noteNaming)}
											data-testid={`${testIdPrefix}-feedback-${event.id}`}
											data-feedback-event="true"
											data-clickable-feedback="true"
											data-note-id={event.note.id}
											data-start={event.start}
											data-duration={event.duration}
											onclick={() => onFeedbackEventClick(event)}
										></button>
									{:else}
										<div
											aria-hidden="true"
											class="pointer-events-none absolute top-0 bottom-0 min-w-2 rounded-sm border-2 border-dashed border-muted-foreground/60 bg-muted/60"
											style={`left: ${(event.start / contentTimelineTotal) * 100}%; width: ${(event.duration / contentTimelineTotal) * 100}%`}
											data-testid={`${testIdPrefix}-feedback-${event.id}`}
											data-feedback-event="true"
											data-note-id={event.note.id}
											data-start={event.start}
											data-duration={event.duration}
										></div>
									{/if}
								{/each}
							</div>
						</div>
					{/each}
				</div>
				{#if playheadTime !== null && playheadTime >= 0}
					<div
						aria-hidden="true"
						class="pointer-events-none absolute top-7 bottom-0 z-30 w-0.5 bg-violet-600"
						style={`left: calc(${isRhythm ? '0.5rem' : '3.5rem'} + (100% - ${isRhythm ? '1rem' : '4rem'}) * ${playheadTime / contentTimelineTotal})`}
						data-testid={`${containerTestId}-playhead`}
						data-playhead="true"
					></div>
				{/if}
			</div>
		</div>
	{:else if isEventList}
		<div
			class="flex max-h-96 flex-col gap-1 overflow-y-auto"
			bind:this={rowsElement}
			role="group"
			data-testid={`${containerTestId}-rows`}
			onpointerdown={handleRowsPointerDown}
		>
			{#each renderedEvents as event (event.id)}
				<button
					type="button"
					tabindex="-1"
					data-focused={focusedEventId === event.id ? 'true' : undefined}
					class={[
						focusedEventId === event.id ? 'roll-bar-focused' : '',
						'flex h-10 w-full items-center gap-2 rounded px-2 text-left text-xs transition-colors focus:outline-none sm:h-7',
						isEventOverlapping(event)
							? 'border border-destructive bg-destructive/15 text-destructive'
							: 'bg-secondary/50 text-foreground',
						isEventSelected(event) ? 'roll-bar-selected' : '',
						isEventHighlighted(event) ? 'roll-bar-highlighted' : '',
						canSelectEvent && !isEventSelected(event) ? 'hover:bg-accent/60' : '',
						pointerCursorClass({ disabled, selectable: canSelectEvent })
					]}
					aria-pressed={isEventSelected(event)}
					aria-label={formatNoteName(event.note.id, noteNaming)}
					data-testid={`${testIdPrefix}-${event.id}`}
					data-event-id={event.id}
					data-note-id={event.note.id}
					data-start={event.start}
					data-duration={event.duration}
					data-selected={isEventSelected(event) ? 'true' : undefined}
					data-highlighted={isEventHighlighted(event) ? 'true' : undefined}
					data-overlap={isEventOverlapping(event) ? 'true' : undefined}
					{disabled}
					onclick={(clickEvent) => handleEventClick(event, clickEvent)}
				>
					<span
						class={[
							'inline-flex h-5 w-10 shrink-0 items-center justify-center rounded-sm border text-xs font-semibold',
							isAccidentalRepresentationNote(event.note)
								? 'border-foreground bg-foreground text-background'
								: 'border-border bg-background text-muted-foreground'
						]}
					>
						<NoteName note={showNoteNames ? event.note.name : event.note.id} naming={noteNaming} />
					</span>
					<span class="h-5 flex-1 rounded-sm border border-border bg-card"></span>
				</button>
			{/each}
		</div>
	{:else}
		<div
			class="flex max-h-96 flex-col gap-1 overflow-y-auto"
			bind:this={rowsElement}
			role="group"
			data-testid={`${containerTestId}-rows`}
			onpointerdown={handleRowsPointerDown}
		>
			{#each displayedNotes as note, index (note.id)}
				<button
					type="button"
					tabindex="-1"
					class={[
						'flex h-10 w-full items-center gap-2 rounded px-2 text-left text-xs transition-colors focus:outline-none sm:h-7',
						isSelected(note) ? 'roll-cell-selected' : 'bg-secondary/50 text-foreground',
						isHighlighted(note) ? 'roll-cell-highlighted' : '',
						canSelectNote && !isSelected(note) ? 'hover:bg-accent/60' : '',
						pointerCursorClass({ disabled, selectable: canSelectNote })
					]}
					aria-pressed={isSelected(note)}
					aria-label={showNoteNames
						? formatNoteName(note.id, noteNaming)
						: m.piano_roll_pitch_row({ index: index + 1 })}
					data-testid={`${testIdPrefix}-${note.id}`}
					data-row-id={note.id}
					data-note-id={note.id}
					data-selected={isSelected(note) ? 'true' : undefined}
					data-highlighted={isHighlighted(note) ? 'true' : undefined}
					{disabled}
					onclick={(clickEvent) => selectNote(note, clickEvent)}
				>
					{#if showNoteNames}
						<span
							class={[
								'inline-flex h-5 w-10 shrink-0 items-center justify-center rounded-sm border text-xs font-semibold',
								isAccidentalRepresentationNote(note)
									? 'border-foreground bg-foreground text-background'
									: 'border-border bg-background text-muted-foreground'
							]}
						>
							<NoteName note={note.name} naming={noteNaming} />
						</span>
					{/if}
					<span
						class={[
							'h-5 flex-1 rounded-sm border',
							isSelected(note) ? 'border-primary bg-primary/10' : 'border-border bg-card'
						]}
					></span>
				</button>
			{/each}
		</div>
	{/if}
	{#if marquee}
		<SelectionMarquee box={marquee} testId={`${containerTestId}-marquee`} />
	{/if}
</div>

<style>
	.roll-bar-selected {
		box-shadow: inset 0 0 0 2px var(--color-blue-500);
	}

	.roll-bar-highlighted {
		box-shadow: inset 0 0 0 2px var(--color-amber-500);
	}

	.roll-bar-focused {
		box-shadow: inset 0 0 0 2px var(--ring);
	}

	.roll-bar-selected.roll-bar-highlighted {
		box-shadow:
			inset 0 0 0 2px var(--color-blue-500),
			inset 0 0 0 4px var(--color-amber-500);
	}

	.roll-cell-selected {
		background-color: color-mix(in oklab, var(--color-primary) 10%, transparent);
		color: var(--color-foreground);
		box-shadow: inset 0 0 0 2px var(--color-blue-500);
	}

	.roll-cell-highlighted {
		box-shadow: inset 0 0 0 2px var(--color-amber-500);
	}

	.roll-cell-selected.roll-cell-highlighted {
		box-shadow:
			inset 0 0 0 2px var(--color-blue-500),
			inset 0 0 0 4px var(--color-amber-500);
	}
</style>
