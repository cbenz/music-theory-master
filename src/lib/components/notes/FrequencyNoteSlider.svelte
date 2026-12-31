<script lang="ts">
	import NoteName from '#lib/components/NoteName.svelte';
	import { untrack } from 'svelte';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import Slider from '#lib/components/NativeRangeSlider.svelte';
	import {
		clampFrequencyToRange,
		formatFrequencyHz,
		formatNoteName,
		nearestNoteForFrequency,
		type NoteNaming
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import SliderBlock from './SliderBlock.svelte';

	let {
		minFrequency = 110,
		maxFrequency = 880,
		initialFrequency = 440,
		snapped: initialSnapped = true,
		naming = 'letters'
	}: {
		minFrequency?: number;
		maxFrequency?: number;
		initialFrequency?: number;
		snapped?: boolean;
		naming?: NoteNaming;
	} = $props();

	const min = $derived(Math.min(minFrequency, maxFrequency));
	const max = $derived(Math.max(minFrequency, maxFrequency));
	const audio = getAudioPort();
	let rawFrequency = $state(
		untrack(() =>
			clampFrequencyToRange(
				initialFrequency,
				Math.min(minFrequency, maxFrequency),
				Math.max(minFrequency, maxFrequency)
			)
		)
	);
	let snapped = $state(untrack(() => initialSnapped));

	const match = $derived(nearestNoteForFrequency(rawFrequency));
	const effectiveFrequency = $derived(snapped && match ? match.snappedFrequencyHz : rawFrequency);
	const noteLabel = $derived(match ? formatNoteName(match.note.id, naming) : '');

	function toggleSnapping() {
		snapped = !snapped;
		if (snapped && match) {
			rawFrequency = Math.round(match.snappedFrequencyHz);
		}
	}

	function play() {
		audio.playFrequencyHz(effectiveFrequency);
	}

	function handleSliderInput(event: Event) {
		rawFrequency = Number((event.currentTarget as HTMLInputElement).value);
	}
</script>

<SliderBlock testId="frequency-note-slider-block">
	{#snippet header()}
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div class="flex flex-col gap-1">
				<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{m.notes_frequency_note_hz_label()}
				</span>
				<div class="flex flex-wrap items-baseline gap-2">
					<output class="text-3xl font-semibold tabular-nums" data-testid="frequency-note-hz">
						{formatFrequencyHz(effectiveFrequency)} Hz
					</output>
					<span
						class="rounded-full border bg-card px-2.5 py-0.5 text-sm font-semibold"
						data-testid="frequency-note-name"
					>
						{#if match}<NoteName note={match.note.id} {naming} />{/if}
					</span>
				</div>
			</div>
			<div class="flex flex-wrap items-center gap-2">
				<label for="frequency-note-snap-switch" class="flex items-center gap-2 text-sm font-medium">
					<Switch
						id="frequency-note-snap-switch"
						checked={snapped}
						onCheckedChange={(checked: boolean) => {
							if (checked !== snapped) toggleSnapping();
						}}
						data-testid="frequency-note-snap-toggle"
					/>
					<span>{m.notes_snap_toggle()}</span>
				</label>
				<Button variant="outline" size="sm" onclick={play} data-testid="frequency-note-play">
					{m.notes_play()}
				</Button>
			</div>
		</div>
	{/snippet}

	{#snippet slider()}
		<Slider
			value={rawFrequency}
			{min}
			{max}
			step="1"
			aria-label={m.notes_frequency_note_hz_label()}
			data-testid="frequency-note-slider"
			oninput={handleSliderInput}
		/>
	{/snippet}

	{#snippet footer()}
		<div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
			<span>{min} Hz</span>
			<span data-testid="frequency-note-reference">{m.notes_frequency_reference()}</span>
			<span>{max} Hz</span>
		</div>

		{#if !snapped && match}
			<p class="text-xs text-muted-foreground" data-testid="frequency-note-offset">
				{m.notes_frequency_note_offset({
					cents: Math.round(match.cents),
					note: noteLabel
				})}
			</p>
		{:else if snapped}
			<p class="text-xs text-muted-foreground" data-testid="frequency-note-snapped">
				{m.notes_frequency_note_name_label()} : {#if match}<NoteName
						note={match.note.id}
						{naming}
					/>{/if}
			</p>
		{/if}
	{/snippet}
</SliderBlock>
