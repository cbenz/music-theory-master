<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { getAudioPort, getClockPort } from '#lib/audio/ports.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { clampNoteLengthSeconds, isLongNoteDuration } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		minSeconds = 0.1,
		maxSeconds = 4,
		initialSeconds = 1
	}: {
		minSeconds?: number;
		maxSeconds?: number;
		initialSeconds?: number;
	} = $props();

	const audio = getAudioPort();
	const clock = getClockPort();
	const min = $derived(Math.min(minSeconds, maxSeconds));
	const max = $derived(Math.max(minSeconds, maxSeconds));
	let seconds = $state(untrack(() => clampNoteLengthSeconds(initialSeconds)));
	const isLong = $derived(isLongNoteDuration(seconds));
	let playing = $state(false);
	let timer: number | undefined;

	function play() {
		if (timer !== undefined) clock.clearTimeout(timer);
		playing = true;
		audio.playFrequencyHz(440, { duration: seconds });
		timer = clock.setTimeout(() => (playing = false), seconds * 1000 + 100);
	}

	onDestroy(() => {
		if (timer !== undefined) clock.clearTimeout(timer);
	});
</script>

<div
	class="flex flex-col gap-4 rounded-lg border bg-secondary/30 p-4"
	data-testid="note-length-slider-block"
>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-1 flex-col gap-1">
			<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
				{m.notes_length_seconds_label()}
			</span>
			<div class="flex flex-wrap items-baseline gap-2">
				<output class="text-3xl font-semibold tabular-nums" data-testid="note-length-seconds">
					{seconds.toFixed(1)} s
				</output>
				<span
					class={[
						'rounded-full border px-2.5 py-0.5 text-xs font-semibold',
						isLong
							? 'border-primary/40 bg-accent text-foreground'
							: 'border-border bg-card text-muted-foreground'
					]}
					data-testid="note-length-category"
				>
					{isLong ? m.notes_length_long() : m.notes_length_short()}
				</span>
			</div>
		</div>
		<Button
			variant={playing ? 'secondary' : 'outline'}
			size="sm"
			onclick={play}
			data-testid="note-length-play"
		>
			{m.notes_play()}
		</Button>
	</div>

	<input
		type="range"
		{min}
		{max}
		step="0.1"
		bind:value={seconds}
		class="h-2 w-full cursor-default accent-primary"
		aria-label={m.notes_length_seconds_label()}
		data-testid="note-length-slider"
	/>

	<div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
		<span class="inline-flex items-center gap-1">
			<span class="inline-block h-1.5 w-3 rounded-full bg-muted-foreground/50" aria-hidden="true"
			></span>
			{m.notes_length_short()}
		</span>
		<span class="inline-flex items-center gap-1">
			{m.notes_length_long()}
			<span class="inline-block h-1.5 w-10 rounded-full bg-primary/70" aria-hidden="true"></span>
		</span>
	</div>
</div>
