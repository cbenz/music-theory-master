<script lang="ts">
	import NoteName from '#lib/components/NoteName.svelte';
	import { untrack } from 'svelte';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		NUANCE_IDS,
		amplitudeForNuance,
		clampAmplitude,
		nearestNuanceForAmplitude,
		noteFrequencyHz,
		type NoteNaming
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		initialAmplitude = 0.58,
		noteId = 'A4',
		naming = 'letters'
	}: {
		initialAmplitude?: number;
		noteId?: string;
		naming?: NoteNaming;
	} = $props();

	const audio = getAudioPort();
	let amplitudePercent = $state(untrack(() => Math.round(clampAmplitude(initialAmplitude) * 100)));
	const amplitude = $derived(amplitudePercent / 100);
	const nuance = $derived(nearestNuanceForAmplitude(amplitude));
	const frequency = $derived(noteFrequencyHz(noteId) ?? 440);

	function selectNuance(id: (typeof NUANCE_IDS)[number]) {
		const value = amplitudeForNuance(id);
		if (value !== undefined) amplitudePercent = Math.round(value * 100);
	}

	function play() {
		audio.playFrequencyHz(frequency, { volume: Math.max(0.01, amplitude * 0.4) });
	}
</script>

<div
	class="flex flex-col gap-4 rounded-lg border bg-secondary/30 p-4"
	data-testid="volume-nuances-block"
>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-1 flex-col gap-1">
			<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
				{m.notes_amplitude_label()}
			</span>
			<div class="flex flex-wrap items-baseline gap-2">
				<output class="text-3xl font-semibold tabular-nums" data-testid="volume-amplitude">
					{amplitudePercent} %
				</output>
				<span
					class="rounded-full border bg-card px-2.5 py-0.5 text-sm font-semibold"
					data-testid="nuance-label"
				>
					{nuance}
				</span>
				<span class="text-sm text-muted-foreground"><NoteName note={noteId} {naming} /></span>
			</div>
		</div>
		<Button variant="outline" size="sm" onclick={play} data-testid="volume-play">
			{m.notes_play_volume()}
		</Button>
	</div>

	<input
		type="range"
		min="0"
		max="100"
		step="1"
		bind:value={amplitudePercent}
		class="h-2 w-full cursor-default accent-primary"
		aria-label={m.notes_amplitude_label()}
		data-testid="volume-nuances-slider"
	/>

	<div class="flex flex-wrap gap-1.5" role="group" aria-label={m.notes_nuance_label()}>
		{#each NUANCE_IDS as id (id)}
			<button
				type="button"
				aria-pressed={nuance === id}
				data-testid={`nuance-button-${id}`}
				onclick={() => selectNuance(id)}
				class={[
					'min-w-10 cursor-default rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
					nuance === id
						? 'border-primary bg-accent text-foreground'
						: 'border-border bg-card text-foreground hover:bg-accent/60'
				]}
			>
				{id}
			</button>
		{/each}
	</div>
</div>
