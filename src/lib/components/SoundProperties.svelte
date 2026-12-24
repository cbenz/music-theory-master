<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { getSharedAudioContext } from '#lib/audio/note-player.ts';
	import {
		HEARING_MAX_HZ,
		HEARING_MIN_HZ,
		classifyFrequency,
		createSeparateClickPlan,
		getPlayableFrequency,
		waveformSample,
		type AcousticWaveform
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		frequency = 440,
		amplitude = 0.5,
		waveform = 'sine',
		showControls = true,
		class: className = ''
	}: {
		frequency?: number;
		amplitude?: number;
		waveform?: AcousticWaveform;
		showControls?: boolean;
		class?: string;
	} = $props();

	let currentFrequency = $state(untrack(() => frequency));
	let currentAmplitude = $state(untrack(() => amplitude));
	let currentWaveform = $state<AcousticWaveform>(untrack(() => waveform));
	let playing = $state(false);
	let canvas = $state<HTMLCanvasElement | null>(null);

	let audioContext: AudioContext | null = null;
	let oscillator: OscillatorNode | null = null;
	let gainNode: GainNode | null = null;
	let frame = 0;
	let animationId = 0;

	const region = $derived(classifyFrequency(currentFrequency));
	const audible = $derived(region === 'audible');
	const playableFrequency = $derived(getPlayableFrequency(currentFrequency));

	const presets = [
		{ value: 10, key: 'sound_properties_preset_infrasound' },
		{ value: 80, key: 'sound_properties_preset_low' },
		{ value: 440, key: 'sound_properties_preset_440' },
		{ value: 4000, key: 'sound_properties_preset_high' },
		{ value: 21000, key: 'sound_properties_preset_ultrasound' }
	] as const;

	function messageFor(key: string): string {
		const messages = m as unknown as Record<string, () => string>;
		return messages[key]?.() ?? key;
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
			nextOscillator.type = currentWaveform === 'noise' ? 'sawtooth' : currentWaveform;
			nextOscillator.frequency.value = playable;
			nextGain.gain.value = Math.max(0.0001, currentAmplitude * 0.25);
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
		if (!playing || !audioContext) return;
		const playable = getPlayableFrequency(currentFrequency);
		if (playable === null) {
			stopTone();
			return;
		}
		if (oscillator) {
			oscillator.frequency.setTargetAtTime(playable, audioContext.currentTime, 0.02);
		}
		if (gainNode) {
			gainNode.gain.setTargetAtTime(
				Math.max(0.0001, currentAmplitude * 0.25),
				audioContext.currentTime,
				0.02
			);
		}
	}

	function togglePlay() {
		if (playing) stopTone();
		else startTone();
	}

	function playSeparateClicks() {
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

	function draw(context: CanvasRenderingContext2D, phase: number) {
		const width = context.canvas.width;
		const height = context.canvas.height;
		context.clearRect(0, 0, width, height);
		context.lineJoin = 'round';
		context.lineCap = 'round';

		const isInfrasound = region === 'infrasound';
		const isUltrasound = region === 'ultrasound';
		const regionColor = isInfrasound ? '#b45309' : isUltrasound ? '#6d28d9' : '#2563eb';

		context.font = '600 12px ui-sans-serif, system-ui, sans-serif';
		context.fillStyle = '#64748b';
		context.textAlign = 'left';
		context.fillText(messageFor('sound_properties_speaker_label').toUpperCase(), 24, 26);
		context.fillText(messageFor('sound_properties_air_label').toUpperCase(), 170, 26);
		context.fillText(messageFor('sound_properties_waveform_label').toUpperCase(), 24, 224);
		if (playing) {
			context.fillStyle = '#059669';
			context.textAlign = 'right';
			context.fillText('●', width - 24, 26);
		}

		const amplitude = Math.min(1, Math.max(0, currentAmplitude));
		const coneOffset = amplitude * 16 * Math.sin(phase);
		context.fillStyle = '#e2e8f0';
		context.strokeStyle = '#94a3b8';
		context.lineWidth = 2;
		context.beginPath();
		context.roundRect(24, 78, 56, 84, 6);
		context.fill();
		context.stroke();

		context.fillStyle = '#cbd5e1';
		context.strokeStyle = '#475569';
		context.beginPath();
		context.moveTo(80, 92);
		context.lineTo(116 + coneOffset, 66);
		context.lineTo(116 + coneOffset, 174);
		context.lineTo(80, 150);
		context.closePath();
		context.fill();
		context.stroke();

		const startX = 160;
		const endX = width - 20;
		const count = 56;
		for (let index = 0; index < count; index += 1) {
			const baseX = startX + (index / (count - 1)) * (endX - startX);
			const wave = Math.sin(phase * 1.3 - (baseX - startX) * 0.04);
			const offset = amplitude * 18 * wave;
			const density = Math.cos(phase * 1.3 - (baseX - startX) * 0.04);
			const y = 122 + ((index % 4) - 1.5) * 11;
			context.fillStyle = regionColor;
			context.globalAlpha = amplitude === 0 ? 0.16 : 0.3 + 0.5 * (0.5 + 0.5 * density);
			context.beginPath();
			context.arc(baseX + offset, y, 2.2, 0, Math.PI * 2);
			context.fill();
		}
		context.globalAlpha = 1;

		const waveLeft = 34;
		const waveRight = width - 20;
		const centerY = 300;
		const halfHeight = 58;
		context.strokeStyle = '#e2e8f0';
		context.lineWidth = 1;
		context.beginPath();
		context.moveTo(waveLeft, centerY);
		context.lineTo(waveRight, centerY);
		context.stroke();

		if (isInfrasound) {
			context.strokeStyle = regionColor;
			context.lineWidth = 2.5;
			const spikes = 7;
			for (let index = 0; index < spikes; index += 1) {
				const x = waveLeft + ((index + 0.5) / spikes) * (waveRight - waveLeft);
				const spike = Math.max(2, amplitude * halfHeight);
				context.beginPath();
				context.moveTo(x - 3, centerY);
				context.lineTo(x, centerY - spike);
				context.lineTo(x + 3, centerY);
				context.stroke();
			}
		} else {
			const cycles = isUltrasound
				? 26
				: 1.5 + 5.5 * Math.min(1, Math.max(0, Math.log10(Math.max(20, currentFrequency) / 20) / 3));
			context.strokeStyle = regionColor;
			context.lineWidth = isUltrasound ? 1 : 2.5;
			context.globalAlpha = isUltrasound ? 0.5 : 1;
			context.beginPath();
			const steps = 320;
			for (let step = 0; step <= steps; step += 1) {
				const t = step / steps;
				const x = waveLeft + t * (waveRight - waveLeft);
				const sample = waveformSample(currentWaveform, t * Math.PI * 2 * cycles - phase);
				const y = centerY - amplitude * halfHeight * sample;
				if (step === 0) context.moveTo(x, y);
				else context.lineTo(x, y);
			}
			context.stroke();
			context.globalAlpha = 1;
		}

		context.strokeStyle = '#94a3b8';
		context.lineWidth = 1.5;
		const ampHeight = Math.max(1, amplitude * halfHeight);
		context.beginPath();
		context.moveTo(22, centerY - ampHeight);
		context.lineTo(22, centerY + ampHeight);
		context.moveTo(17, centerY - ampHeight);
		context.lineTo(27, centerY - ampHeight);
		context.moveTo(17, centerY + ampHeight);
		context.lineTo(27, centerY + ampHeight);
		context.stroke();
	}

	onMount(() => {
		const element = canvas;
		if (!element) return;
		const context = element.getContext('2d');
		if (!context) return;
		const loop = () => {
			frame += 1;
			const speed = playing ? 0.16 : 0.06;
			draw(context, frame * speed);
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
	data-testid="sound-properties"
	data-region={region}
	data-audible={audible ? 'true' : 'false'}
>
	<canvas
		bind:this={canvas}
		width="820"
		height="380"
		class="block h-auto w-full rounded-lg border bg-card"
		aria-label={m.sound_properties_canvas_label()}
	></canvas>

	{#if showControls}
		<div class="grid gap-4 sm:grid-cols-2">
			<div class="flex flex-col gap-2">
				<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
					<span class="flex items-center justify-between gap-2">
						{m.sound_properties_frequency_label()}
						<span
							class="text-sm font-semibold text-foreground tabular-nums"
							data-testid="sound-properties-frequency-value"
						>
							{Math.round(currentFrequency)} Hz
						</span>
					</span>
					<input
						type="range"
						min="10"
						max="30000"
						step="1"
						bind:value={currentFrequency}
						oninput={updateTone}
						class="h-2 w-full cursor-default accent-primary"
						data-testid="sound-properties-frequency"
						aria-label={m.sound_properties_frequency_label()}
					/>
				</label>
				<div class="flex flex-wrap gap-1.5">
					{#each presets as preset (preset.value)}
						<button
							type="button"
							class="rounded-full border bg-card px-2 py-1 text-[11px] font-medium transition-colors hover:bg-accent"
							onclick={() => {
								currentFrequency = preset.value;
								updateTone();
							}}
						>
							{messageFor(preset.key)}
						</button>
					{/each}
				</div>
			</div>

			<div class="flex flex-col gap-2">
				<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
					<span class="flex items-center justify-between gap-2">
						{m.sound_properties_amplitude_label()}
						<span
							class="text-sm font-semibold text-foreground tabular-nums"
							data-testid="sound-properties-amplitude-value"
						>
							{Math.round(currentAmplitude * 100)} %
						</span>
					</span>
					<input
						type="range"
						min="0"
						max="1"
						step="0.01"
						bind:value={currentAmplitude}
						oninput={updateTone}
						class="h-2 w-full cursor-default accent-primary"
						data-testid="sound-properties-amplitude"
						aria-label={m.sound_properties_amplitude_label()}
					/>
				</label>
				<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
					{m.sound_properties_waveform_label()}
					<select
						class="h-9 rounded-md border bg-card px-2 text-sm text-foreground"
						bind:value={currentWaveform}
						data-testid="sound-properties-waveform"
					>
						<option value="sine">{m.sound_lab_waveform_sine()}</option>
						<option value="square">{m.sound_lab_waveform_square()}</option>
						<option value="sawtooth">{m.sound_lab_waveform_sawtooth()}</option>
						<option value="triangle">{m.sound_lab_waveform_triangle()}</option>
					</select>
				</label>
			</div>
		</div>
	{/if}

	<div class="flex flex-wrap items-center gap-2">
		<button
			type="button"
			class="rounded-md border bg-card px-4 py-2 text-sm font-medium transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-50"
			disabled={!audible}
			data-testid="sound-properties-play"
			onclick={togglePlay}
		>
			{playing ? m.sound_lab_stop() : m.sound_properties_play()}
		</button>
		{#if region === 'infrasound'}
			<button
				type="button"
				class="rounded-md border bg-card px-3 py-2 text-xs font-medium transition-colors hover:bg-accent"
				data-testid="sound-properties-clicks"
				onclick={playSeparateClicks}
			>
				{m.sound_properties_separate_clicks()}
			</button>
		{/if}
	</div>

	<div
		class="rounded-lg border bg-card p-3 text-xs leading-relaxed"
		data-testid="sound-properties-region-message"
	>
		{#if region === 'infrasound'}
			<p class="font-medium text-amber-700 dark:text-amber-400">
				{m.sound_properties_infrasound_title()}
			</p>
			<p class="mt-1 text-muted-foreground">{m.sound_properties_infrasound_body()}</p>
		{:else if region === 'ultrasound'}
			<p class="font-medium text-violet-700 dark:text-violet-400">
				{m.sound_properties_ultrasound_title()}
			</p>
			<p class="mt-1 text-muted-foreground">{m.sound_properties_ultrasound_body()}</p>
		{:else}
			<p class="font-medium text-sky-700 dark:text-sky-400">
				{m.sound_properties_audible_title()}
			</p>
			<p class="mt-1 text-muted-foreground">
				{m.sound_properties_audible_body({
					min: HEARING_MIN_HZ,
					max: HEARING_MAX_HZ / 1000,
					value: playableFrequency ?? currentFrequency
				})}
			</p>
		{/if}
	</div>
</div>
