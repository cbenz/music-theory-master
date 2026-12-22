<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';

	let {
		analyser = null,
		active = false,
		view = 'both',
		class: className = ''
	}: {
		analyser?: AnalyserNode | null;
		active?: boolean;
		view?: 'waveform' | 'spectrum' | 'both';
		class?: string;
	} = $props();

	let waveformCanvas = $state<HTMLCanvasElement | null>(null);
	let spectrumCanvas = $state<HTMLCanvasElement | null>(null);
	let animationFrame: number | undefined;
	let frame = 0;

	function drawIdle(canvas: HTMLCanvasElement, color: string) {
		const context = canvas.getContext('2d');
		if (!context) return;
		const { width, height } = canvas;
		context.clearRect(0, 0, width, height);
		context.strokeStyle = color;
		context.lineWidth = 1;
		context.beginPath();
		if (canvas === waveformCanvas) {
			context.moveTo(0, height / 2);
			context.lineTo(width, height / 2);
		} else {
			context.moveTo(0, height - 2);
			context.lineTo(width, height - 2);
		}
		context.stroke();
	}

	function drawLoop() {
		frame += 1;
		if (frame % 2 === 0) {
			const current = analyser;
			const waveform = waveformCanvas;
			const spectrum = spectrumCanvas;
			if (current && active) {
				if (waveform && view !== 'spectrum') {
					const context = waveform.getContext('2d');
					if (context) {
						const { width, height } = waveform;
						const data = new Uint8Array(current.fftSize);
						current.getByteTimeDomainData(data);
						context.clearRect(0, 0, width, height);
						context.strokeStyle = '#0f172a';
						context.lineWidth = 1.5;
						context.beginPath();
						for (let index = 0; index < data.length; index += 1) {
							const x = (index / (data.length - 1)) * width;
							const value = (data[index] ?? 128) / 128;
							const y = (value * height) / 2;
							if (index === 0) context.moveTo(x, y);
							else context.lineTo(x, y);
						}
						context.stroke();
					}
				}
				if (spectrum && view !== 'waveform') {
					const context = spectrum.getContext('2d');
					if (context) {
						const { width, height } = spectrum;
						const data = new Uint8Array(current.frequencyBinCount);
						current.getByteFrequencyData(data);
						context.clearRect(0, 0, width, height);
						context.fillStyle = '#2563eb';
						const bars = 64;
						const barWidth = width / bars;
						for (let index = 0; index < bars; index += 1) {
							const sourceIndex = Math.floor((index / bars) * data.length);
							const magnitude = (data[sourceIndex] ?? 0) / 255;
							const barHeight = magnitude * height;
							context.fillRect(
								index * barWidth,
								height - barHeight,
								Math.max(1, barWidth - 1),
								barHeight
							);
						}
					}
				}
			} else {
				if (waveform) drawIdle(waveform, 'rgba(100,116,139,0.35)');
				if (spectrum) drawIdle(spectrum, 'rgba(100,116,139,0.35)');
			}
		}
		animationFrame = requestAnimationFrame(drawLoop);
	}

	onMount(() => {
		animationFrame = requestAnimationFrame(drawLoop);
		return () => {
			if (animationFrame !== undefined) cancelAnimationFrame(animationFrame);
		};
	});
</script>

<div class={['flex flex-col gap-2', className]}>
	{#if view !== 'spectrum'}
		<div class="flex flex-col gap-1">
			<span class="text-xs font-medium text-muted-foreground">{m.sound_lab_waveform_view()}</span>
			<canvas
				bind:this={waveformCanvas}
				width="600"
				height="110"
				class="h-28 w-full rounded-lg border bg-secondary/30"
				data-testid="sound-scope-waveform"
				aria-label={m.sound_lab_waveform_view()}
			></canvas>
		</div>
	{/if}
	{#if view !== 'waveform'}
		<div class="flex flex-col gap-1">
			<span class="text-xs font-medium text-muted-foreground">{m.sound_lab_spectrum_view()}</span>
			<canvas
				bind:this={spectrumCanvas}
				width="600"
				height="110"
				class="h-28 w-full rounded-lg border bg-secondary/30"
				data-testid="sound-scope-spectrum"
				aria-label={m.sound_lab_spectrum_view()}
			></canvas>
		</div>
	{/if}
	{#if !active || !analyser}
		<p class="text-xs text-muted-foreground">{m.sound_scope_idle()}</p>
	{/if}
</div>
