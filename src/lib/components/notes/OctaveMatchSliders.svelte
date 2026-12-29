<script lang="ts">
	import { untrack } from 'svelte';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import Slider from '#lib/components/NativeRangeSlider.svelte';
	import {
		PITCH_CLASS_SLIDER_NOTE_IDS,
		spelledNoteFromId,
		type SpelledNote
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import SliderBlock from './SliderBlock.svelte';

	let {
		notes = [...PITCH_CLASS_SLIDER_NOTE_IDS],
		selectableNotes,
		referenceNoteId,
		initialNoteId,
		disabled = false,
		onselect
	}: {
		notes?: readonly string[];
		selectableNotes?: readonly string[];
		referenceNoteId?: string;
		initialNoteId?: string;
		disabled?: boolean;
		onselect?: (note: SpelledNote, reference: SpelledNote) => void;
	} = $props();

	const audio = getAudioPort();

	function octaveAbove(noteId: string): string | undefined {
		const note = spelledNoteFromId(noteId);
		if (!note) return undefined;
		const accidental =
			note.accidental > 0
				? '#'.repeat(note.accidental)
				: note.accidental < 0
					? 'b'.repeat(-note.accidental)
					: '';
		return `${note.letter}${accidental}${note.octave + 1}`;
	}

	const referenceList = $derived(
		notes
			.map((noteId) => spelledNoteFromId(noteId))
			.filter((note): note is SpelledNote => note !== undefined)
	);
	const resolvedReferenceId = $derived(
		referenceNoteId ?? referenceList[0]?.id ?? PITCH_CLASS_SLIDER_NOTE_IDS[0]
	);
	const referenceIndex = $derived.by(() => {
		const index = referenceList.findIndex((note) => note.id === resolvedReferenceId);
		return index >= 0 ? index : 0;
	});
	const referenceNote = $derived(referenceList[referenceIndex]);

	const selectableIds = $derived(
		selectableNotes ?? [
			...notes,
			...notes
				.map((noteId) => octaveAbove(noteId))
				.filter((noteId): noteId is string => noteId !== undefined)
		]
	);
	const selectableList = $derived(
		selectableIds
			.map((noteId) => spelledNoteFromId(noteId))
			.filter((note): note is SpelledNote => note !== undefined)
	);
	const initialTargetIndex = untrack(() => {
		const index = initialNoteId ? selectableIds.indexOf(initialNoteId) : -1;
		return index >= 0 ? index : 0;
	});
	let targetIndex = $state(initialTargetIndex);
	const targetNote = $derived(
		selectableList[Math.min(targetIndex, Math.max(0, selectableList.length - 1))]
	);

	// The reference slider is readonly (`disabled` + `aria-readonly`); its note
	// is played through the dedicated play button beside the readout.
	function playReference() {
		if (disabled || !referenceNote) return;
		audio.playNote(referenceNote);
	}

	function handleTargetInput(event: Event) {
		if (disabled) return;
		const next = Number((event.currentTarget as HTMLInputElement).value);
		if (!Number.isInteger(next) || next < 0 || next >= selectableList.length) return;
		targetIndex = next;
		const note = selectableList[next];
		if (!note) return;
		audio.playNote(note);
		if (referenceNote) onselect?.(note, referenceNote);
	}
</script>

<div class="flex flex-col gap-4" data-testid="octave-match-sliders">
	<SliderBlock testId="octave-match-reference-block">
		{#snippet header()}
			<div class="flex flex-wrap items-start justify-between gap-3">
				<div class="flex flex-col gap-1">
					<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
						{m.notes_octave_match_reference_label()}
					</span>
					<output
						class="inline-flex min-h-8 items-center gap-2 text-2xl font-semibold tabular-nums"
						data-testid="octave-match-reference-note"
						data-note-id={referenceNote?.id ?? ''}
						data-note-index={referenceIndex}
					>
						{m.notes_pitch_slider_position({
							position: referenceIndex + 1,
							total: referenceList.length
						})}
					</output>
				</div>
				<Button
					variant="outline"
					size="sm"
					onclick={playReference}
					{disabled}
					aria-label={m.notes_octave_match_play_reference()}
					data-testid="octave-match-reference-play"
				>
					{m.notes_octave_match_play_reference()}
				</Button>
			</div>
		{/snippet}

		{#snippet slider()}
			<Slider
				value={referenceIndex}
				min={0}
				max={Math.max(0, referenceList.length - 1)}
				step="1"
				disabled
				aria-readonly="true"
				aria-label={m.notes_octave_match_reference_label()}
				data-testid="octave-match-reference-slider"
			/>
		{/snippet}

		{#snippet footer()}
			<div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
				<span>{m.notes_pitch_slider_low()}</span>
				<span>{m.notes_pitch_slider_high()}</span>
			</div>
		{/snippet}
	</SliderBlock>

	<SliderBlock testId="octave-match-target-block">
		{#snippet header()}
			<div class="flex flex-wrap items-start justify-between gap-3">
				<div class="flex flex-col gap-1">
					<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
						{m.notes_octave_match_target_label()}
					</span>
					<output
						class="inline-flex min-h-8 items-center gap-2 text-2xl font-semibold tabular-nums"
						data-testid="octave-match-target-note"
						data-note-id={targetNote?.id ?? ''}
						data-note-index={targetIndex}
					>
						{m.notes_pitch_slider_position({
							position: targetIndex + 1,
							total: selectableList.length
						})}
					</output>
				</div>
			</div>
		{/snippet}

		{#snippet slider()}
			<Slider
				value={targetIndex}
				min={0}
				max={Math.max(0, selectableList.length - 1)}
				step="1"
				{disabled}
				aria-label={m.notes_octave_match_target_label()}
				data-testid="octave-match-target-slider"
				oninput={handleTargetInput}
			/>
		{/snippet}

		{#snippet footer()}
			<div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
				<span>{m.notes_pitch_slider_low()}</span>
				<span>{m.notes_pitch_slider_high()}</span>
			</div>
		{/snippet}
	</SliderBlock>
</div>
