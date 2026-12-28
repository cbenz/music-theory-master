<script module lang="ts">
	export type { PianoRollEvent, PianoRollMode } from './piano-layout.ts';
</script>

<script lang="ts">
	import NoteName from '#lib/components/NoteName.svelte';
	import { formatNoteName, spelledNoteFromId, type NoteNaming } from '#lib/domain/index.ts';
	import type {
		PianoRollEvent,
		PianoRollMode,
		RepresentationNote,
		TimeScale
	} from './piano-layout.ts';
	import TimelineRuler from './TimelineRuler.svelte';
	import { m } from '#lib/paraglide/messages.js';

	let {
		notes,
		events = undefined,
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
		showNoteNames = false,
		noteNaming = 'letters',
		timeScale = 'beats',
		beatsPerBar = 4,
		testIdPrefix = 'piano-roll-cell',
		containerTestId = 'piano-roll',
		onEventSelect,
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
		/** Displayed timeline length, in the active `timeScale` unit. Defaults to the enclosing span of rendered events, minimum 1. */
		duration?: number;
		/** No-timeline pitch-picker selection only. */
		selectedIds?: readonly string[];
		/** No-timeline pitch-picker highlight only. */
		highlightedIds?: readonly string[];
		disabled?: boolean;
		selectable?: boolean;
		editable?: boolean;
		showNoteNames?: boolean;
		noteNaming?: NoteNaming;
		timeScale?: TimeScale;
		beatsPerBar?: number;
		testIdPrefix?: string;
		containerTestId?: string;
		onEventSelect?: (event: PianoRollEvent) => void;
		onNoteSelect?: (note: RepresentationNote) => void;
		class?: string;
	} = $props();

	type PitchRow = { key: string; note: RepresentationNote | null };

	const orderedNotes = $derived([...notes].sort((left, right) => right.midi - left.midi));
	const uniqueOrderedNotes = $derived.by(() => {
		const seen: string[] = [];
		const unique: RepresentationNote[] = [];
		for (const note of orderedNotes) {
			const key = `${note.id}-${note.midi}`;
			if (seen.includes(key)) continue;
			seen.push(key);
			unique.push(note);
		}
		return unique;
	});
	const displayedIdSet = $derived(displayedNoteIds ? new Set(displayedNoteIds) : null);
	const displayedNotes = $derived(
		displayedIdSet
			? uniqueOrderedNotes.filter((note) => displayedIdSet.has(note.id))
			: uniqueOrderedNotes
	);
	const isTimeline = $derived(events !== undefined);
	const isRhythm = $derived(mode === 'rhythm');
	const pitchRows = $derived<PitchRow[]>(
		isTimeline && isRhythm
			? [{ key: 'rhythm', note: null }]
			: displayedNotes.map((note) => ({ key: note.id, note }))
	);
	const renderedEvents = $derived.by(() => {
		const all = events ?? [];
		if (!isTimeline) return [];
		if (isRhythm) return all;
		const displayedIds = new Set(displayedNotes.map((note) => note.id));
		const displayedMidis = new Set(displayedNotes.map((note) => note.midi));
		return all.filter(
			(event) => displayedIds.has(event.note.id) || displayedMidis.has(event.note.midi)
		);
	});
	const defaultDuration = $derived(
		Math.max(1, ...renderedEvents.map((event) => event.start + event.duration))
	);
	const timelineTotal = $derived(explicitDuration ?? defaultDuration);
	const safeTimelineTotal = $derived(timelineTotal > 0 ? timelineTotal : 1);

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
	const canSelectEvent = $derived(selectable && !disabled && onEventSelect !== undefined);
	const canSelectNote = $derived(selectable && !disabled && onNoteSelect !== undefined);

	function eventsForRow(row: PitchRow): readonly PianoRollEvent[] {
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

	function isSelected(note: RepresentationNote): boolean {
		return selectedIdSet.has(note.id) || selectedMidiSet.has(note.midi);
	}

	function isHighlighted(note: RepresentationNote): boolean {
		return highlightedIdSet.has(note.id) || highlightedMidiSet.has(note.midi);
	}

	function isAccidentalNote(note: RepresentationNote): boolean {
		const spelled = spelledNoteFromId(note.id);
		if (spelled) return spelled.accidental !== 0;
		return ![0, 2, 4, 5, 7, 9, 11].includes(note.pitchClass);
	}

	function selectEvent(event: PianoRollEvent) {
		if (!canSelectEvent) return;
		onEventSelect?.(event);
	}

	function selectNote(note: RepresentationNote) {
		if (!canSelectNote) return;
		onNoteSelect?.(note);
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
	data-duration={timelineTotal}
	data-selectable={selectable ? 'true' : 'false'}
	data-editable={editable ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
	aria-disabled={disabled ? 'true' : undefined}
	role="group"
>
	{#if isTimeline}
		<div class="flex items-center gap-2 px-2" aria-hidden="true">
			<span class="w-10 shrink-0"></span>
			<TimelineRuler
				class="flex-1"
				scale={timeScale}
				start={0}
				end={timelineTotal}
				{beatsPerBar}
				testId={`${containerTestId}-ruler`}
			/>
		</div>
		<div
			class="flex max-h-96 flex-col gap-1 overflow-y-auto"
			data-testid={`${containerTestId}-rows`}
		>
			{#each pitchRows as row (row.key)}
				<div
					class={[
						'flex h-7 items-center gap-2 rounded px-2',
						row.note && isAccidentalNote(row.note) ? 'bg-foreground/[0.06]' : 'bg-secondary/30'
					]}
					data-row-id={row.key}
					data-testid={`${containerTestId}-row-${row.key}`}
				>
					<span
						class={[
							'inline-flex h-5 w-10 shrink-0 items-center justify-center rounded-sm border text-xs font-semibold',
							row.note && isAccidentalNote(row.note)
								? 'border-foreground bg-foreground text-background'
								: 'border-border bg-background text-muted-foreground'
						]}
					>
						{#if row.note}
							<NoteName note={showNoteNames ? row.note.name : row.note.id} naming={noteNaming} />
						{:else}
							<span class="sr-only">{m.piano_roll_rhythm_row()}</span>
						{/if}
					</span>
					<div class="relative h-5 flex-1 overflow-hidden rounded-sm border border-border bg-card">
						{#each eventsForRow(row) as event (event.id)}
							<button
								type="button"
								class={[
									'absolute top-0 bottom-0 min-w-2 rounded-sm border border-primary/60 bg-primary/15 px-1 text-xs leading-none text-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
									isEventSelected(event) ? 'roll-bar-selected' : '',
									isEventHighlighted(event) ? 'roll-bar-highlighted' : '',
									canSelectEvent && !isEventSelected(event) ? 'hover:bg-accent/60' : '',
									disabled
										? 'cursor-not-allowed'
										: canSelectEvent
											? 'cursor-pointer'
											: 'cursor-default'
								]}
								style={`left: ${(event.start / safeTimelineTotal) * 100}%; width: ${(event.duration / safeTimelineTotal) * 100}%`}
								aria-pressed={isEventSelected(event)}
								aria-label={formatNoteName(event.note.id, noteNaming)}
								data-testid={`${testIdPrefix}-${event.id}`}
								data-event-id={event.id}
								data-note-id={event.note.id}
								data-start={event.start}
								data-duration={event.duration}
								data-selected={isEventSelected(event) ? 'true' : undefined}
								data-highlighted={isEventHighlighted(event) ? 'true' : undefined}
								{disabled}
								onclick={() => selectEvent(event)}
							></button>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	{:else}
		<div
			class="flex max-h-96 flex-col gap-1 overflow-y-auto"
			data-testid={`${containerTestId}-rows`}
		>
			{#each displayedNotes as note (note.id)}
				<button
					type="button"
					class={[
						'flex h-7 w-full items-center gap-2 rounded px-2 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
						isSelected(note) ? 'roll-cell-selected' : 'bg-secondary/50 text-foreground',
						isHighlighted(note) ? 'roll-cell-highlighted' : '',
						canSelectNote && !isSelected(note) ? 'hover:bg-accent/60' : '',
						disabled ? 'cursor-not-allowed' : canSelectNote ? 'cursor-pointer' : 'cursor-default'
					]}
					aria-pressed={isSelected(note)}
					aria-label={formatNoteName(note.id, noteNaming)}
					data-testid={`${testIdPrefix}-${note.id}`}
					data-row-id={note.id}
					data-selected={isSelected(note) ? 'true' : undefined}
					data-highlighted={isHighlighted(note) ? 'true' : undefined}
					{disabled}
					onclick={() => selectNote(note)}
				>
					<span
						class={[
							'inline-flex h-5 w-10 shrink-0 items-center justify-center rounded-sm border text-xs font-semibold',
							isAccidentalNote(note)
								? 'border-foreground bg-foreground text-background'
								: 'border-border bg-background text-muted-foreground'
						]}
					>
						{#if showNoteNames || isSelected(note)}<NoteName
								note={note.name}
								naming={noteNaming}
							/>{/if}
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
