<script lang="ts">
	import { untrack } from 'svelte';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import PianoKeyboard from '#lib/components/representations/PianoKeyboard.svelte';
	import PianoRoll from '#lib/components/representations/PianoRoll.svelte';
	import type { RepresentationNote } from '#lib/components/representations/piano-layout.ts';
	import { spelledNotesInOctaves } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		representation,
		startOctave = 4,
		octaves = 2,
		showNoteNames = false,
		disabled = false,
		selectable = true,
		selectedId = null,
		onplay
	}: {
		representation: 'keyboard' | 'piano-roll';
		startOctave?: number;
		octaves?: number;
		showNoteNames?: boolean;
		disabled?: boolean;
		selectable?: boolean;
		selectedId?: string | null;
		onplay?: (noteId: string) => void;
	} = $props();

	const audio = getAudioPort();
	const octaveCount = $derived(Math.max(1, Math.trunc(octaves)));
	const firstOctave = $derived(Math.trunc(startOctave));
	const notes = $derived(spelledNotesInOctaves(firstOctave, octaveCount));
	let localSelectedId = $state<string | null>(untrack(() => selectedId));
	const activeSelectedId = $derived(selectedId ?? localSelectedId);
	const selectedIds = $derived(activeSelectedId ? [activeSelectedId] : []);
	const testId = $derived(representation === 'keyboard' ? 'keyboard-block' : 'piano-roll-block');
	const label = $derived(
		representation === 'keyboard'
			? m.notes_keyboard_block_label()
			: m.notes_piano_roll_block_label()
	);
	const hint = $derived(
		representation === 'keyboard' ? m.notes_keyboard_block_hint() : m.notes_piano_roll_block_hint()
	);

	function select(note: RepresentationNote) {
		if (disabled || !selectable) return;
		localSelectedId = note.id;
		audio.playNote(note);
		onplay?.(note.id);
	}
</script>

<div
	class={['flex flex-col gap-2', disabled ? 'opacity-60' : '']}
	data-testid={testId}
	data-start-octave={firstOctave}
	data-octaves={octaveCount}
	data-show-note-names={showNoteNames ? 'true' : 'false'}
	data-selectable={selectable ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
>
	<div class="flex flex-wrap items-center justify-between gap-2">
		<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
			{label}
		</span>
	</div>
	{#if representation === 'keyboard'}
		<PianoKeyboard
			{notes}
			{selectedIds}
			{disabled}
			{selectable}
			editable={false}
			{showNoteNames}
			allowAllKeys
			dragSelect
			testIdPrefix="keyboard-block-key"
			containerTestId="keyboard-block-keyboard"
			onNoteSelect={select}
		/>
	{:else}
		<PianoRoll
			{notes}
			{selectedIds}
			{disabled}
			{selectable}
			editable={false}
			{showNoteNames}
			testIdPrefix="piano-roll-block-cell"
			containerTestId="piano-roll-block-roll"
			onNoteSelect={select}
		/>
	{/if}
	<p class="text-[11px] text-muted-foreground">{hint}</p>
</div>
