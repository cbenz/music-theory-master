<script lang="ts">
	import { formatNoteName, spelledNoteFromId, type NoteNaming } from '#lib/domain/index.ts';
	import type { RepresentationNote } from './piano-layout.ts';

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
		readonly = false,
		disabled = false,
		interactive = true,
		showNoteNames = false,
		noteNaming = 'letters',
		testIdPrefix = 'piano-roll-cell',
		containerTestId = 'piano-roll',
		onNoteSelect,
		class: className = ''
	}: {
		notes: readonly RepresentationNote[];
		/** Pitch-by-time bars. When provided, bars span their start and duration on a time axis. */
		bars?: readonly PianoRollBar[];
		selectedIds?: readonly string[];
		readonly?: boolean;
		disabled?: boolean;
		interactive?: boolean;
		showNoteNames?: boolean;
		noteNaming?: NoteNaming;
		testIdPrefix?: string;
		containerTestId?: string;
		onNoteSelect?: (note: RepresentationNote) => void;
		class?: string;
	} = $props();

	const orderedNotes = $derived(
		(bars && bars.length > 0 ? bars.map((event) => event.note) : [...notes]).sort(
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
	const timelineTicks = $derived(
		Array.from({ length: 5 }, (_, index) => Math.round((timelineTotal * index) / 4))
	);
	const selectedIdSet = $derived(new Set(selectedIds));
	const selectedMidiSet = $derived(
		new Set(
			selectedIds
				.map((id) => spelledNoteFromId(id)?.midi)
				.filter((midi): midi is number => midi !== undefined)
		)
	);
	const canSelect = $derived(interactive && !readonly && !disabled && onNoteSelect !== undefined);

	function isSelected(note: RepresentationNote): boolean {
		return selectedIdSet.has(note.id) || selectedMidiSet.has(note.midi);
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
	data-readonly={readonly ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
	aria-disabled={disabled ? 'true' : undefined}
	role="group"
>
	{#if bars && bars.length > 0}
		<div
			class="flex items-center gap-2 pl-10 text-[0.65rem] text-muted-foreground"
			aria-hidden="true"
		>
			{#each timelineTicks as tick, index (index)}
				<span class="flex-1 text-right tabular-nums">{tick}</span>
			{/each}
		</div>
		{#each uniqueOrderedNotes as note (note.id)}
			<div class="flex h-7 items-center gap-2 rounded bg-secondary/30 px-2">
				<span class="w-10 shrink-0 text-xs font-medium">
					{showNoteNames || isSelected(note)
						? formatNoteName(note.name, noteNaming)
						: formatNoteName(note.id, noteNaming)}
				</span>
				<div class="relative h-5 flex-1 rounded-sm border border-border bg-card">
					{#each bars.filter((event) => event.note.id === note.id || event.note.midi === note.midi) as event (event.note.id + ':' + event.start + ':' + event.duration)}
						<button
							type="button"
							class={[
								'absolute top-0 bottom-0 min-w-2 rounded-sm border px-1 text-[0.6rem] leading-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
								isSelected(event.note)
									? 'border-primary bg-primary text-primary-foreground'
									: 'border-primary/60 bg-primary/20 text-foreground',
								canSelect && !isSelected(event.note) ? 'hover:bg-accent' : '',
								disabled ? 'cursor-not-allowed' : canSelect ? 'cursor-pointer' : 'cursor-default'
							]}
							style={`left: ${(event.start / timelineTotal) * 100}%; width: ${(event.duration / timelineTotal) * 100}%`}
							aria-pressed={isSelected(event.note)}
							aria-label={formatNoteName(event.note.id, noteNaming)}
							data-testid={`${testIdPrefix}-${event.note.id}`}
							data-start={event.start}
							data-duration={event.duration}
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
					'flex h-7 w-full items-center gap-2 rounded px-2 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
					isSelected(note)
						? 'bg-primary text-primary-foreground'
						: 'bg-secondary/50 text-foreground',
					canSelect && !isSelected(note) ? 'hover:bg-accent' : '',
					disabled ? 'cursor-not-allowed' : canSelect ? 'cursor-pointer' : 'cursor-default'
				]}
				aria-pressed={isSelected(note)}
				aria-label={formatNoteName(note.id, noteNaming)}
				data-testid={`${testIdPrefix}-${note.id}`}
				{disabled}
				onclick={() => select(note)}
			>
				<span class="w-10 shrink-0 font-medium">
					{showNoteNames || isSelected(note) ? formatNoteName(note.name, noteNaming) : ''}
				</span>
				<span
					class={[
						'h-5 flex-1 rounded-sm border',
						isSelected(note)
							? 'border-primary-foreground/60 bg-primary-foreground/20'
							: 'border-border bg-card'
					]}
				></span>
			</button>
		{/each}
	{/if}
</div>
