<script lang="ts">
	import { Trash2 } from '@lucide/svelte';
	import { tick } from 'svelte';
	import NoteName from '#lib/components/NoteName.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { formatNoteName, spelledNoteFromId, type NoteNaming } from '#lib/domain/index.ts';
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
	import type { SelectionOptions } from './selection.ts';
	import TimelineRuler from './TimelineRuler.svelte';
	import { m } from '#lib/paraglide/messages.js';

	let {
		notes,
		events = undefined,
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
		allowResize = true,
		allowMove = true,
		showNoteNames = false,
		noteNaming = 'letters',
		timeScale = 'beats',
		beatsPerBar = 4,
		testIdPrefix = 'piano-roll-cell',
		containerTestId = 'piano-roll',
		showDeleteButton = false,
		viewportElement = $bindable(null),
		rowsElement = $bindable(null),
		onLanePointerDown,
		onEventPointerDown,
		onEventClick,
		onResizePointerDown,
		onEventKeyDown,
		onDeleteSelected,
		onNoteSelect,
		class: className = ''
	}: {
		notes: readonly RepresentationNote[];
		/** Pitch-by-time events. When provided, renders the timeline mode; otherwise the no-timeline pitch picker. */
		events?: readonly PianoRollEvent[];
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
		allowResize?: boolean;
		allowMove?: boolean;
		showNoteNames?: boolean;
		noteNaming?: NoteNaming;
		timeScale?: TimeScale;
		beatsPerBar?: number;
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
		onEventKeyDown?: (event: PianoRollEvent, keyEvent: KeyboardEvent) => void;
		onDeleteSelected?: () => void;
		onNoteSelect?: (note: RepresentationNote, options?: SelectionOptions) => void;
		class?: string;
	} = $props();

	const PIXELS_PER_UNIT = 128;

	let containerElement = $state<HTMLElement | null>(null);

	const isTimeline = $derived(events !== undefined);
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
		Math.max(0, ...renderedEvents.map((event) => event.start + event.duration))
	);
	const safeTimelineTotal = $derived(timelineTotal > 0 ? timelineTotal : 1);
	const contentTimelineTotal = $derived(
		Math.max(safeTimelineTotal, contentTotal ?? eventTimelineExtent, 1)
	);
	const timelineWidth = $derived(Math.max(0, contentTimelineTotal * PIXELS_PER_UNIT));
	const selectedEventIdSet = $derived(new Set(selectedEventIds));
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

	function eventsForRow(row: { key: string; note: RepresentationNote | null }) {
		if (!row.note) return renderedEvents;
		const { note } = row;
		return renderedEvents.filter(
			(event) => event.note.id === note.id || event.note.midi === note.midi
		);
	}

	function isEventSelected(event: PianoRollEvent): boolean {
		return selectedEventIdSet.has(event.id);
	}

	function isEventHighlighted(event: PianoRollEvent): boolean {
		return highlightedEventIdSet.has(event.id);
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
		const lane = laneFor(event.currentTarget);
		if (!lane) return;
		capturePointer(event);
		onLanePointerDown?.(rowKey, event, lane);
	}

	function focusEventButton(eventId: string) {
		const buttons = containerElement?.querySelectorAll<HTMLElement>('[data-event-id]') ?? [];
		for (const button of buttons) {
			if (button.dataset.eventId === eventId) {
				button.focus({ preventScroll: true });
				return;
			}
		}
	}

	function focusCurrentEventButton(target: EventTarget | null) {
		const button = (target as Element | null)?.closest<HTMLElement>('button[data-event-id]');
		button?.focus({ preventScroll: true });
	}

	function handleEventPointerDown(event: PianoRollEvent, rowKey: string, pointer: PointerEvent) {
		pointer.stopPropagation();
		if (disabled) return;
		const lane = laneFor(pointer.currentTarget);
		if (!lane) return;
		focusCurrentEventButton(pointer.currentTarget);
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
		focusCurrentEventButton(pointer.currentTarget);
		capturePointer(pointer);
		onResizePointerDown?.(event, side, pointer, lane);
	}

	function handleEventClick(event: PianoRollEvent, clickEvent: MouseEvent) {
		if (!canSelectEvent) return;
		if (clickEvent.shiftKey) onEventClick?.(event, { additive: true });
		else onEventClick?.(event);
	}

	async function handleEventKeyDown(event: PianoRollEvent, keyEvent: KeyboardEvent) {
		onEventKeyDown?.(event, keyEvent);
		if (!keyEvent.defaultPrevented) return;
		await tick();
		focusEventButton(event.id);
	}

	function selectNote(note: RepresentationNote, clickEvent: MouseEvent) {
		if (!canSelectNote) return;
		if (clickEvent.shiftKey) onNoteSelect?.(note, { additive: true });
		else onNoteSelect?.(note);
	}
