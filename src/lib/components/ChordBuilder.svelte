<script lang="ts">
	import BuilderAnswerControl from './BuilderAnswerControl.svelte';
	import type { RepresentationNote } from './representations/piano-layout.ts';
	import type { NoteNaming, Representation } from '#lib/domain/index.ts';

	let {
		notes,
		representation = 'keyboard',
		selectedIds = [],
		expectedIds = [],
		cardinality = undefined,
		disabled = false,
		showNoteNames = true,
		noteNaming = 'letters',
		showSelectionOrder = false,
		showValidate = true,
		containerTestId = undefined,
		testIdPrefix = 'chord-builder',
		onSelect,
		onValidate,
		class: className = ''
	}: {
		notes: readonly RepresentationNote[];
		representation?: Representation;
		selectedIds?: readonly string[];
		expectedIds?: readonly string[];
		/** Full chord note count; defaults to 3 for a triad. */
		cardinality?: number;
		disabled?: boolean;
		showNoteNames?: boolean;
		noteNaming?: NoteNaming;
		showSelectionOrder?: boolean;
		showValidate?: boolean;
		containerTestId?: string;
		testIdPrefix?: string;
		onSelect?: (selectedIds: string[]) => void;
		onValidate?: (selectedIds: string[], correct: boolean) => void;
		class?: string;
	} = $props();
</script>

<BuilderAnswerControl
	control="chord-builder"
	{notes}
	{representation}
	{selectedIds}
	{expectedIds}
	{cardinality}
	{disabled}
	{showNoteNames}
	{noteNaming}
	{showSelectionOrder}
	{showValidate}
	{testIdPrefix}
	{containerTestId}
	{onSelect}
	{onValidate}
	class={className}
/>
