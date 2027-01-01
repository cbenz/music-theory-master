<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { NoteNaming } from '#lib/domain/index.ts';
	import type {
		PianoRollEvent,
		PianoRollMode,
		RepresentationNote,
		TimeScale
	} from './piano-layout.ts';
	import { buildPianoRollPitchRows } from './piano-layout.ts';
	import { PianoRollInteraction, defaultSnapStep } from './PianoRollInteraction.svelte.ts';
	import type { SelectionOptions } from './selection.ts';
	import PianoRollViewer from './PianoRollViewer.svelte';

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
		duration: explicitDuration = undefined,
		selectedIds = [],
		highlightedIds = [],
		disabled = false,
		selectable = true,
		editable = false,
		createOnPlainClick = false,
		playback = undefined,
		allowResize = true,
		allowMove = true,
		allowBoxSelect = false,
		snapStep = undefined,
		defaultDuration = 1,
		showNoteNames = false,
		noteNaming = 'letters',
		timeScale = 'beats',
		beatsPerBar = 4,
		rulerSubdivisions = 2,
		pixelsPerUnit = 128,
		testIdPrefix = 'piano-roll-cell',
		containerTestId = 'piano-roll',
		onEventCreate,
		onEventUpdate,
		onEventDelete,
		onEventSelect,
		onPitchRowClick,
		onFeedbackEventClick,
		onEventSelectionChange,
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
		/** Displayed timeline length, in the active `timeScale` unit. Defaults to the enclosing span of rendered events, minimum 1. */
		duration?: number;
		/** No-timeline pitch-picker selection only. */
		selectedIds?: readonly string[];
		/** No-timeline pitch-picker highlight only. */
		highlightedIds?: readonly string[];
		disabled?: boolean;
		selectable?: boolean;
		editable?: boolean;
		/** Create an event on a plain click or drag in the background instead of requiring Ctrl/Cmd. */
		createOnPlainClick?: boolean;
		/** Controlled playback display operated by the caller; the representation never plays audio itself. */
		playback?: {
			playing: boolean;
			playheadTime: number | null;
			eventIds: readonly string[];
			onToggle?: () => void;
		};
		/** Allow resizing events from their handles or with Shift+arrows; when false, drawn events keep `defaultDuration`. */
		allowResize?: boolean;
		/** Allow moving events by dragging or with arrow keys. */
		allowMove?: boolean;
		/** Allow selecting multiple items by dragging a rectangle over the background. */
		allowBoxSelect?: boolean;
		/** Snap step in the active time unit. Defaults to a quarter beat converted to the scale; 0 disables snapping. */
		snapStep?: number;
		/** Duration created by a click or a fixed-duration draw, in the active time unit (literal, not converted from beats). */
		defaultDuration?: number;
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
		onEventCreate?: (event: PianoRollEvent) => void;
		onEventUpdate?: (event: PianoRollEvent) => void;
		onEventDelete?: (event: PianoRollEvent) => void;
		onEventSelect?: (event: PianoRollEvent, options?: SelectionOptions) => void;
		onPitchRowClick?: (note: RepresentationNote) => void;
		onEventSelectionChange?: (eventIds: readonly string[], options?: SelectionOptions) => void;
		onFeedbackEventClick?: (event: PianoRollEvent) => void;
		onNoteSelect?: (note: RepresentationNote, options?: SelectionOptions) => void;
		onSelectionChange?: (ids: readonly string[], options?: SelectionOptions) => void;
		class?: string;
	} = $props();

	let containerElement = $state<HTMLElement | null>(null);
	let viewportElement = $state<HTMLElement | null>(null);
	let rowsElement = $state<HTMLElement | null>(null);

	const hasEvents = $derived(events !== undefined);
	const isTimeline = $derived(hasEvents && showTimeline);
	const isEventList = $derived(hasEvents && !showTimeline);
	const isRhythm = $derived(mode === 'rhythm');
	const pitchRows = $derived(
		buildPianoRollPitchRows(notes, {
			displayedNoteIds,
			mode,
			timeline: isTimeline
		})
	);
	const displayedNotes = $derived(
		(isTimeline || isEventList) && isRhythm
			? buildPianoRollPitchRows(notes, {
					displayedNoteIds,
					mode: 'pitched',
					timeline: true
				})
					.map((row) => row.note)
					.filter((note): note is RepresentationNote => note !== null)
			: pitchRows.map((row) => row.note).filter((note): note is RepresentationNote => note !== null)
	);
	const renderedEvents = $derived.by(() => {
		const all = events ?? [];
		if (!hasEvents) return [];
		if (isRhythm) return all;
		if (isEventList) return all;
		const displayedIds = new Set(displayedNotes.map((note) => note.id));
		const displayedMidis = new Set(displayedNotes.map((note) => note.midi));
		return all.filter(
			(event) => displayedIds.has(event.note.id) || displayedMidis.has(event.note.midi)
		);
	});
	const defaultTimelineDuration = $derived(
		Math.max(
			1,
			...renderedEvents.map((event) => event.start + event.duration),
			...feedbackEvents.map((event) => event.start + event.duration)
		)
	);
	const timelineTotal = $derived(explicitDuration ?? defaultTimelineDuration);
	const safeTimelineTotal = $derived(timelineTotal > 0 ? timelineTotal : 1);
	const contentTimelineTotal = $derived(Math.max(safeTimelineTotal, defaultTimelineDuration));
	const resolvedSnapStep = $derived(snapStep ?? defaultSnapStep(timeScale, beatsPerBar));
	const defaultNote = $derived(displayedNotes[0] ?? notes[0] ?? null);

	const editor = new PianoRollInteraction({
		getLayout: () => ({
			pitchRows,
			timelineTotal: safeTimelineTotal,
			displayTotal: contentTimelineTotal,
			timeScale,
			beatsPerBar,
			snapStep: resolvedSnapStep,
			defaultDuration,
			allowMove,
			allowResize,
			editable,
			createOnPlainClick,
			selectable,
			disabled,
			mode,
			defaultNote,
			explicitDuration: explicitDuration !== undefined,
			surface: isTimeline ? 'timeline' : isEventList ? 'event-list' : 'pitch-picker',
			allowBoxSelect
		}),
		getEvents: () => events ?? [],
		getNotes: () => notes,
		getSelectedEventIds: () => selectedEventIds,
		getSelectedNoteIds: () => selectedIds,
		getViewport: () => viewportElement,
		getContainer: () => containerElement,
		getOnEventSelectionChange: () => onEventSelectionChange,
		getOnSelectionChange: () => onSelectionChange,
		getOnNoteSelect: () => onNoteSelect,
		onEventCreate: (event) => onEventCreate?.(event),
		onEventUpdate: (event) => onEventUpdate?.(event),
		onEventDelete: (event) => onEventDelete?.(event),
		onEventSelect: (event, options) => {
			if (options?.additive) onEventSelect?.(event, options);
			else onEventSelect?.(event);
		}
	});

	onDestroy(() => {
		editor.destroy();
	});

	const displayEvents = $derived.by(() => {
		let list: readonly PianoRollEvent[] = renderedEvents;
		const preview = editor.previewEvent;
		if (preview) {
			list = list.map((event) => (event.id === preview.id ? preview : event));
		}
		const draft = editor.draft;
		if (draft) list = [...list, draft];
		return list;
	});

	const showDeleteButton = $derived.by(() => {
		if (!editable || disabled || !isTimeline) return false;
		const selected = new Set(selectedEventIds);
		return renderedEvents.some((event) => selected.has(event.id) && !event.readonly);
	});
