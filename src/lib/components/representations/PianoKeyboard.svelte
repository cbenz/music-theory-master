<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { formatNoteName, spelledNoteFromId, type NoteNaming } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { buildPianoKeys, type RepresentationNote } from './piano-layout.ts';

	let {
		notes,
		selectedIds = [],
		readonly = false,
		disabled = false,
		interactive = true,
		showNoteNames = true,
		noteNaming = 'letters',
		allowKeyboardNoteNamesToggle = false,
		onKeyboardNoteNamesToggle = undefined,
		showSelectionOrder = false,
		allowAllKeys = false,
		dragSelect = false,
		testIdPrefix = 'piano-key',
		containerTestId = 'piano-keyboard',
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
		allowKeyboardNoteNamesToggle?: boolean;
		onKeyboardNoteNamesToggle?: () => void;
		showSelectionOrder?: boolean;
		allowAllKeys?: boolean;
		dragSelect?: boolean;
		testIdPrefix?: string;
		containerTestId?: string;
		onNoteSelect?: (note: RepresentationNote) => void;
		class?: string;
	} = $props();

	const keys = $derived(buildPianoKeys(notes, { allowAllKeys }));
	const whiteKeys = $derived(keys.whiteKeys);
	const blackKeys = $derived(keys.blackKeys);
	const selectedIdSet = $derived(new Set(selectedIds));
	const selectedMidiList = $derived(
		selectedIds
			.map((id) => spelledNoteFromId(id)?.midi)
			.filter((midi): midi is number => midi !== undefined)
	);
	const selectedMidiSet = $derived(new Set(selectedMidiList));

	const canSelect = $derived(interactive && !readonly && !disabled && onNoteSelect !== undefined);
	let dragging = $state(false);

	function isSelected(key: { id: string; midi: number }): boolean {
		return selectedIdSet.has(key.id) || selectedMidiSet.has(key.midi);
	}

	function selectedOrder(key: { midi: number }): number | undefined {
		const index = selectedMidiList.indexOf(key.midi);
		return index === -1 ? undefined : index + 1;
	}

	function keyLabel(key: PianoKeyState): string {
		return formatNoteName(key.note.id, noteNaming);
	}

	type PianoKeyState = (typeof whiteKeys)[number];

	function visibleKeyLabel(key: PianoKeyState): string {
		return formatNoteName(key.note.name, noteNaming);
	}

	function hiddenKeyLabel(index: number): string {
		return m.representation_keyboard_key({ index });
	}

	function select(key: PianoKeyState) {
		if (!canSelect || !key.available) return;
		onNoteSelect?.(key.note);
	}

	function handlePointerDown(event: PointerEvent, key: PianoKeyState) {
		if (!dragSelect) return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		if (!canSelect || !key.available) return;
		dragging = true;
		select(key);
	}

	function handlePointerEnter(key: PianoKeyState) {
		if (!dragging) return;
		select(key);
	}

	function stopDragging() {
		dragging = false;
	}
</script>

<svelte:window onpointerup={stopDragging} onpointercancel={stopDragging} />

<div class={['flex flex-col gap-2', className]}>
	{#if allowKeyboardNoteNamesToggle}
		<div class="flex justify-end">
			<Button
				variant="ghost"
				size="sm"
				class="h-7 px-2 text-xs"
				aria-pressed={showNoteNames}
				onclick={() => onKeyboardNoteNamesToggle?.()}
				data-testid="keyboard-note-names-toggle"
			>
				{m.keyboard_note_names_toggle()}
			</Button>
		</div>
	{/if}
	<div
		class={[
			'relative flex h-44 w-full touch-none overflow-hidden rounded-lg border bg-card select-none sm:h-48',
			disabled ? 'opacity-60' : '',
			readonly ? 'cursor-default' : ''
		]}
		data-testid={containerTestId}
		data-readonly={readonly ? 'true' : 'false'}
		data-disabled={disabled ? 'true' : 'false'}
		aria-disabled={disabled ? 'true' : undefined}
		role="group"
	>
		{#each whiteKeys as key, index (key.id)}
			<button
				type="button"
				class={[
					'relative flex flex-1 flex-col items-end justify-end border-r p-2 text-xs font-medium transition-colors last:border-r-0 focus-visible:z-30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
					isSelected(key)
						? 'bg-sky-100 text-sky-950 ring-2 ring-primary ring-inset dark:bg-sky-900/60 dark:text-sky-50'
						: 'bg-background text-muted-foreground',
					canSelect && key.available && !isSelected(key) ? 'hover:bg-accent' : '',
					!key.available ? 'opacity-60' : '',
					disabled ? 'cursor-not-allowed' : canSelect ? 'cursor-pointer' : 'cursor-default'
				]}
				aria-pressed={isSelected(key)}
				aria-label={showNoteNames ? keyLabel(key) : hiddenKeyLabel(index + 1)}
				data-testid={`${testIdPrefix}-${key.id}`}
				{disabled}
				onpointerdown={(event) => handlePointerDown(event, key)}
				onpointerenter={() => handlePointerEnter(key)}
				onclick={(event) => {
					if (dragSelect && event.detail !== 0) return;
					select(key);
				}}
			>
				{#if showSelectionOrder && selectedOrder(key)}
					<span
						class="absolute top-2 left-1/2 -translate-x-1/2 rounded-full border border-current px-1.5 text-[0.65rem] font-semibold"
					>
						{selectedOrder(key)}
					</span>
				{/if}
				{#if showNoteNames}
					<span>{visibleKeyLabel(key)}</span>
				{/if}
			</button>
		{/each}
		{#each blackKeys as key, index (key.id)}
			<button
				type="button"
				class={[
					'absolute top-0 z-20 h-24 w-[8%] -translate-x-1/2 rounded-b-md border border-zinc-800 text-[9px] text-zinc-100 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
					isSelected(key)
						? 'bg-primary text-primary-foreground'
						: key.available
							? 'bg-zinc-900 text-zinc-100'
							: 'key-disabled-hatched cursor-not-allowed bg-zinc-900 opacity-60',
					canSelect && key.available && !isSelected(key) ? 'hover:bg-zinc-700' : '',
					disabled ? 'cursor-not-allowed' : canSelect ? 'cursor-pointer' : 'cursor-default'
				]}
				style={`left: ${key.leftPercent}%; width: ${(100 / whiteKeys.length) * 0.56}%`}
				aria-pressed={isSelected(key)}
				aria-label={showNoteNames ? keyLabel(key) : hiddenKeyLabel(whiteKeys.length + index + 1)}
				data-testid={`${testIdPrefix}-${key.id}`}
				disabled={disabled || (interactive && !readonly && !allowAllKeys && !key.available)}
				onpointerdown={(event) => handlePointerDown(event, key)}
				onpointerenter={() => handlePointerEnter(key)}
				onclick={(event) => {
					if (dragSelect && event.detail !== 0) return;
					select(key);
				}}
			>
				{#if showSelectionOrder && selectedOrder(key)}
					<span class="mt-1 block text-[0.65rem] font-semibold">{selectedOrder(key)}</span>
				{/if}
				{#if showNoteNames && key.available}
					<span class="leading-none font-semibold">{visibleKeyLabel(key)}</span>
				{/if}
			</button>
		{/each}
	</div>
</div>

<style>
	.key-disabled-hatched {
		background-image: repeating-linear-gradient(
			135deg,
			color-mix(in oklab, var(--color-muted-foreground) 55%, transparent) 0 2px,
			transparent 2px 7px
		);
	}
</style>
