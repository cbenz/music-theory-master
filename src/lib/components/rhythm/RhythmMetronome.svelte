<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { RHYTHM_TEMPO_MAX, RHYTHM_TEMPO_MIN } from '#lib/domain/index.ts';
	import { getAudioPort, getClockPort } from '#lib/audio/ports.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		tempo = 60,
		minTempo = 40,
		maxTempo = 200,
		beats = 4,
		testId = 'rhythm-metronome',
		oninteract
	}: {
		tempo?: number;
		minTempo?: number;
		maxTempo?: number;
		beats?: number;
		testId?: string;
		oninteract?: () => void;
	} = $props();

	const audio = getAudioPort();
	const clock = getClockPort();
	const min = $derived(Math.max(RHYTHM_TEMPO_MIN, Math.min(minTempo, maxTempo)));
	const max = $derived(Math.min(RHYTHM_TEMPO_MAX, Math.max(minTempo, maxTempo)));
	const beatCount = $derived(Math.max(1, Math.min(16, Math.round(beats))));
	let bpm = $state(
		untrack(() => {
			const low = Math.max(RHYTHM_TEMPO_MIN, Math.min(minTempo, maxTempo));
			const high = Math.min(RHYTHM_TEMPO_MAX, Math.max(minTempo, maxTempo));
			return Math.min(high, Math.max(low, tempo));
		})
	);
	let playing = $state(false);
	let beat = $state(0);
	let pulseKey = $state(0);
	let timeoutId: number | null = null;

	const secondsPerBeat = $derived(60 / bpm);
	const beatIndexes = $derived(Array.from({ length: beatCount }, (_, index) => index));

	function clearTimer() {
		if (timeoutId !== null) clock.clearTimeout(timeoutId);
		timeoutId = null;
	}

	function scheduleNext() {
		clearTimer();
		if (!playing) return;
		timeoutId = clock.setTimeout(
			() => {
				if (!playing) return;
				beat = (beat + 1) % beatCount;
				pulseKey += 1;
				audio.playMetronomeClick(beat === 0);
				scheduleNext();
			},
			(60 / bpm) * 1000
		);
	}

	function start() {
		playing = true;
		beat = 0;
		pulseKey += 1;
		oninteract?.();
		audio.playMetronomeClick(true);
		scheduleNext();
	}

	function stop() {
		clearTimer();
		playing = false;
		beat = 0;
	}

	function toggle() {
		if (playing) stop();
		else start();
	}

	function handleTempoInput(event: Event & { currentTarget: HTMLInputElement }) {
		bpm = Math.min(max, Math.max(min, Number(event.currentTarget.value)));
		oninteract?.();
		if (playing) scheduleNext();
	}

	onDestroy(() => {
		clearTimer();
	});
</script>

<div
	class="flex flex-col gap-4 rounded-lg border bg-secondary/30 p-4"
	data-testid={testId}
	data-tempo={bpm}
	data-playing={playing ? 'true' : 'false'}
>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-col gap-1">
			<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
				{m.rhythm_metronome_tempo()}
			</span>
			<div class="flex items-baseline gap-3">
				<output class="text-2xl font-semibold tabular-nums" data-testid={`${testId}-bpm`}>
					{m.rhythm_tempo_bpm({ tempo: bpm })}
				</output>
				<output
					class="text-sm font-medium text-muted-foreground tabular-nums"
					data-testid={`${testId}-seconds-per-beat`}
				>
					{m.rhythm_metronome_seconds_per_beat({ seconds: secondsPerBeat.toFixed(2) })}
				</output>
			</div>
		</div>
		<Button
			size="lg"
			variant={playing ? 'secondary' : 'default'}
			onclick={toggle}
			data-testid={`${testId}-play`}
		>
			{playing ? m.rhythm_metronome_stop() : m.rhythm_metronome_play()}
		</Button>
	</div>

	<input
		type="range"
		{min}
		{max}
		step="1"
		value={bpm}
		oninput={handleTempoInput}
		class="h-2 w-full cursor-default accent-primary"
		aria-label={m.rhythm_metronome_tempo()}
		data-testid={`${testId}-tempo`}
	/>

	<div class="flex items-center gap-4">
		<div
			class="flex h-12 w-12 items-center justify-center rounded-full border bg-card"
			aria-label={m.rhythm_metronome_pulse_label()}
			role="img"
		>
			{#key pulseKey}
				<span
					class={[
						'metronome-pulse inline-block h-6 w-6 rounded-full',
						playing ? 'bg-primary' : 'bg-muted-foreground/30'
					].join(' ')}
					data-testid={`${testId}-pulse`}
					data-beat={beat}
					data-pulse-key={pulseKey}
				></span>
			{/key}
		</div>
		<div class="min-w-0 flex-1">
			<p class="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
				{m.rhythm_metronome_timeline()}
			</p>
			<div
				class="flex flex-wrap gap-1.5"
				data-testid={`${testId}-timeline`}
				aria-label={m.rhythm_metronome_timeline()}
			>
				{#each beatIndexes as index (index)}
					<span
						class={[
							'rounded-md border px-2 py-1 text-xs tabular-nums transition-colors',
							playing && index === beat
								? 'border-primary bg-primary text-primary-foreground'
								: 'bg-card text-muted-foreground'
						].join(' ')}
						data-testid={`${testId}-marker-${index}`}
						data-active={playing && index === beat ? 'true' : 'false'}
						data-seconds={(index * secondsPerBeat).toFixed(2)}
					>
						{m.rhythm_metronome_beat_marker({
							time: (index * secondsPerBeat).toFixed(2)
						})}
					</span>
				{/each}
			</div>
		</div>
	</div>
</div>

<style>
	.metronome-pulse {
		animation: metronome-beat 0.2s ease-out;
	}

	@keyframes metronome-beat {
		from {
			transform: scale(1.35);
			opacity: 1;
		}
		to {
			transform: scale(1);
			opacity: 0.55;
		}
	}
</style>
