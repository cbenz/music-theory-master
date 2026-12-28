<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		renderStaff,
		type StaffAdapterNote,
		type StaffClef,
		type StaffMode,
		type StaffNoteMove
	} from '#lib/representation/staff-adapter.ts';
	import {
		selectionRectFromPoints,
		selectionRectsIntersect,
		type SelectionOptions,
		type SelectionRect
	} from './selection.ts';

	let {
		notes,
		selectedIds = [],
		disabled = false,
		selectable = true,
		editable = false,
		allowBoxSelect = false,
		chord = false,
		clef = 'treble',
		mode = 'pitched',
		noteOffsetPx = undefined,
		width = undefined,
		height = undefined,
		containerTestId = 'staff-notation',
		onNoteSelect,
		onNoteMove,
		onSelectionChange,
		class: className = ''
	}: {
		notes: readonly StaffAdapterNote[];
		selectedIds?: readonly string[];
		disabled?: boolean;
		selectable?: boolean;
		editable?: boolean;
		/** Allow selecting multiple notes by dragging a rectangle over the staff. */
		allowBoxSelect?: boolean;
		chord?: boolean;
		clef?: StaffClef;
		mode?: StaffMode;
		noteOffsetPx?: number;
		width?: number;
		height?: number;
		containerTestId?: string;
		onNoteSelect?: (noteId: string, options?: SelectionOptions) => void;
		onNoteMove?: (move: StaffNoteMove) => void;
		onSelectionChange?: (ids: readonly string[], options?: SelectionOptions) => void;
		class?: string;
	} = $props();

	let wrapperElement = $state<HTMLDivElement | null>(null);
	let staffContainer = $state<HTMLDivElement | null>(null);
	const canSelect = $derived(selectable && !disabled && onNoteSelect !== undefined);
	const canBoxSelect = $derived(
		allowBoxSelect &&
			selectable &&
			!disabled &&
			(onSelectionChange !== undefined || onNoteSelect !== undefined)
	);
	const resolvedClef = $derived<StaffClef>(mode === 'rhythm' ? 'none' : clef);

	type MarqueeBox = { left: number; top: number; width: number; height: number };
	type BoxGesture = {
		startX: number;
		startY: number;
		additive: boolean;
		moved: boolean;
		lastX: number;
		lastY: number;
	};

	let marquee = $state<MarqueeBox | null>(null);
	let boxGesture: BoxGesture | null = null;

	function updateMarquee(clientX: number, clientY: number) {
		const gesture = boxGesture;
		const wrapperRect = wrapperElement?.getBoundingClientRect();
		if (!gesture || !wrapperRect) return;
		const raw = selectionRectFromPoints(gesture.startX, gesture.startY, clientX, clientY);
		marquee = {
			left: raw.left - wrapperRect.left,
			top: raw.top - wrapperRect.top,
			width: raw.right - raw.left,
			height: raw.bottom - raw.top
		};
	}

	function handleBoxPointerMove(event: PointerEvent) {
		const gesture = boxGesture;
		if (!gesture) return;
		const dx = event.clientX - gesture.startX;
		const dy = event.clientY - gesture.startY;
		if (!gesture.moved && Math.hypot(dx, dy) <= 3) return;
		gesture.moved = true;
		gesture.lastX = event.clientX;
		gesture.lastY = event.clientY;
		event.preventDefault();
		updateMarquee(event.clientX, event.clientY);
	}

	function collectBoxSelection(rect: SelectionRect): string[] {
		if (!staffContainer) return [];
		const ids: string[] = [];
		for (const element of staffContainer.querySelectorAll<SVGElement>('[data-staff-note]')) {
			const noteId = element.dataset.staffNote;
			if (noteId && selectionRectsIntersect(rect, element.getBoundingClientRect())) {
				ids.push(noteId);
			}
		}
		for (const element of staffContainer.querySelectorAll<SVGElement>('[data-staff-chord]')) {
			if (!selectionRectsIntersect(rect, element.getBoundingClientRect())) continue;
			const chordIds = element.dataset.staffChord?.split(/\s+/).filter(Boolean) ?? [];
			ids.push(...chordIds);
		}
		return [...new Set(ids)];
	}

	function commitBoxSelection(ids: readonly string[], additive: boolean) {
		if (onSelectionChange) {
			onSelectionChange(ids, additive ? { additive: true } : undefined);
			return;
		}
		const selected = new Set(selectedIds);
		if (additive) {
			for (const id of ids) {
				if (!selected.has(id)) onNoteSelect?.(id, { additive: true });
			}
			return;
		}
		if (ids.length === 0) return;
		if (ids.length === selectedIds.length && ids.every((id) => selected.has(id))) return;
		ids.forEach((id, index) => {
			if (index === 0) onNoteSelect?.(id);
			else onNoteSelect?.(id, { additive: true });
		});
	}

	function cleanupBoxGesture() {
		window.removeEventListener('pointermove', handleBoxPointerMove);
		window.removeEventListener('pointerup', handleBoxPointerUp);
		window.removeEventListener('pointercancel', handleBoxPointerCancel);
		boxGesture = null;
		marquee = null;
	}

	function handleWrapperPointerDown(event: PointerEvent) {
		if (!canBoxSelect) return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		const target = event.target as Element | null;
		if (target?.closest('[data-staff-note], [data-staff-chord]')) return;
		cleanupBoxGesture();
		boxGesture = {
			startX: event.clientX,
			startY: event.clientY,
			additive: event.shiftKey,
			moved: false,
			lastX: event.clientX,
			lastY: event.clientY
		};
		window.addEventListener('pointermove', handleBoxPointerMove);
		window.addEventListener('pointerup', handleBoxPointerUp);
		window.addEventListener('pointercancel', handleBoxPointerCancel);
	}

	function handleBoxPointerUp(event: PointerEvent) {
		const gesture = boxGesture;
		if (!gesture) return;
		const moved =
			gesture.moved ||
			Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) > 3;
		const rect = selectionRectFromPoints(
			gesture.startX,
			gesture.startY,
			event.clientX,
			event.clientY
		);
		const additive = gesture.additive;
		cleanupBoxGesture();
		if (!moved) return;
		commitBoxSelection(collectBoxSelection(rect), additive);
	}

	function handleBoxPointerCancel() {
		cleanupBoxGesture();
	}

	onDestroy(cleanupBoxGesture);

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
	bind:this={wrapperElement}
	class={[
		'staff-notation relative inline-block w-fit max-w-full self-start overflow-x-auto rounded-lg border bg-white p-2 align-top select-none',
		disabled ? 'opacity-60' : '',
		className
	]}
	data-testid={containerTestId}
	role="group"
	data-selectable={selectable ? 'true' : 'false'}
	data-editable={editable ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
	data-clef={resolvedClef}
	data-mode={mode}
	aria-disabled={disabled ? 'true' : undefined}
	onpointerdown={handleWrapperPointerDown}
>
	<div class="staff-canvas" bind:this={staffContainer}></div>
	{#if marquee}
		<div
			class="pointer-events-none absolute z-50 rounded-sm border border-primary bg-primary/15"
			style={`left: ${marquee.left}px; top: ${marquee.top}px; width: ${marquee.width}px; height: ${marquee.height}px;`}
			data-testid={`${containerTestId}-marquee`}
			aria-hidden="true"
		></div>
	{/if}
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
