<script lang="ts">
	import { untrack } from 'svelte';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import PianoKeyboard from '#lib/components/representations/PianoKeyboard.svelte';
	import type { RepresentationNote } from '#lib/components/representations/piano-layout.ts';
	import { spelledNoteFromId, type SpelledNote } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	const CHROMATIC_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

	let {
		startOctave = 4,
		octaves = 2,
		showNoteNames = false,
		disabled = false,
		selectable = true,
		selectedId = null,
		onplay,
		onselect
	}: {
		startOctave?: number;
		octaves?: number;
		showNoteNames?: boolean;
		disabled?: boolean;
		selectable?: boolean;
		selectedId?: string | null;
		onplay?: (noteId: string) => void;
		onselect?: (note: RepresentationNote) => void;
	} = $props();

	const audio = getAudioPort();
	const octaveCount = $derived(Math.max(1, Math.trunc(octaves)));
	const firstOctave = $derived(Math.trunc(startOctave));
	const notes = $derived.by((): SpelledNote[] => {
		const result: SpelledNote[] = [];
		for (let offset = 0; offset < octaveCount; offset += 1) {
			for (const name of CHROMATIC_NAMES) {
				const note = spelledNoteFromId(`${name}${firstOctave + offset}`);
				if (note) result.push(note);
			}
		}
		return result;
	});
	let localSelectedId = $state<string | null>(untrack(() => selectedId));
	const activeSelectedId = $derived(selectedId ?? localSelectedId);
	const selectedIds = $derived(activeSelectedId ? [activeSelectedId] : []);

	function select(note: RepresentationNote) {
		if (disabled || !selectable) return;
		localSelectedId = note.id;
		audio.playNote(note);
		onplay?.(note.id);
		onselect?.(note);
	}
</script>

<div
	class={['flex flex-col gap-2', disabled ? 'opacity-60' : '']}
	data-testid="keyboard-playground"
	data-start-octave={firstOctave}
	data-octaves={octaveCount}
	data-show-note-names={showNoteNames ? 'true' : 'false'}
	data-selectable={selectable ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
>
	<div class="flex flex-wrap items-center justify-between gap-2">
		<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
			{m.notes_keyboard_playground_label()}
		</span>
	</div>
	<PianoKeyboard
		{notes}
		{selectedIds}
		{disabled}
		{selectable}
		editable={false}
		{showNoteNames}
		allowAllKeys
		dragSelect
		testIdPrefix="keyboard-playground-key"
		containerTestId="keyboard-playground-keyboard"
		onNoteSelect={select}
	/>
	<p class="text-[11px] text-muted-foreground">{m.notes_keyboard_playground_hint()}</p>
</div>
