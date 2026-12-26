<script lang="ts">
	import { onMount } from 'svelte';
	import SoundScope from '#lib/components/SoundScope.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { getAudioPort, getClockPort } from '#lib/audio/ports.ts';
	import { normalizeRepresentationList, type Representation } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		representation = 'waveform',
		representations = undefined
	}: {
		representation?: Representation;
		representations?: readonly Representation[];
	} = $props();
	const activeViews = $derived(
		representations && representations.length > 0
			? normalizeRepresentationList(representations)
			: [representation]
	);
	const scopeView = $derived<'waveform' | 'spectrum' | 'both' | 'none'>(
		activeViews.includes('waveform') && activeViews.includes('spectrum')
			? 'both'
			: activeViews.includes('spectrum')
				? 'spectrum'
				: activeViews.includes('waveform')
					? 'waveform'
					: 'none'
	);

	const audio = getAudioPort();
	const clock = getClockPort();
	const WINDOW_MS = 1000;
	const MIN_PLAYABLE_HZ = 20;
	const MAX_PLAYABLE_HZ = 8000;

	let now = $state(clock.now());
	let times = $state<number[]>([]);
	let frequency = $derived(times.filter((time) => now - time < WINDOW_MS).length);
	let analyser = $state<AnalyserNode | null>(null);
	let playing = $state(false);

	let animationFrame: number | undefined;
	let stopTimer: number | undefined;

	onMount(() => {
		const loop = (frameTime: number) => {
			now = frameTime;
			times = times.filter((time) => frameTime - time < WINDOW_MS);
			animationFrame = clock.requestAnimationFrame(loop);
		};
		animationFrame = clock.requestAnimationFrame(loop);

		return () => {
			if (animationFrame !== undefined) clock.cancelAnimationFrame(animationFrame);
			if (stopTimer !== undefined) clock.clearTimeout(stopTimer);
			analyser?.disconnect();
			analyser = null;
		};
	});

	function ensureAnalyser(): AudioContext | null {
		const context = audio.getAudioContext();
		if (!context) return null;
		if (!analyser) {
			const node = context.createAnalyser();
			node.fftSize = 2048;
			node.smoothingTimeConstant = 0.7;
			node.connect(context.destination);
			analyser = node;
		}
		return context;
	}

	function playTone(hz: number) {
		try {
			const context = ensureAnalyser();
			if (!context || !analyser) return;
			if (context.state === 'suspended') void context.resume();

			const start = context.currentTime;
			const duration = 0.25;
			audio.scheduleOscillatorTone(context, {
				frequencyHz: Math.min(MAX_PLAYABLE_HZ, Math.max(MIN_PLAYABLE_HZ, hz)),
				start,
				duration,
				volume: 0.16,
				waveform: 'sine'
			});
			playing = true;
			if (stopTimer !== undefined) clock.clearTimeout(stopTimer);
			stopTimer = clock.setTimeout(
				() => {
					playing = false;
				},
				duration * 1000 + 60
			);
		} catch {
			// Audio feedback is best effort; tapping and display still work without it.
		}
	}

	function tap() {
		const at = clock.now();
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

	{#if scopeView !== 'none'}
		<div data-testid="impulse-tapper-views" data-views={scopeView}>
			<SoundScope {analyser} active={playing} view={scopeView} />
		</div>
	{/if}

	<p class="text-xs text-muted-foreground">{m.audio_hint()}</p>
</div>
