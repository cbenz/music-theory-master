<script lang="ts">
	import { untrack } from 'svelte';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import NoteName from '#lib/components/NoteName.svelte';
	import Slider from '#lib/components/NativeRangeSlider.svelte';
	import {
		PITCH_CLASS_SLIDER_NOTE_IDS,
		spelledNoteFromId,
		type NoteNaming
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import SliderBlock from './SliderBlock.svelte';

	let {
		notes = [...PITCH_CLASS_SLIDER_NOTE_IDS],
		initialNoteId = PITCH_CLASS_SLIDER_NOTE_IDS[0],
		showNoteNames = false,
		naming = 'letters',
		disabled = false,
		onplay
	}: {
		notes?: readonly string[];
		initialNoteId?: string;
		showNoteNames?: boolean;
		naming?: NoteNaming;
		disabled?: boolean;
		onplay?: (noteId: string) => void;
	} = $props();

	const audio = getAudioPort();
	const noteList = $derived(
		notes
			.map((noteId) => spelledNoteFromId(noteId))
			.filter((note): note is NonNullable<typeof note> => note !== undefined)
	);
	const initialIndex = untrack(() => {
		const index = notes.indexOf(initialNoteId);
		return index >= 0 ? index : 0;
	});
	let index = $state(initialIndex);
	const currentNote = $derived(noteList[Math.min(index, Math.max(0, noteList.length - 1))]);

	function handleInput(event: Event) {
		if (disabled) return;
		const next = Number((event.currentTarget as HTMLInputElement).value);
		if (!Number.isInteger(next) || next < 0 || next >= noteList.length) return;
		index = next;
		const note = noteList[next];
		if (!note) return;
		audio.playNote(note);
		onplay?.(note.id);
	}
</script>

<SliderBlock testId="pitch-class-slider-block">
	{#snippet header()}
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div class="flex flex-col gap-1">
				<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{m.notes_pitch_slider_label()}
				</span>
				<output
					class="inline-flex min-h-8 items-center gap-2 text-2xl font-semibold tabular-nums"
					data-testid="pitch-class-note"
					data-note-id={currentNote?.id ?? ''}
					data-note-index={index}
				>
					{#if showNoteNames && currentNote}
						<NoteName note={currentNote.id} {naming} />
					{:else}
						{m.notes_pitch_slider_position({ position: index + 1, total: noteList.length })}
					{/if}
				</output>
			</div>
		</div>
	{/snippet}

	{#snippet slider()}
		<Slider
			value={index}
			min={0}
			max={Math.max(0, noteList.length - 1)}
			step="1"
			{disabled}
			aria-label={m.notes_pitch_slider_label()}
			data-testid="pitch-class-slider"
			oninput={handleInput}
		/>
	{/snippet}

	{#snippet footer()}
		<div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
			<span>{m.notes_pitch_slider_low()}</span>
			<span>{m.notes_pitch_slider_high()}</span>
		</div>
	{/snippet}
</SliderBlock>
