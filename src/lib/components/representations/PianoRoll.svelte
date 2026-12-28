<script lang="ts">
	import NoteName from '#lib/components/NoteName.svelte';
	import { formatNoteName, spelledNoteFromId, type NoteNaming } from '#lib/domain/index.ts';
	import type { RepresentationNote, TimeScale } from './piano-layout.ts';
	import TimelineRuler from './TimelineRuler.svelte';

	export type PianoRollBar = {
		note: RepresentationNote;
		/** Start position on the time axis, in the caller's unit (beats or seconds). */
		start: number;
		/** Duration on the time axis, in the same unit as start. */
		duration: number;
	};

	let {
		notes,
		bars = undefined,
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
		onNoteSelect,
		class: className = ''
	}: {
		notes: readonly RepresentationNote[];
		/** Pitch-by-time bars. When provided, bars span their start and duration on a time axis. */
		bars?: readonly PianoRollBar[];
		selectedIds?: readonly string[];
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
		onNoteSelect?: (note: RepresentationNote) => void;
		class?: string;
	} = $props();

	const orderedNotes = $derived(
		[...notes, ...(bars?.map((event) => event.note) ?? [])].sort(
			(left, right) => right.midi - left.midi
		)
	);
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
	const timelineTotal = $derived(
		bars && bars.length > 0 ? Math.max(1, ...bars.map((event) => event.start + event.duration)) : 1
	);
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
	const canSelect = $derived(selectable && !disabled && onNoteSelect !== undefined);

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

	function select(note: RepresentationNote) {
		if (!canSelect) return;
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
	data-selectable={selectable ? 'true' : 'false'}
	data-editable={editable ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
	aria-disabled={disabled ? 'true' : undefined}
	role="group"
>
	{#if bars && bars.length > 0}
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
		{#each uniqueOrderedNotes as note (note.id)}
			<div
				class={[
					'flex h-7 items-center gap-2 rounded px-2',
					isAccidentalNote(note) ? 'bg-foreground/[0.06]' : 'bg-secondary/30'
				]}
			>
				<span
					class={[
						'inline-flex h-5 w-10 shrink-0 items-center justify-center rounded-sm border text-xs font-semibold',
						isAccidentalNote(note)
							? 'border-foreground bg-foreground text-background'
							: 'border-border bg-background text-muted-foreground'
					]}
				>
					<NoteName
						note={showNoteNames || isSelected(note) ? note.name : note.id}
						naming={noteNaming}
					/>
				</span>
				<div class="relative h-5 flex-1 overflow-hidden rounded-sm border border-border bg-card">
					{#each bars.filter((event) => event.note.id === note.id || event.note.midi === note.midi) as event (event.note.id + ':' + event.start + ':' + event.duration)}
						<button
							type="button"
							class={[
								'absolute top-0 bottom-0 min-w-2 rounded-sm border border-primary/60 bg-primary/15 px-1 text-xs leading-none text-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
								isSelected(event.note) ? 'roll-bar-selected' : '',
								isHighlighted(event.note) ? 'roll-bar-highlighted' : '',
								canSelect && !isSelected(event.note) ? 'hover:bg-accent/60' : '',
								disabled ? 'cursor-not-allowed' : canSelect ? 'cursor-pointer' : 'cursor-default'
							]}
							style={`left: ${(event.start / timelineTotal) * 100}%; width: ${(event.duration / timelineTotal) * 100}%`}
							aria-pressed={isSelected(event.note)}
							aria-label={formatNoteName(event.note.id, noteNaming)}
							data-testid={`${testIdPrefix}-${event.note.id}`}
							data-start={event.start}
							data-duration={event.duration}
							data-selected={isSelected(event.note) ? 'true' : undefined}
							data-highlighted={isHighlighted(event.note) ? 'true' : undefined}
							{disabled}
							onclick={() => select(event.note)}
						></button>
					{/each}
				</div>
			</div>
		{/each}
	{:else}
		{#each uniqueOrderedNotes as note (note.id)}
			<button
				type="button"
				class={[
					'flex h-7 w-full items-center gap-2 rounded px-2 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
					isSelected(note) ? 'roll-cell-selected' : 'bg-secondary/50 text-foreground',
					isHighlighted(note) ? 'roll-cell-highlighted' : '',
					canSelect && !isSelected(note) ? 'hover:bg-accent/60' : '',
					disabled ? 'cursor-not-allowed' : canSelect ? 'cursor-pointer' : 'cursor-default'
				]}
				aria-pressed={isSelected(note)}
				aria-label={formatNoteName(note.id, noteNaming)}
				data-testid={`${testIdPrefix}-${note.id}`}
				data-selected={isSelected(note) ? 'true' : undefined}
				data-highlighted={isHighlighted(note) ? 'true' : undefined}
				{disabled}
				onclick={() => select(note)}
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
