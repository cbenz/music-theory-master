<script lang="ts">
	import { untrack } from 'svelte';
	import { getSharedAudioContext } from '#lib/audio/note-player.ts';
	import {
		HEARING_MAX_HZ,
		HEARING_MIN_HZ,
		classifyFrequency,
		createSeparateClickPlan,
		getPlayableFrequency
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		frequency = 440,
		showControls = true,
		class: className = ''
	}: {
		frequency?: number;
		showControls?: boolean;
		class?: string;
	} = $props();

	const DISPLAY_MIN = 10;
	const DISPLAY_MAX = 30000;
	let currentFrequency = $state(untrack(() => frequency));
	let playing = $state(false);
	let audioContext: AudioContext | null = null;
	let oscillator: OscillatorNode | null = null;
	let gainNode: GainNode | null = null;

	const region = $derived(classifyFrequency(currentFrequency));
	const audible = $derived(region === 'audible');
	const position = $derived(
		Math.min(
			100,
			Math.max(
				0,
				(Math.log(currentFrequency / DISPLAY_MIN) / Math.log(DISPLAY_MAX / DISPLAY_MIN)) * 100
			)
		)
	);
	const infrasoundEnd = $derived(
		(Math.log(HEARING_MIN_HZ / DISPLAY_MIN) / Math.log(DISPLAY_MAX / DISPLAY_MIN)) * 100
	);
	const audibleWidth = $derived(
		(Math.log(HEARING_MAX_HZ / HEARING_MIN_HZ) / Math.log(DISPLAY_MAX / DISPLAY_MIN)) * 100
	);

	function regionLabel(): string {
		if (region === 'infrasound') return m.sound_hearing_infrasound();
		if (region === 'ultrasound') return m.sound_hearing_ultrasound();
		return m.sound_hearing_audible();
	}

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
		const playable = getPlayableFrequency(currentFrequency);
		if (playable === null) {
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
			nextOscillator.frequency.value = playable;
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
		const playable = getPlayableFrequency(currentFrequency);
		if (playable === null) {
			if (playing) stopTone();
			return;
		}
		if (oscillator && audioContext) {
			oscillator.frequency.setTargetAtTime(playable, audioContext.currentTime, 0.02);
		}
	}

	function togglePlay() {
		if (playing) stopTone();
		else startTone();
	}

	function playClicks() {
		const context = getSharedAudioContext();
		if (!context) return;
		if (context.state === 'suspended') void context.resume();
		const plan = createSeparateClickPlan(4, 120);
		try {
			const start = context.currentTime + 0.03;
			for (const click of plan) {
				const clickOscillator = context.createOscillator();
				const clickGain = context.createGain();
				clickOscillator.type = 'square';
				clickOscillator.frequency.value = click.frequencyHz;
				const at = start + click.atMs / 1000;
				clickGain.gain.setValueAtTime(0.0001, at);
				clickGain.gain.linearRampToValueAtTime(0.12, at + 0.002);
				clickGain.gain.linearRampToValueAtTime(0.0001, at + click.durationMs / 1000);
				clickOscillator.connect(clickGain);
				clickGain.connect(context.destination);
				clickOscillator.start(at);
				clickOscillator.stop(at + click.durationMs / 1000 + 0.02);
				clickOscillator.onended = () => {
					clickOscillator.disconnect();
					clickGain.disconnect();
				};
			}
		} catch {
			// Audio is best effort.
		}
	}

	$effect(() => {
		return () => stopTone();
	});
</script>

<div
	class={['flex flex-col gap-3 rounded-lg border bg-secondary/20 p-4', className]}
	data-testid="hearing-range"
	data-region={region}
	data-audible={audible ? 'true' : 'false'}
>
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div>
			<p class="text-xs font-medium text-muted-foreground">{m.sound_hearing_frequency_label()}</p>
			<output
				class="text-2xl font-semibold tabular-nums"
				data-testid="hearing-range-frequency-value"
			>
				{Math.round(currentFrequency)} Hz
			</output>
		</div>
		<span
			class={[
				'rounded-full border px-2.5 py-1 text-xs font-semibold',
				region === 'audible'
					? 'border-sky-300 bg-sky-100 text-sky-900'
					: region === 'infrasound'
						? 'border-amber-300 bg-amber-100 text-amber-900'
						: 'border-violet-300 bg-violet-100 text-violet-900'
			]}
			data-testid="hearing-range-region"
		>
			{regionLabel()}
		</span>
	</div>

	<div class="flex flex-col gap-1.5">
		<div
			class="relative h-4 w-full overflow-hidden rounded-full border bg-muted"
			role="img"
			aria-label={m.sound_hearing_scale_label({
				frequency: Math.round(currentFrequency),
				region: regionLabel()
			})}
		>
			<div
				class="absolute inset-y-0 left-0 bg-amber-200/80 dark:bg-amber-900/60"
				style:width={`${infrasoundEnd}%`}
			></div>
			<div
				class="absolute inset-y-0 bg-sky-200/80 dark:bg-sky-900/60"
				style:left={`${infrasoundEnd}%`}
				style:width={`${audibleWidth}%`}
			></div>
			<div
				class="absolute inset-y-0 right-0 bg-violet-200/80 dark:bg-violet-900/60"
				style:width={`${100 - infrasoundEnd - audibleWidth}%`}
			></div>
			<div
				class="absolute top-0 bottom-0 w-0.5 -translate-x-1/2 bg-primary"
				style:left={`${position}%`}
				data-testid="hearing-range-marker"
			></div>
		</div>
		<div class="flex justify-between gap-2 text-[10px] leading-tight text-muted-foreground">
			<span>{m.sound_hearing_scale_infrasound()}</span>
			<span class="text-center">{m.sound_hearing_scale_audible()}</span>
			<span class="text-right">{m.sound_hearing_scale_ultrasound()}</span>
		</div>
	</div>

	{#if showControls}
		<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
			{m.sound_hearing_slider_label()}
			<input
				type="range"
				min={DISPLAY_MIN}
				max={DISPLAY_MAX}
				step="1"
				bind:value={currentFrequency}
				oninput={updateTone}
				class="h-2 w-full cursor-default accent-primary"
				data-testid="hearing-range-slider"
				aria-label={m.sound_hearing_slider_label()}
			/>
		</label>
	{/if}

	<div class="flex flex-wrap items-center gap-2">
		<button
			type="button"
			class="rounded-md border bg-card px-4 py-2 text-sm font-medium transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-50"
			disabled={!audible}
			data-testid="hearing-range-play"
			onclick={togglePlay}
		>
			{playing ? m.sound_lab_stop() : m.sound_hearing_play()}
		</button>
		{#if region === 'infrasound'}
			<button
				type="button"
				class="rounded-md border bg-card px-3 py-2 text-xs font-medium transition-colors hover:bg-accent"
				data-testid="hearing-range-clicks"
				onclick={playClicks}
			>
				{m.sound_properties_separate_clicks()}
			</button>
		{/if}
	</div>

	<p class="text-xs leading-relaxed text-muted-foreground" data-testid="hearing-range-message">
		{#if region === 'infrasound'}
			{m.sound_hearing_infrasound_message()}
		{:else if region === 'ultrasound'}
			{m.sound_hearing_ultrasound_message()}
		{:else}
			{m.sound_hearing_audible_message()}
		{/if}
	</p>
</div>
