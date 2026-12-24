<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		getSharedAudioContext,
		startContinuousTone,
		type ContinuousTone
	} from '#lib/audio/note-player.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		frequency = 440,
		minFrequency = 100,
		maxFrequency = 1000
	}: {
		frequency?: number;
		minFrequency?: number;
		maxFrequency?: number;
	} = $props();

	const min = $derived(Math.min(minFrequency, maxFrequency));
	const max = $derived(Math.max(minFrequency, maxFrequency));
	let currentFrequency = $state(
		untrack(() =>
			Math.min(
				Math.max(minFrequency, maxFrequency),
				Math.max(Math.min(minFrequency, maxFrequency), frequency)
			)
		)
	);
	let playing = $state(false);

	let tone: ContinuousTone | null = null;

	function start() {
		const context = getSharedAudioContext();
		if (!context) return;
		stopVoice();
		tone = startContinuousTone(context, { frequencyHz: currentFrequency, volume: 0.14 });
		playing = true;
	}

	function stopVoice() {
		tone?.stop();
		tone = null;
	}

	function stop() {
		stopVoice();
		playing = false;
	}

	function toggle() {
		if (playing) stop();
		else start();
	}

	function updateFrequency() {
		tone?.setFrequency(currentFrequency);
	}

	onMount(() => {
		return () => {
			stopVoice();
		};
	});
</script>

<div class="flex flex-col gap-4 rounded-lg border bg-secondary/30 p-4">
	<div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
		<label class="flex flex-col gap-1 text-sm font-medium text-muted-foreground">
			{m.oscillator_frequency_label()}
			<span class="flex items-baseline gap-2">
				<output
					class="text-2xl font-semibold text-foreground tabular-nums"
					data-testid="oscillator-frequency"
				>
					{currentFrequency}
				</output>
				<span class="text-sm font-medium text-muted-foreground">Hz</span>
			</span>
		</label>
		<Button size="lg" variant={playing ? 'secondary' : 'default'} onclick={toggle}>
			{playing ? m.oscillator_stop() : m.oscillator_play()}
		</Button>
	</div>

	<input
		type="range"
		{min}
		{max}
		step="1"
		bind:value={currentFrequency}
		oninput={updateFrequency}
		class="h-2 w-full cursor-default accent-primary"
		aria-label={m.oscillator_frequency_label()}
	/>

	<p class="text-xs text-muted-foreground">{m.oscillator_hint()}</p>
</div>
