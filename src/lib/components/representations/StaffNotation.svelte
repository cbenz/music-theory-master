<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		renderStaff,
		type StaffAdapterNote,
		type StaffClef,
		type StaffMode,
		type StaffNoteMove
	} from '#lib/representation/staff-adapter.ts';
	import { handleEventKeyboardKey, type EventKeyboardLayout } from './event-keyboard.ts';
	import SelectionMarquee from './SelectionMarquee.svelte';
	import {
		commitSelectionIntent,
		selectionRectFromPoints,
		selectionRectsIntersect,
		uniqueSelectionKeys,
		type MarqueeBox,
		type SelectionOptions,
		type SelectionRect
	} from './selection.ts';

	let {
		notes,
		selectedIds = [],
		disabled = false,
		selectable = true,
		editable = false,
		snapStep = 0.25,
		allowBoxSelect = false,
		chord = false,
		clef = 'treble',
		mode = 'pitched',
		noteOffsetPx = undefined,
		width = undefined,
		height = undefined,
		measureCapacityBeats = undefined,
		measureCount = undefined,
		segmentBoundaries = undefined,
		containerTestId = 'staff-notation',
		onNoteSelect,
		onNoteMove,
		onNoteUpdate,
		onSelectionChange,
		class: className = ''
	}: {
		notes: readonly StaffAdapterNote[];
		selectedIds?: readonly string[];
		disabled?: boolean;
		selectable?: boolean;
		editable?: boolean;
		/** Pitch step used by the shared Note events keyboard contract. */
		snapStep?: number;
		/** Allow selecting multiple notes by dragging a rectangle over the staff. */
		allowBoxSelect?: boolean;
		chord?: boolean;
		clef?: StaffClef;
		mode?: StaffMode;
		noteOffsetPx?: number;
		width?: number;
		height?: number;
		measureCapacityBeats?: number;
		measureCount?: number;
		segmentBoundaries?: readonly number[];
		containerTestId?: string;
		onNoteSelect?: (noteId: string, options?: SelectionOptions) => void;
		onNoteMove?: (move: StaffNoteMove) => void;
		onNoteUpdate?: (note: StaffAdapterNote, previousId?: string) => void;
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
	const noteKeys = $derived(uniqueSelectionKeys(notes));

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
	let focusedNoteKey = $state<string | null>(null);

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
		return [...new Set(ids)];
	}

	function commitBoxSelection(ids: readonly string[], additive: boolean) {
		commitSelectionIntent({
			hitIds: ids,
			selectedIds,
			additive,
			onSelectionChange,
			onSelect: (id, options) => onNoteSelect?.(id, options)
		});
	}

	function clearSelection() {
		if (!selectable || disabled) return;
		onSelectionChange?.([]);
	}

	function cleanupBoxGesture() {
		window.removeEventListener('pointermove', handleBoxPointerMove);
		window.removeEventListener('pointerup', handleBoxPointerUp);
		window.removeEventListener('pointercancel', handleBoxPointerCancel);
		boxGesture = null;
		marquee = null;
	}

	function focusWrapper() {
		wrapperElement?.focus({ preventScroll: true });
	}

	const LETTER_SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

	function staffNoteAccidental(note: StaffAdapterNote): number {
		return note.accidental ?? (note.name.includes('#') ? 1 : note.name.includes('b') ? -1 : 0);
	}

	function staffNoteMidi(note: StaffAdapterNote): number {
		const letter = (note.name[0] ?? 'C').toUpperCase();
		const semitone = LETTER_SEMITONES[letter] ?? 0;
		return (note.octave + 1) * 12 + semitone + staffNoteAccidental(note);
	}

	function staffNotePitchId(note: StaffAdapterNote): string {
		const letter = (note.name[0] ?? 'C').toUpperCase();
		const accidental = staffNoteAccidental(note);
		const suffix = accidental > 0 ? '#'.repeat(accidental) : 'b'.repeat(-accidental);
		return `${letter}${suffix}${note.octave}`;
	}

	function noteFromUpdate(note: StaffAdapterNote, pitchId: string): StaffAdapterNote {
		const match = /^([A-G])(#+|b+)?(\d+)$/u.exec(pitchId);
		if (!match) return note;
		const accidental = match[2]
			? match[2].startsWith('#')
				? match[2].length
				: -match[2].length
			: 0;
		return {
			...note,
			name: match[1] ?? note.name,
			accidental,
			octave: Number(match[3] ?? note.octave)
		};
	}

	function keyboardLayout(): EventKeyboardLayout {
		return {
			items: notes.map((note, index) => ({
				id: noteKeys[index] ?? note.id,
				start: index,
				duration: 1,
				note: { id: staffNotePitchId(note), midi: staffNoteMidi(note) }
			})),
			selectedIds,
			availableNotes: [],
			semitonePitchStep: true,
			snapStep,
			disabled,
			selectable,
			editable,
			mode
		};
	}

	function handleKeyboardKeyDown(keyEvent: KeyboardEvent) {
		if (keyEvent.defaultPrevented || disabled) return;
		const intents = handleEventKeyboardKey(keyEvent, {
			layout: keyboardLayout(),
			focusedId: focusedNoteKey
		});
		for (const intent of intents) {
			if (intent.kind === 'focus') {
				focusedNoteKey = intent.id;
				continue;
			}
			if (intent.kind === 'selected') {
				if (intent.additive) onNoteSelect?.(intent.id, { additive: true });
				else onNoteSelect?.(intent.id);
				continue;
			}
			if (intent.kind === 'selectionChanged') {
				if (onSelectionChange) {
					onSelectionChange(intent.ids);
				} else if (intent.ids.length > 1) {
					const ids = intent.ids.filter((id) =>
						notes.some((note, index) => (noteKeys[index] ?? note.id) === id)
					);
					ids.forEach((id, index) => {
						if (index === 0) onNoteSelect?.(id);
						else onNoteSelect?.(id, { additive: true });
					});
				} else if (intent.ids.length === 1) {
					const id = intent.ids[0] ?? '';
					if (notes.some((note, index) => (noteKeys[index] ?? note.id) === id)) {
						onNoteSelect?.(id);
					}
				} else {
					clearSelection();
				}
				continue;
			}
			if (intent.kind === 'updated') {
				for (const change of intent.changes) {
					const note = notes.find(
						(candidate, index) => (noteKeys[index] ?? candidate.id) === change.item.id
					);
					if (!note) continue;
					onNoteUpdate?.(noteFromUpdate(note, change.next.note.id), change.item.id);
				}
				continue;
			}
			if (intent.kind === 'deleted') continue;
		}
	}

	function handleWrapperPointerDown(event: PointerEvent) {
		if (disabled) return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		focusWrapper();
		const target = event.target as Element | null;
		if (target?.closest('[data-staff-note], [data-staff-chord]')) return;
		if (!canBoxSelect) {
			if (!event.shiftKey) clearSelection();
			return;
		}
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
		if (!moved) {
			if (!additive) clearSelection();
			return;
		}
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
				noteKeys,
				selectedIds: [...selectedIds],
				interactive: canSelect,
				editable: editable && !disabled,
				disabled,
				onNoteMove,
				onNoteFocus: () => focusWrapper(),
				chord,
				clef: resolvedClef,
				mode,
				noteOffsetPx,
				width,
				height,
				measureCapacityBeats,
				measureCount,
				segmentBoundaries,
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

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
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
	tabindex={0}
	onkeydown={handleKeyboardKeyDown}
	onpointerdown={handleWrapperPointerDown}
>
	<div class="staff-canvas" bind:this={staffContainer}></div>
	{#if marquee}
		<SelectionMarquee box={marquee} testId={`${containerTestId}-marquee`} />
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
