<script lang="ts">
	import { formatNoteName, spelledNoteFromId, type NoteNaming } from '#lib/domain/index.ts';
	import type { RepresentationNote } from './piano-layout.ts';

	let {
		notes,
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

	const orderedNotes = $derived([...notes].sort((left, right) => right.midi - left.midi));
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
	{#each orderedNotes as note (note.id)}
		<button
			type="button"
			class={[
				'flex h-7 w-full items-center gap-2 rounded px-2 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
				isSelected(note) ? 'bg-primary text-primary-foreground' : 'bg-secondary/50 text-foreground',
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
</div>
