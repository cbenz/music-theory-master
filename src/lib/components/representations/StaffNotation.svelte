<script lang="ts">
	import {
		renderStaff,
		type StaffAdapterNote,
		type StaffClef,
		type StaffMode,
		type StaffNoteMove
	} from '#lib/representation/staff-adapter.ts';
	import type { SelectionOptions } from './selection.ts';

	let {
		notes,
		selectedIds = [],
		disabled = false,
		selectable = true,
		editable = false,
		chord = false,
		clef = 'treble',
		mode = 'pitched',
		noteOffsetPx = undefined,
		width = undefined,
		height = undefined,
		containerTestId = 'staff-notation',
		onNoteSelect,
		onNoteMove,
		class: className = ''
	}: {
		notes: readonly StaffAdapterNote[];
		selectedIds?: readonly string[];
		disabled?: boolean;
		selectable?: boolean;
		editable?: boolean;
		chord?: boolean;
		clef?: StaffClef;
		mode?: StaffMode;
		noteOffsetPx?: number;
		width?: number;
		height?: number;
		containerTestId?: string;
		onNoteSelect?: (noteId: string, options?: SelectionOptions) => void;
		onNoteMove?: (move: StaffNoteMove) => void;
		class?: string;
	} = $props();

	let staffContainer = $state<HTMLDivElement | null>(null);
	const canSelect = $derived(selectable && !disabled && onNoteSelect !== undefined);
	const resolvedClef = $derived<StaffClef>(mode === 'rhythm' ? 'none' : clef);

	$effect(() => {
		if (!staffContainer) return;
		let cancelled = false;
		let handle: ReturnType<typeof renderStaff> | null = null;

		const render = () => {
			if (cancelled || !staffContainer) return;
			handle?.destroy();
			handle = renderStaff(staffContainer, {
				notes: notes.map((note) => ({ ...note })),
				selectedIds: [...selectedIds],
				interactive: canSelect,
				editable: editable && !disabled,
				onNoteMove,
				chord,
				clef: resolvedClef,
				mode,
				noteOffsetPx,
				width,
				height,
				onNoteClick: (noteId: string, options?: SelectionOptions) => {
					if (!canSelect) return;
					if (options?.additive) onNoteSelect?.(noteId, options);
					else onNoteSelect?.(noteId);
				}
			});
		};

		render();
		const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
		if (fonts?.ready) {
			void fonts.ready.then(() => {
				if (!cancelled) render();
			});
		}

		return () => {
			cancelled = true;
			handle?.destroy();
			handle = null;
		};
	});
</script>

<div
	class={[
		'staff-notation inline-block w-fit max-w-full self-start overflow-x-auto rounded-lg border bg-white p-2 align-top select-none',
		disabled ? 'opacity-60' : '',
		className
	]}
	data-testid={containerTestId}
	data-selectable={selectable ? 'true' : 'false'}
	data-editable={editable ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
	data-clef={resolvedClef}
	data-mode={mode}
	aria-disabled={disabled ? 'true' : undefined}
>
	<div class="staff-canvas" bind:this={staffContainer}></div>
</div>

<style>
	.staff-canvas :global(svg) {
		user-select: none;
		-webkit-user-select: none;
	}

	.staff-canvas :global(g.staff-note) {
		outline: none;
	}

	.staff-canvas :global(g.staff-note:focus-visible .staff-notehead) {
		outline: 2px solid var(--ring);
		outline-offset: 2px;
		border-radius: 9999px;
	}
</style>
