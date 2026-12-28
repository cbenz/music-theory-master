<script lang="ts">
	import NoteRepresentation from '#lib/components/NoteRepresentation.svelte';
	import {
		normalizeRepresentationList,
		type NoteInfo,
		type NoteNaming,
		type Representation
	} from '#lib/domain/index.ts';
	import { representationLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		representations,
		notes,
		highlightId = null,
		disabled = false,
		selectable = false,
		editable = false,
		showNoteNames = false,
		noteNaming = 'letters',
		globalKeyboardNoteNames = true,
		keyboardNoteNamesOverride = null,
		allowKeyboardNoteNamesToggle = false,
		playable = true,
		showPlayButton = true,
		onNoteSelect,
		class: className = ''
	}: {
		representations: readonly Representation[];
		notes: NoteInfo[];
		highlightId?: string | null;
		disabled?: boolean;
		selectable?: boolean;
		editable?: boolean;
		showNoteNames?: boolean;
		noteNaming?: NoteNaming;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
		allowKeyboardNoteNamesToggle?: boolean;
		playable?: boolean;
		showPlayButton?: boolean;
		onNoteSelect?: (note: NoteInfo) => void;
		class?: string;
	} = $props();

	const shown = $derived(normalizeRepresentationList(representations));
	let localHighlight = $state<{ id: string; source: string | null } | null>(null);

	const activeId = $derived(
		localHighlight && localHighlight.source === highlightId ? localHighlight.id : highlightId
	);

	function select(note: NoteInfo) {
		localHighlight = { id: note.id, source: highlightId };
		onNoteSelect?.(note);
	}
</script>

<div
	class={['flex flex-col gap-3', className]}
	data-testid="synchronized-representations"
	data-selected-id={activeId ?? ''}
	data-selectable={selectable ? 'true' : 'false'}
	data-editable={editable ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
>
	{#each shown as representation (representation)}
		<section
			class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
			data-representation={representation}
			data-testid={`synchronized-representation-${representation}`}
		>
			<h3 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
				{representationLabel(representation)}
			</h3>
			{#if representation === 'audio'}
				<div
					class="flex items-center justify-center rounded-lg border border-dashed bg-muted/40 p-4 text-sm text-muted-foreground"
					data-testid="synchronized-representation-audio"
				>
					{m.representation_audio()}
				</div>
			{:else}
				<NoteRepresentation
					{representation}
					{notes}
					highlightId={activeId}
					{selectable}
					{editable}
					{disabled}
					{showNoteNames}
					{noteNaming}
					{globalKeyboardNoteNames}
					{keyboardNoteNamesOverride}
					{allowKeyboardNoteNamesToggle}
					{playable}
					{showPlayButton}
					onNoteSelect={(note: NoteInfo) => select(note)}
				/>
			{/if}
		</section>
	{/each}
</div>
