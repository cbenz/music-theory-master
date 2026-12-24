<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { getSharedAudioContext } from '#lib/audio/note-player.ts';
	import {
		STRING_STOP_FRACTIONS,
		getPlayableFrequency,
		stoppedStringFrequency
	} from '#lib/domain/index.ts';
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

	let baseFrequency = $state(untrack(() => fundamental));
	let fraction = $state(untrack(() => stoppedFraction));
	let playing = $state(false);
	let canvas = $state<HTMLCanvasElement | null>(null);

	let audioContext: AudioContext | null = null;
	let oscillator: OscillatorNode | null = null;
	let gainNode: GainNode | null = null;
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
		if (oscillator) {
			try {
				oscillator.stop();
				oscillator.disconnect();
			} catch {
				// already stopped
			}
			oscillator = null;
		}
		if (gainNode) {
			try {
				gainNode.disconnect();
			} catch {
				// already disconnected
			}
			gainNode = null;
		}
		playing = false;
	}

	function startTone() {
		const frequency = getPlayableFrequency(stoppedFrequency);
		if (frequency === null) {
			stopTone();
			return;
		}
		const context = getSharedAudioContext();
		if (!context) {
			playing = false;
			return;
		}
		audioContext = context;
		if (context.state === 'suspended') void context.resume();
		stopTone();
		try {
			const nextOscillator = context.createOscillator();
			const nextGain = context.createGain();
			nextOscillator.type = 'sine';
			nextOscillator.frequency.value = frequency;
			nextGain.gain.value = 0.12;
			nextOscillator.connect(nextGain);
			nextGain.connect(context.destination);
			nextOscillator.start();
			oscillator = nextOscillator;
			gainNode = nextGain;
			playing = true;
		} catch {
			playing = false;
		}
	}

	function updateTone() {
		if (!playing || !audioContext || !oscillator) return;
		const frequency = getPlayableFrequency(stoppedFrequency);
		if (frequency === null) {
			stopTone();
			return;
		}
		oscillator.frequency.setTargetAtTime(frequency, audioContext.currentTime, 0.02);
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
			animationId = requestAnimationFrame(loop);
		};
		animationId = requestAnimationFrame(loop);
		return () => {
			cancelAnimationFrame(animationId);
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
				<input
					type="range"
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
					<button
						type="button"
						class={[
							'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
							activeStop === stop.id
								? 'border-primary bg-primary text-primary-foreground'
								: 'bg-card hover:bg-accent'
						]}
						aria-pressed={activeStop === stop.id}
						data-testid={`string-stop-${stop.id}`}
						onclick={() => setFraction(stop.numerator / stop.denominator)}
					>
						{stop.ratioLabel}
					</button>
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
		<button
			type="button"
			class="rounded-md border bg-card px-4 py-2 text-sm font-medium transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-50"
			disabled={playable === null}
			data-testid="string-play"
			onclick={togglePlay}
		>
			{playing ? m.sound_lab_stop() : m.sound_lab_play()}
		</button>
	</div>
</div>
