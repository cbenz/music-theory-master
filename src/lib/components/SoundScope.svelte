<script lang="ts">
	import { onMount } from 'svelte';
	import { getClockPort } from '#lib/audio/clock.ts';
	import type { LabWaveformView } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		analyser = null,
		active = false,
		view = 'both',
		views = undefined,
		class: className = ''
	}: {
		analyser?: AnalyserNode | null;
		active?: boolean;
		view?: 'waveform' | 'spectrum' | 'both';
		views?: readonly LabWaveformView[];
		class?: string;
	} = $props();

	const clock = getClockPort();
	let waveformCanvas = $state<HTMLCanvasElement | null>(null);
	let spectrumCanvas = $state<HTMLCanvasElement | null>(null);
	let spectrogramCanvas = $state<HTMLCanvasElement | null>(null);
	let animationFrame: number | undefined;
	let frame = 0;
	const spectrogramHistory: Uint8Array[] = [];
	const SPECTROGRAM_COLUMNS = 96;

	const showWaveform = $derived(
		views ? views.includes('waveform') : view === 'waveform' || view === 'both'
	);
	const showSpectrum = $derived(
		views ? views.includes('spectrum') : view === 'spectrum' || view === 'both'
	);
	const showSpectrogram = $derived(views ? views.includes('spectrogram') : false);

	function drawIdle(canvas: HTMLCanvasElement, color: string, kind: string) {
		const context = canvas.getContext('2d');
		if (!context) return;
		const { width, height } = canvas;
		context.clearRect(0, 0, width, height);
		context.strokeStyle = color;
		context.lineWidth = 1;
		context.beginPath();
		if (kind === 'waveform') {
			context.moveTo(0, height / 2);
			context.lineTo(width, height / 2);
		} else {
			context.moveTo(0, height - 2);
			context.lineTo(width, height - 2);
		}
		context.stroke();
	}

	function drawWaveform(canvas: HTMLCanvasElement, current: AnalyserNode) {
		const context = canvas.getContext('2d');
		if (!context) return;
		const { width, height } = canvas;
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

	function drawSpectrum(canvas: HTMLCanvasElement, current: AnalyserNode) {
		const context = canvas.getContext('2d');
		if (!context) return;
		const { width, height } = canvas;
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
			context.fillRect(index * barWidth, height - barHeight, Math.max(1, barWidth - 1), barHeight);
		}
	}

	function pushSpectrogramColumn(current: AnalyserNode | null) {
		const data = new Uint8Array(64);
		if (current && active) {
			const source = new Uint8Array(current.frequencyBinCount);
			current.getByteFrequencyData(source);
			for (let index = 0; index < data.length; index += 1) {
				const sourceIndex = Math.floor((index / data.length) * source.length);
				data[index] = source[sourceIndex] ?? 0;
			}
		}
		spectrogramHistory.push(data);
		while (spectrogramHistory.length > SPECTROGRAM_COLUMNS) spectrogramHistory.shift();
	}

	function drawSpectrogram(canvas: HTMLCanvasElement) {
		const context = canvas.getContext('2d');
		if (!context) return;
		const { width, height } = canvas;
		context.fillStyle = '#0f172a';
		context.fillRect(0, 0, width, height);
		const columnWidth = width / SPECTROGRAM_COLUMNS;
		for (let column = 0; column < spectrogramHistory.length; column += 1) {
			const snapshot = spectrogramHistory[column];
			if (!snapshot) continue;
			for (let row = 0; row < snapshot.length; row += 1) {
				const magnitude = (snapshot[row] ?? 0) / 255;
				if (magnitude <= 0.01) continue;
				const hue = 220 - magnitude * 180;
				context.fillStyle = `hsl(${hue} 90% ${30 + magnitude * 45}%)`;
				const y = height - ((row + 1) / snapshot.length) * height;
				context.fillRect(
					column * columnWidth,
					y,
					Math.max(1, columnWidth),
					height / snapshot.length + 0.5
				);
			}
		}
		context.strokeStyle = 'rgba(148, 163, 184, 0.35)';
		context.lineWidth = 1;
		for (let row = 0; row <= 4; row += 1) {
			const y = (row / 4) * height;
			context.beginPath();
			context.moveTo(0, y);
			context.lineTo(width, y);
			context.stroke();
		}
	}

	function drawLoop() {
		frame += 1;
		if (frame % 2 === 0) {
			const current = analyser;
			const waveform = waveformCanvas;
			const spectrum = spectrumCanvas;
			const spectrogram = spectrogramCanvas;
			if (current && active) {
				if (waveform && showWaveform) drawWaveform(waveform, current);
				if (spectrum && showSpectrum) drawSpectrum(spectrum, current);
			} else {
				if (waveform && showWaveform) drawIdle(waveform, 'rgba(100,116,139,0.35)', 'waveform');
				if (spectrum && showSpectrum) drawIdle(spectrum, 'rgba(100,116,139,0.35)', 'spectrum');
			}
			if (spectrogram && showSpectrogram) {
				pushSpectrogramColumn(current && active ? current : null);
				drawSpectrogram(spectrogram);
			}
		}
		animationFrame = clock.requestAnimationFrame(drawLoop);
	}

	onMount(() => {
		animationFrame = clock.requestAnimationFrame(drawLoop);
		return () => {
			if (animationFrame !== undefined) clock.cancelAnimationFrame(animationFrame);
		};
	});
</script>

<div class={['flex flex-col gap-2', className]}>
	{#if showWaveform}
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
	{#if showSpectrum}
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
	{#if showSpectrogram}
		<div class="flex flex-col gap-1">
			<span class="text-xs font-medium text-muted-foreground">
				{m.sound_lab_spectrogram_view()}
			</span>
			<canvas
				bind:this={spectrogramCanvas}
				width="600"
				height="110"
				class="h-28 w-full rounded-lg border bg-secondary/30"
				data-testid="sound-scope-spectrogram"
				aria-label={m.sound_lab_spectrogram_view()}
			></canvas>
		</div>
	{/if}
	{#if !active || !analyser}
		<p class="text-xs text-muted-foreground">{m.sound_scope_idle()}</p>
	{/if}
</div>
