<script lang="ts">
	import { renderStaff, type StaffAdapterNote } from '#lib/representation/staff-adapter.ts';

	let {
		notes,
		selectedIds = [],
		disabled = false,
		selectable = true,
		editable = false,
		chord = false,
		clef = 'treble',
		width = undefined,
		height = undefined,
		containerTestId = 'staff-notation',
		onNoteSelect,
		class: className = ''
	}: {
		notes: readonly StaffAdapterNote[];
		selectedIds?: readonly string[];
		disabled?: boolean;
		selectable?: boolean;
		editable?: boolean;
		chord?: boolean;
		clef?: 'treble' | 'bass' | 'alto';
		width?: number;
		height?: number;
		containerTestId?: string;
		onNoteSelect?: (noteId: string) => void;
		class?: string;
	} = $props();

	let staffContainer = $state<HTMLDivElement | null>(null);
	const canSelect = $derived(selectable && !disabled && onNoteSelect !== undefined);

	$effect(() => {
		if (!staffContainer) return;
		const handle = renderStaff(staffContainer, {
			notes: notes.map((note) => ({ ...note })),
			selectedIds: [...selectedIds],
			interactive: canSelect,
			chord,
			clef,
			width,
			height,
			onNoteClick: (noteId: string) => {
				if (!canSelect) return;
				onNoteSelect?.(noteId);
			}
		});
		return () => handle.destroy();
	});
</script>

<div
	class={[
		'overflow-x-auto rounded-lg border bg-white p-2',
		disabled ? 'opacity-60' : '',
		className
	]}
	data-testid={containerTestId}
	data-selectable={selectable ? 'true' : 'false'}
	data-editable={editable ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
	aria-disabled={disabled ? 'true' : undefined}
>
	<div bind:this={staffContainer}></div>
</div>
