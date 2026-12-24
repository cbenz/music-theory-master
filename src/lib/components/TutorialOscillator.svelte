<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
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

	let audioContext: AudioContext | null = null;
	let oscillator: OscillatorNode | null = null;
	let gainNode: GainNode | null = null;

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

	function start() {
		try {
			const context = getAudioContext();
			if (context.state === 'suspended') void context.resume();
			stopVoice();

			const nextOscillator = context.createOscillator();
			const nextGain = context.createGain();
			nextOscillator.type = 'sine';
			nextOscillator.frequency.value = currentFrequency;

			const startTime = context.currentTime;
			nextGain.gain.setValueAtTime(0.0001, startTime);
			nextGain.gain.exponentialRampToValueAtTime(0.14, startTime + 0.02);

			nextOscillator.connect(nextGain);
			nextGain.connect(context.destination);
			nextOscillator.start(startTime);

			oscillator = nextOscillator;
			gainNode = nextGain;
			playing = true;
		} catch {
			playing = false;
		}
	}

	function stopVoice() {
		const context = audioContext;
		const currentOscillator = oscillator;
		const currentGain = gainNode;
		oscillator = null;
		gainNode = null;
		if (!context || !currentOscillator || !currentGain) return;
		try {
			const now = context.currentTime;
			currentGain.gain.cancelScheduledValues(now);
			currentGain.gain.setValueAtTime(Math.max(0.0001, currentGain.gain.value), now);
			currentGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
			currentOscillator.stop(now + 0.05);
			currentOscillator.onended = () => {
				currentOscillator.disconnect();
				currentGain.disconnect();
			};
		} catch {
			currentOscillator.disconnect();
			currentGain.disconnect();
		}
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
		if (oscillator && audioContext) {
			oscillator.frequency.setTargetAtTime(currentFrequency, audioContext.currentTime, 0.01);
		}
	}

	onMount(() => {
		return () => {
			stopVoice();
			if (audioContext) {
				void audioContext.close();
				audioContext = null;
			}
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