</script>

<PianoRollViewer
	{notes}
	events={hasEvents ? displayEvents : undefined}
	{feedbackEvents}
	{incorrectEventIds}
	{onFeedbackEventClick}
	{onPitchRowClick}
	{showTimeline}
	{selectedEventIds}
	{highlightedEventIds}
	{mode}
	{displayedNoteIds}
	timelineTotal={safeTimelineTotal}
	contentTotal={contentTimelineTotal}
	{selectedIds}
	{highlightedIds}
	{disabled}
	{selectable}
	{editable}
	{createOnPlainClick}
	playbackEventIds={playback?.eventIds ?? []}
	playheadTime={playback?.playheadTime ?? null}
	showPlayButton={playback?.onToggle !== undefined && isTimeline}
	playbackPlaying={playback?.playing ?? false}
	onTogglePlayback={playback?.onToggle}
	{allowResize}
	{allowMove}
	{showNoteNames}
	{noteNaming}
	{timeScale}
	{beatsPerBar}
	{rulerSubdivisions}
	{pixelsPerUnit}
	{testIdPrefix}
	{containerTestId}
	{showDeleteButton}
	focusedEventId={editor.focusedEventId}
	marquee={editor.marquee}
	bind:containerElement
	bind:viewportElement
	bind:rowsElement
	onLanePointerDown={(rowKey: string, pointer: PointerEvent, lane: HTMLElement) =>
		editor.handleLanePointerDown(rowKey, pointer, lane)}
	onRowsPointerDown={(pointer: PointerEvent) => editor.handleRowsPointerDown(pointer)}
	onEventPointerDown={(
		event: PianoRollEvent,
		pointer: PointerEvent,
		rowKey: string,
		lane: HTMLElement
	) => editor.beginMove(event, rowKey, pointer, lane)}
	onEventClick={(event: PianoRollEvent, clickEvent: MouseEvent) =>
		editor.handleEventClick(event, clickEvent)}
	onNoteClick={(note: RepresentationNote, clickEvent: MouseEvent) =>
		editor.handleNoteClick(note, clickEvent)}
	onKeyDown={(event: KeyboardEvent) => editor.handleKeyDown(event)}
	onResizePointerDown={(
		event: PianoRollEvent,
		side: 'left' | 'right',
		pointer: PointerEvent,
		lane: HTMLElement
	) => editor.beginResize(event, side, pointer, lane)}
	onDeleteSelected={() => editor.deleteSelected(selectedEventIds)}
	class={className}
/>
