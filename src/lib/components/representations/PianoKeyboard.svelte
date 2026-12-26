<script lang="ts">
	import NoteName from '#lib/components/NoteName.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { formatNoteName, spelledNoteFromId, type NoteNaming } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { buildPianoKeys, type RepresentationNote } from './piano-layout.ts';

	let {
		notes,
		selectedIds = [],
		highlightedIds = [],
		disabledIds = [],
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
		compact = false,
		testIdPrefix = 'piano-key',
		containerTestId = 'piano-keyboard',
		onNoteSelect,
		class: className = ''
	}: {
		notes: readonly RepresentationNote[];
		selectedIds?: readonly string[];
		/** Notes drawn with the highlight ring, distinct from the selection ring. */
		highlightedIds?: readonly string[];
		/** Individual keys disabled while the rest of the keyboard stays active. */
		disabledIds?: readonly string[];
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
		/** Shorter keyboard for passive state thumbnails. */
		compact?: boolean;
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
	const highlightedIdSet = $derived(new Set(highlightedIds));
	const highlightedMidiSet = $derived(
		new Set(
			highlightedIds
				.map((id) => spelledNoteFromId(id)?.midi)
				.filter((midi): midi is number => midi !== undefined)
		)
	);
	const disabledIdSet = $derived(new Set(disabledIds));
	const disabledMidiSet = $derived(
		new Set(
			disabledIds
				.map((id) => spelledNoteFromId(id)?.midi)
				.filter((midi): midi is number => midi !== undefined)
		)
	);

	const canSelect = $derived(interactive && !readonly && !disabled && onNoteSelect !== undefined);
	const whiteSeparatorPercentages = $derived.by(() => {
		const percentages: number[] = [];
		for (let index = 0; index < whiteKeys.length - 1; index += 1) {
			const key = whiteKeys[index];
			const next = whiteKeys[index + 1];
			if (!key || !next) continue;
			if (isSelected(key) || isHighlighted(key) || isSelected(next) || isHighlighted(next))
				continue;
			percentages.push(((index + 1) / whiteKeys.length) * 100);
		}
		return percentages;
	});
	let dragging = $state(false);

	function isSelected(key: { id: string; midi: number }): boolean {
		return selectedIdSet.has(key.id) || selectedMidiSet.has(key.midi);
	}

	function isHighlighted(key: { id: string; midi: number }): boolean {
		return highlightedIdSet.has(key.id) || highlightedMidiSet.has(key.midi);
	}

	function isKeyDisabled(key: { id: string; midi: number }): boolean {
		return disabled || disabledIdSet.has(key.id) || disabledMidiSet.has(key.midi);
	}

	function hasSelectedNeighbor(index: number, offset: -1 | 1): boolean {
		const neighbor = whiteKeys[index + offset];
		return neighbor !== undefined && isSelected(neighbor);
	}

	function hasHighlightedNeighbor(index: number, offset: -1 | 1): boolean {
		const neighbor = whiteKeys[index + offset];
		return neighbor !== undefined && isHighlighted(neighbor);
	}

	function selectedOrder(key: { midi: number }): number | undefined {
		const index = selectedMidiList.indexOf(key.midi);
		return index === -1 ? undefined : index + 1;
	}

	type PianoKeyState = (typeof whiteKeys)[number];

	function keyLabel(key: PianoKeyState): string {
		return formatNoteName(key.note.id, noteNaming);
	}

	function hiddenKeyLabel(index: number): string {
		return m.representation_keyboard_key({ index });
	}

	function whiteKeyClasses(key: PianoKeyState, index: number): string[] {
		return [
			'relative z-0 flex flex-1 flex-col items-center justify-end text-center text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
			compact ? 'p-1' : 'p-2 pb-8 sm:pb-10',
			index === 0
				? 'rounded-l-lg rounded-br-md'
				: index === whiteKeys.length - 1
					? 'rounded-r-lg rounded-bl-md'
					: 'rounded-b-md',
			isKeyDisabled(key)
				? 'key-disabled-white text-muted-foreground'
				: isSelected(key)
					? 'bg-background text-foreground'
					: 'bg-background text-muted-foreground',
			isSelected(key) ? 'key-selected' : '',
			isSelected(key) && hasSelectedNeighbor(index, -1) ? 'key-selected-join-left' : '',
			isSelected(key) && hasSelectedNeighbor(index, 1) ? 'key-selected-join-right' : '',
			isHighlighted(key) ? 'key-highlighted' : '',
			isHighlighted(key) && hasHighlightedNeighbor(index, -1) ? 'key-highlighted-join-left' : '',
			isHighlighted(key) && hasHighlightedNeighbor(index, 1) ? 'key-highlighted-join-right' : '',
			canSelect && !isKeyDisabled(key) ? 'hover:bg-muted' : '',
			canSelect ? (isKeyDisabled(key) ? 'cursor-not-allowed' : 'cursor-pointer') : 'cursor-default'
		];
	}

	function blackKeyClasses(key: PianoKeyState): string[] {
		return [
			'absolute top-0 z-20 flex w-[8%] -translate-x-1/2 flex-col items-center justify-center rounded-b-md border-x border-b border-background text-center text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
			compact ? 'h-12' : 'h-24',
			isKeyDisabled(key) ? 'key-disabled-black text-background' : 'bg-foreground text-background',
			canSelect && !isKeyDisabled(key) ? 'hover:bg-muted-foreground' : '',
			isSelected(key) ? 'key-selected' : '',
			isHighlighted(key) ? 'key-highlighted' : '',
			canSelect ? (isKeyDisabled(key) ? 'cursor-not-allowed' : 'cursor-pointer') : 'cursor-default'
		];
	}

	function select(key: PianoKeyState) {
		if (!canSelect || isKeyDisabled(key)) return;
		onNoteSelect?.(key.note);
	}

	function handlePointerDown(event: PointerEvent, key: PianoKeyState) {
		if (!dragSelect) return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		if (!canSelect || isKeyDisabled(key)) return;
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

{#snippet whiteKeyContent(key: PianoKeyState)}
	{#if showSelectionOrder && selectedOrder(key)}
		<span
			class="absolute top-2 left-1/2 -translate-x-1/2 rounded-full border border-current px-1.5 text-xs font-semibold"
		>
			{selectedOrder(key)}
		</span>
	{/if}
	{#if showNoteNames}
		<NoteName class="text-center leading-none" note={key.note.name} naming={noteNaming} />
	{/if}
{/snippet}

{#snippet blackKeyContent(key: PianoKeyState)}
	{#if showSelectionOrder && selectedOrder(key)}
		<span
			class="absolute top-2 left-1/2 -translate-x-1/2 rounded-full border border-background px-1.5 text-xs leading-none font-semibold text-background"
		>
			{selectedOrder(key)}
		</span>
	{/if}
	{#if showNoteNames}
		<NoteName class="leading-none font-semibold" note={key.note.name} naming={noteNaming} />
	{/if}
{/snippet}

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
			'relative isolate flex w-full touch-none overflow-hidden rounded-lg bg-card select-none',
			compact ? 'h-24' : 'h-44 sm:h-48',
			readonly ? 'cursor-default' : ''
		]}
		data-testid={containerTestId}
		data-readonly={readonly ? 'true' : 'false'}
		data-disabled={disabled ? 'true' : 'false'}
		aria-disabled={disabled ? 'true' : undefined}
		aria-readonly={readonly ? 'true' : undefined}
		role={canSelect ? 'group' : undefined}
	>
		{#each whiteKeys as key, index (key.id)}
			{#if canSelect}
				<button
					type="button"
					class={whiteKeyClasses(key, index)}
					aria-pressed={isSelected(key)}
					aria-label={showNoteNames ? keyLabel(key) : hiddenKeyLabel(index + 1)}
					data-testid={`${testIdPrefix}-${key.id}`}
					data-selected={isSelected(key) ? 'true' : undefined}
					data-highlighted={isHighlighted(key) ? 'true' : undefined}
					data-key-disabled={isKeyDisabled(key) ? 'true' : undefined}
					disabled={isKeyDisabled(key)}
					onpointerdown={(event) => handlePointerDown(event, key)}
					onpointerenter={() => handlePointerEnter(key)}
					onclick={(event) => {
						if (dragSelect && event.detail !== 0) return;
						select(key);
					}}
				>
					{@render whiteKeyContent(key)}
				</button>
			{:else}
				<div
					class={whiteKeyClasses(key, index)}
					data-testid={`${testIdPrefix}-${key.id}`}
					data-selected={isSelected(key) ? 'true' : undefined}
					data-highlighted={isHighlighted(key) ? 'true' : undefined}
					data-key-disabled={isKeyDisabled(key) ? 'true' : undefined}
				>
					{@render whiteKeyContent(key)}
				</div>
			{/if}
		{/each}
		{#each blackKeys as key, index (key.id)}
			{#if canSelect}
				<button
					type="button"
					class={blackKeyClasses(key)}
					style={`left: ${key.leftPercent}%; width: ${(100 / whiteKeys.length) * 0.56}%`}
					aria-pressed={isSelected(key)}
					aria-label={showNoteNames ? keyLabel(key) : hiddenKeyLabel(whiteKeys.length + index + 1)}
					data-testid={`${testIdPrefix}-${key.id}`}
					data-selected={isSelected(key) ? 'true' : undefined}
					data-highlighted={isHighlighted(key) ? 'true' : undefined}
					data-key-disabled={isKeyDisabled(key) ? 'true' : undefined}
					disabled={isKeyDisabled(key)}
					onpointerdown={(event) => handlePointerDown(event, key)}
					onpointerenter={() => handlePointerEnter(key)}
					onclick={(event) => {
						if (dragSelect && event.detail !== 0) return;
						select(key);
					}}
				>
					{@render blackKeyContent(key)}
				</button>
			{:else}
				<div
					class={blackKeyClasses(key)}
					style={`left: ${key.leftPercent}%; width: ${(100 / whiteKeys.length) * 0.56}%`}
					data-testid={`${testIdPrefix}-${key.id}`}
					data-selected={isSelected(key) ? 'true' : undefined}
					data-highlighted={isHighlighted(key) ? 'true' : undefined}
					data-key-disabled={isKeyDisabled(key) ? 'true' : undefined}
				>
					{@render blackKeyContent(key)}
				</div>
			{/if}
		{/each}
		{#if whiteSeparatorPercentages.length > 0}
			<svg
				class="pointer-events-none absolute inset-0 z-10 h-full w-full"
				viewBox="0 0 100 100"
				preserveAspectRatio="none"
				shape-rendering="crispEdges"
				aria-hidden="true"
			>
				{#each whiteSeparatorPercentages as percentage (percentage)}
					<line
						x1={percentage}
						y1="0"
						x2={percentage}
						y2="100"
						stroke="var(--color-border)"
						stroke-width="1"
						vector-effect="non-scaling-stroke"
					/>
				{/each}
			</svg>
		{/if}
		<div
			class="pointer-events-none absolute inset-0 z-30 rounded-lg border border-border"
			aria-hidden="true"
		></div>
	</div>
</div>

<style>
	.key-disabled-white {
		background-color: color-mix(in oklab, var(--color-muted) 70%, var(--color-background));
	}

	.key-disabled-black {
		background-color: color-mix(in oklab, var(--color-foreground) 82%, var(--color-background));
	}

	.key-selected::before,
	.key-highlighted::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		pointer-events: none;
	}

	.key-selected::before {
		border: 2px solid var(--color-blue-500);
	}

	.key-selected-join-left::before {
		border-left-width: 1px;
	}

	.key-selected-join-right::before {
		border-right-width: 1px;
	}

	.key-highlighted::after {
		border: 2px solid var(--color-amber-500);
	}

	.key-highlighted-join-left::after {
		border-left-width: 1px;
	}

	.key-highlighted-join-right::after {
		border-right-width: 1px;
	}

	.key-selected.key-highlighted::after {
		inset: 2px;
	}
</style>
