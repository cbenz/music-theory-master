<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { getAudioPort, getClockPort, type ContinuousTone } from '#lib/audio/ports.ts';
	import {
		STRING_STOP_FRACTIONS,
		getPlayableFrequency,
		stoppedStringFrequency
	} from '#lib/domain/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import Slider from '#lib/components/NativeRangeSlider.svelte';
	import { m } from '#lib/paraglide/messages.js';

	let {
		fundamental = 220,
		stoppedFraction = 1,
		class: className = ''
	}: {
		fundamental?: number;
		stoppedFraction?: number;
		class?: string;
	} = $props();

	const audio = getAudioPort();
	const clock = getClockPort();
	let baseFrequency = $state(untrack(() => fundamental));
	let fraction = $state(untrack(() => stoppedFraction));
	let playing = $state(false);
	let canvas = $state<HTMLCanvasElement | null>(null);

	let tone: ContinuousTone | null = null;
	let frame = 0;
	let animationId = 0;

	const stoppedFrequency = $derived.by(() => {
		try {
			return stoppedStringFrequency(baseFrequency, fraction);
		} catch {
			return baseFrequency;
		}
	});
	const playable = $derived(getPlayableFrequency(stoppedFrequency));
	const activeStop = $derived(
		STRING_STOP_FRACTIONS.find(
			(stop) => Math.abs(stop.numerator / stop.denominator - fraction) < 0.001
		)?.id ?? 'custom'
	);

	function stopTone() {
		tone?.stop();
		tone = null;
		playing = false;
	}

	function startTone() {
		const frequency = getPlayableFrequency(stoppedFrequency);
		if (frequency === null) {
			stopTone();
			return;
		}
		const context = audio.getAudioContext();
		if (!context) {
			playing = false;
			return;
		}
		stopTone();
		tone = audio.startContinuousTone(context, { frequencyHz: frequency, volume: 0.12 });
		playing = true;
	}

	function updateTone() {
		if (!playing) return;
		const frequency = getPlayableFrequency(stoppedFrequency);
		if (frequency === null) {
			stopTone();
			return;
		}
		tone?.setFrequency(frequency);
	}

	function togglePlay() {
		if (playing) stopTone();
		else startTone();
	}

	function setFraction(value: number) {
		fraction = value;
		updateTone();
	}

	function draw(context: CanvasRenderingContext2D, phase: number) {
		const width = context.canvas.width;
		const height = context.canvas.height;
		context.clearRect(0, 0, width, height);
		const left = 48;
		const right = width - 48;
		const centerY = height / 2;
		const span = right - left;
		const stopX = left + span * fraction;

		context.strokeStyle = '#94a3b8';
		context.lineWidth = 2;
		context.beginPath();
		context.moveTo(left, centerY);
		context.lineTo(stopX, centerY);
		context.stroke();

		const cycles = Math.max(1, Math.round(1 / fraction));
		const amplitude = 34;
		context.strokeStyle = '#2563eb';
		context.lineWidth = 2.5;
		context.beginPath();
		const steps = 220;
		for (let step = 0; step <= steps; step += 1) {
			const t = step / steps;
			const x = left + t * span * fraction;
			const y = centerY + amplitude * Math.sin(t * Math.PI * cycles * 2) * Math.sin(phase * 3);
			if (step === 0) context.moveTo(x, y);
			else context.lineTo(x, y);
		}
		context.stroke();

		if (fraction < 0.999) {
			context.strokeStyle = '#0f172a';
			context.lineWidth = 4;
			context.beginPath();
			context.moveTo(stopX, centerY - 48);
			context.lineTo(stopX, centerY + 48);
			context.stroke();
			context.strokeStyle = 'rgba(100,116,139,0.4)';
			context.lineWidth = 2;
			context.beginPath();
			context.moveTo(stopX, centerY);
			context.lineTo(right, centerY);
			context.stroke();
		}

		context.fillStyle = '#64748b';
		context.font = '600 12px ui-sans-serif, system-ui, sans-serif';
		context.textAlign = 'left';
		context.fillText(m.sound_strings_open_label(), left, 24);
		context.textAlign = 'right';
		context.fillText(
			m.sound_strings_frequency_readout({
				frequency: Math.round(stoppedFrequency)
			}),
			right,
			24
		);
	}

	onMount(() => {
		const element = canvas;
		if (!element) return;
		const context = element.getContext('2d');
		if (!context) return;
		const loop = () => {
			frame += 1;
			draw(context, frame * 0.06);
			animationId = clock.requestAnimationFrame(loop);
		};
		animationId = clock.requestAnimationFrame(loop);
		return () => {
			clock.cancelAnimationFrame(animationId);
			stopTone();
		};
	});
</script>

<div
	class={['flex flex-col gap-4 rounded-lg border bg-secondary/20 p-4', className]}
	data-testid="string-experiment"
	data-stop-fraction={fraction}
	data-frequency={Math.round(stoppedFrequency)}
>
	<canvas
		bind:this={canvas}
		width="720"
		height="180"
		class="block h-auto w-full rounded-lg border bg-card"
		aria-label={m.sound_strings_canvas_label()}
		data-testid="string-visual"
	></canvas>

	<div class="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
		<div class="flex flex-col gap-2">
			<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
				<span class="flex items-center justify-between gap-2">
					{m.sound_strings_open_frequency()}
					<span class="text-sm font-semibold text-foreground tabular-nums">
						{Math.round(baseFrequency)} Hz
					</span>
				</span>
				<Slider
					min="80"
					max="660"
					step="1"
					bind:value={baseFrequency}
					oninput={updateTone}
					class="h-2 w-full cursor-default accent-primary"
					data-testid="string-fundamental"
					aria-label={m.sound_strings_open_frequency()}
				/>
			</label>
		</div>
		<div class="flex flex-col gap-2">
			<span class="text-xs font-medium text-muted-foreground">{m.sound_strings_stop_label()}</span>
			<div class="flex flex-wrap gap-1.5">
				{#each STRING_STOP_FRACTIONS as stop (stop.id)}
					<Button
						size="sm"
						variant={activeStop === stop.id ? 'default' : 'outline'}
						class="h-auto rounded-full px-2.5 py-1 text-xs font-medium"
						aria-pressed={activeStop === stop.id}
						data-testid={`string-stop-${stop.id}`}
						onclick={() => setFraction(stop.numerator / stop.denominator)}
					>
						{stop.ratioLabel}
					</Button>
				{/each}
			</div>
		</div>
	</div>

	<div
		class="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3 text-xs"
	>
		<p class="leading-relaxed text-muted-foreground" data-testid="string-relation">
			{#if fraction === 0.5}
				{m.sound_strings_octave_relation({
					open: Math.round(baseFrequency),
					stopped: Math.round(stoppedFrequency)
				})}
			{:else if fraction === 1}
				{m.sound_strings_open_relation({ frequency: Math.round(baseFrequency) })}
			{:else}
				{m.sound_strings_fraction_relation({
					ratio: activeStop === 'custom' ? fraction.toFixed(2) : activeStop,
					open: Math.round(baseFrequency),
					stopped: Math.round(stoppedFrequency)
				})}
			{/if}
		</p>
		<Button
			variant="outline"
			disabled={playable === null}
			data-testid="string-play"
			onclick={togglePlay}
		>
			{playing ? m.sound_lab_stop() : m.sound_lab_play()}
		</Button>
	</div>
</div>
