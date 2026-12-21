<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { Representation } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let { representation = 'waveform' }: { representation?: Representation } = $props();

	const WINDOW_MS = 1000;
	const MIN_PLAYABLE_HZ = 20;
	const MAX_PLAYABLE_HZ = 8000;

	let now = $state(performance.now());
	let times = $state<number[]>([]);
	let frequency = $derived(times.filter((time) => now - time < WINDOW_MS).length);
	let ticksRatio = $derived(
		times.map((time) => Math.min(100, Math.max(0, ((now - time) / WINDOW_MS) * 100)))
	);

	let audioContext: AudioContext | null = null;
	let animationFrame: number | undefined;

	onMount(() => {
		const loop = (frameTime: number) => {
			now = frameTime;
			times = times.filter((time) => frameTime - time < WINDOW_MS);
			animationFrame = requestAnimationFrame(loop);
		};
		animationFrame = requestAnimationFrame(loop);

		return () => {
			if (animationFrame !== undefined) cancelAnimationFrame(animationFrame);
			if (audioContext) {
				void audioContext.close();
				audioContext = null;
			}
		};
	});

	function getAudioContext(): AudioContext {
		if (!audioContext) {
			const AudioContextConstructor =
				window.AudioContext ??
				(window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
			if (!AudioContextConstructor) throw new Error('Web Audio is not available');
			audioContext = new AudioContextConstructor();
		}
		return audioContext;
	}

	function playTone(hz: number) {
		try {
			const context = getAudioContext();
			if (context.state === 'suspended') void context.resume();

			const oscillator = context.createOscillator();
			const gain = context.createGain();
			oscillator.type = 'sine';
			oscillator.frequency.value = Math.min(MAX_PLAYABLE_HZ, Math.max(MIN_PLAYABLE_HZ, hz));

			const start = context.currentTime;
			const duration = 0.2;
			gain.gain.setValueAtTime(0.0001, start);
			gain.gain.exponentialRampToValueAtTime(0.16, start + 0.01);
			gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

			oscillator.connect(gain);
			gain.connect(context.destination);
			oscillator.start(start);
			oscillator.stop(start + duration + 0.02);
			oscillator.onended = () => {
				oscillator.disconnect();
				gain.disconnect();
			};
		} catch {
			// Audio feedback is best effort; tapping and display still work without it.
		}
	}

	function tap() {
		const at = performance.now();
		const nextTimes = [...times, at].filter((time) => at - time < WINDOW_MS);
		times = nextTimes;
		now = at;
		playTone(nextTimes.length);
	}
</script>

<div class="flex flex-col gap-6">
	<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
		<div class="flex flex-col gap-1">
			<span class="text-sm font-medium text-muted-foreground">{m.frequency_label()}</span>
			<div class="flex items-baseline gap-2">
				<output
					class="text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl"
					aria-live="off"
					data-testid="frequency-value"
				>
					{frequency}
				</output>
				<span class="text-lg font-medium text-muted-foreground">{m.frequency_unit()}</span>
			</div>
		</div>

		<Button
			size="lg"
			class="h-16 min-w-40 rounded-full px-8 text-base shadow-md active:scale-[0.98]"
			onclick={tap}
		>
			{m.tap_button()}
		</Button>
	</div>

	{#if representation !== 'audio'}
		<div class="flex flex-col gap-2">
			<div class="flex items-center justify-between text-xs text-muted-foreground">
				<span>{m.ticks_label()}</span>
				<span>{m.tap_button_hint()}</span>
			</div>
			<svg
				class="h-12 w-full rounded-lg border bg-secondary/40 px-2 text-primary"
				viewBox="0 0 100 10"
				preserveAspectRatio="none"
				role="img"
				aria-label={m.ticks_label()}
			>
				<line
					x1="0"
					y1="5"
					x2="100"
					y2="5"
					class="stroke-current opacity-20"
					vector-effect="non-scaling-stroke"
				/>
				{#each ticksRatio as x, index (index)}
					<line
						x1={x}
						y1="1.5"
						x2={x}
						y2="8.5"
						class="stroke-current"
						stroke-width="2"
						vector-effect="non-scaling-stroke"
					/>
				{/each}
			</svg>
		</div>
	{/if}

	<p class="text-xs text-muted-foreground">{m.audio_hint()}</p>
</div>