</script>

<div
	class={[
		'flex flex-col gap-1 rounded-lg border bg-card p-3',
		disabled ? 'opacity-60' : '',
		className
	]}
	data-testid={containerTestId}
	data-mode={mode}
	data-duration={safeTimelineTotal}
	data-selectable={selectable ? 'true' : 'false'}
	data-editable={editable ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
	data-timeline={isTimeline ? 'true' : 'false'}
	aria-disabled={disabled ? 'true' : undefined}
	role="group"
	bind:this={containerElement}
>
	{#if isTimeline}
		{#if editable && !disabled}
			<div class="flex h-10 shrink-0 justify-end sm:h-9" data-testid={`${containerTestId}-toolbar`}>
				{#if showDeleteButton}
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
				class="flex flex-col gap-1"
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
								testId={`${containerTestId}-ruler`}
							/>
						</div>
					</div>
				</div>
				<div
					class="flex max-h-96 flex-col gap-1 overflow-y-auto"
					bind:this={rowsElement}
					data-testid={`${containerTestId}-rows`}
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
							<div
								role="group"
								aria-label={row.note
									? formatNoteName(row.note.id, noteNaming)
									: m.piano_roll_rhythm_row()}
								class="relative h-10 flex-1 touch-pan-y overflow-hidden rounded-sm border border-border bg-card sm:h-5"
								data-piano-roll-lane={row.key}
								data-testid={`${containerTestId}-lane-${row.key}`}
								onpointerdown={(event) => handleLanePointerDown(row.key, event)}
							>
								{#each eventsForRow(row) as event (event.id)}
									<button
										type="button"
										class={[
											'group absolute top-0 bottom-0 min-w-2 touch-none rounded-sm border px-1 text-xs leading-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
											isEventOverlapping(event)
												? 'border-destructive bg-destructive/15 text-destructive'
												: 'border-primary/60 bg-primary/15 text-foreground',
											event.id === '__draft__' ? 'border-dashed opacity-80' : '',
											isEventSelected(event) ? 'roll-bar-selected' : '',
											isEventHighlighted(event) ? 'roll-bar-highlighted' : '',
											canSelectEvent && !isEventSelected(event) ? 'hover:bg-accent/60' : '',
											disabled
												? 'cursor-not-allowed'
												: editable && !event.readonly && allowMove
													? 'cursor-grab'
													: canSelectEvent
														? 'cursor-pointer'
														: 'cursor-default'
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
										data-draft={event.id === '__draft__' ? 'true' : undefined}
										{disabled}
										onpointerdown={(pointer) => handleEventPointerDown(event, row.key, pointer)}
										onclick={(clickEvent) => handleEventClick(event, clickEvent)}
										onkeydown={(keyEvent) => handleEventKeyDown(event, keyEvent)}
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
							</div>
						</div>
					{/each}
				</div>
			</div>
		</div>
	{:else}
		<div
			class="flex max-h-96 flex-col gap-1 overflow-y-auto"
			bind:this={rowsElement}
			data-testid={`${containerTestId}-rows`}
		>
			{#each displayedNotes as note, index (note.id)}
				<button
					type="button"
					class={[
						'flex h-10 w-full items-center gap-2 rounded px-2 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:h-7',
						isSelected(note) ? 'roll-cell-selected' : 'bg-secondary/50 text-foreground',
						isHighlighted(note) ? 'roll-cell-highlighted' : '',
						canSelectNote && !isSelected(note) ? 'hover:bg-accent/60' : '',
						disabled ? 'cursor-not-allowed' : canSelectNote ? 'cursor-pointer' : 'cursor-default'
					]}
					aria-pressed={isSelected(note)}
					aria-label={showNoteNames
						? formatNoteName(note.id, noteNaming)
						: m.piano_roll_pitch_row({ index: index + 1 })}
					data-testid={`${testIdPrefix}-${note.id}`}
					data-row-id={note.id}
					data-selected={isSelected(note) ? 'true' : undefined}
					data-highlighted={isHighlighted(note) ? 'true' : undefined}
					{disabled}
					onclick={(clickEvent) => selectNote(note, clickEvent)}
				>
					<span
						class={[
							'inline-flex h-5 w-10 shrink-0 items-center justify-center rounded-sm border text-xs font-semibold',
							isAccidentalRepresentationNote(note)
								? 'border-foreground bg-foreground text-background'
								: 'border-border bg-background text-muted-foreground'
						]}
					>
						{#if showNoteNames}<NoteName note={note.name} naming={noteNaming} />{/if}
					</span>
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
</div>

<style>
	.roll-bar-selected {
		box-shadow: inset 0 0 0 2px var(--color-blue-500);
	}

	.roll-bar-highlighted {
		box-shadow: inset 0 0 0 2px var(--color-amber-500);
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
