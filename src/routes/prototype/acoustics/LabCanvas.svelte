<script lang="ts">
	import { onMount } from 'svelte';
	import {
		OSC_COLORS,
		harmonicAmplitude,
		waveformSample,
		type LabView,
		type Oscillator
	} from './types.ts';

	let {
		oscillators,
		view,
		class: className = ''
	}: {
		oscillators: Oscillator[];
		view: LabView;
		class?: string;
	} = $props();

	let canvas = $state<HTMLCanvasElement | null>(null);

	function closestBeat(list: Oscillator[]) {
		let best: { delta: number; a: Oscillator; b: Oscillator } | null = null;
		for (let i = 0; i < list.length; i += 1) {
			for (let j = i + 1; j < list.length; j += 1) {
				const a = list[i];
				const b = list[j];
				if (!a || !b) continue;
				const delta = Math.abs(a.frequency - b.frequency);
				if (delta > 0.05 && delta <= 40 && (!best || delta < best.delta)) {
					best = { delta, a, b };
				}
			}
		}
		return best;
	}

	function drawGrid(
		context: CanvasRenderingContext2D,
		left: number,
		right: number,
		top: number,
		bottom: number
	) {
		context.strokeStyle = '#e2e8f0';
		context.lineWidth = 1;
		for (let row = 0; row <= 4; row += 1) {
			const y = top + ((bottom - top) * row) / 4;
			context.beginPath();
			context.moveTo(left, y);
			context.lineTo(right, y);
			context.stroke();
		}
	}

	function drawWaveform(context: CanvasRenderingContext2D, list: Oscillator[], frame: number) {
		const width = context.canvas.width;
		const height = context.canvas.height;
		const left = 48;
		const right = width - 24;
		const top = 50;
		const bottom = height - 42;
		const centerY = (top + bottom) / 2;
		const halfHeight = (bottom - top) / 2 - 8;

		context.font = '600 12px ui-sans-serif, system-ui, sans-serif';
		context.fillStyle = '#64748b';
		context.textAlign = 'left';
		context.fillText('FORME D’ONDE — somme des oscillateurs', left, 26);

		drawGrid(context, left, right, top, bottom);
		context.strokeStyle = '#94a3b8';
		context.beginPath();
		context.moveTo(left, centerY);
		context.lineTo(right, centerY);
		context.stroke();

		const beat = closestBeat(list);
		const active = list.filter((oscillator) => oscillator.amplitude > 0);
		const minFrequency = Math.min(...list.map((oscillator) => oscillator.frequency), 440);
		const windowSeconds = beat
			? Math.min(0.8, Math.max(0.08, 1.5 / beat.delta))
			: Math.min(0.25, Math.max(0.002, 3 / minFrequency));
		const sumAmplitudes = active.reduce((total, oscillator) => total + oscillator.amplitude, 0);
		const divisor = Math.max(1, sumAmplitudes);
		const phaseShift = frame * 0.045;

		// Beat envelope overlay
		if (beat && active.length > 0) {
			const { a, b, delta } = beat;
			context.strokeStyle = '#94a3b8';
			context.lineWidth = 1.5;
			context.setLineDash([5, 5]);
			for (const sign of [-1, 1]) {
				context.beginPath();
				const steps = 180;
				for (let step = 0; step <= steps; step += 1) {
					const t = (step / steps) * windowSeconds;
					const envelope = Math.sqrt(
						a.amplitude ** 2 +
							b.amplitude ** 2 +
							2 * a.amplitude * b.amplitude * Math.cos(2 * Math.PI * delta * t)
					);
					const x = left + (step / steps) * (right - left);
					const y = centerY - sign * (envelope / divisor) * halfHeight;
					if (step === 0) context.moveTo(x, y);
					else context.lineTo(x, y);
				}
				context.stroke();
			}
			context.setLineDash([]);

			const period = 1 / delta;
			context.fillStyle = '#0f172a';
			context.textAlign = 'right';
			context.font = '600 12px ui-sans-serif, system-ui, sans-serif';
			context.fillText(
				`Battement Δf = ${delta.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} Hz · période ${(period * 1000).toLocaleString('fr-FR', { maximumFractionDigits: 0 })} ms`,
				right,
				26
			);
		}

		// Combined waveform
		context.strokeStyle = '#2563eb';
		context.lineWidth = 2;
		context.beginPath();
		const steps = 720;
		for (let step = 0; step <= steps; step += 1) {
			const t = (step / steps) * windowSeconds;
			let sum = 0;
			for (const oscillator of active) {
				const phase = 2 * Math.PI * oscillator.frequency * t - phaseShift;
				sum += oscillator.amplitude * waveformSample(oscillator.waveform, phase);
			}
			const x = left + (step / steps) * (right - left);
			const y = centerY - (sum / divisor) * halfHeight;
			if (step === 0) context.moveTo(x, y);
			else context.lineTo(x, y);
		}
		context.stroke();

		context.fillStyle = '#64748b';
		context.textAlign = 'right';
		context.font = '11px ui-sans-serif, system-ui, sans-serif';
		const windowText =
			windowSeconds >= 0.1
				? `${Math.round(windowSeconds * 1000)} ms`
				: `${(windowSeconds * 1000).toFixed(1)} ms`;
		context.fillText(`fenêtre ${windowText}`, right, height - 16);
		context.textAlign = 'left';
		context.fillText('temps →', left, height - 16);
	}

	function drawSpectrum(context: CanvasRenderingContext2D, list: Oscillator[]) {
		const width = context.canvas.width;
		const height = context.canvas.height;
		const left = 54;
		const right = width - 24;
		const top = 46;
		const bottom = height - 42;
		const minFreq = 40;
		const maxFreq = 8000;
		const xOf = (frequency: number) =>
			left + (Math.log(frequency / minFreq) / Math.log(maxFreq / minFreq)) * (right - left);

		context.font = '600 12px ui-sans-serif, system-ui, sans-serif';
		context.fillStyle = '#64748b';
		context.textAlign = 'left';
		context.fillText('SPECTRE — chaque pic est une harmonique', left, 26);

		drawGrid(context, left, right, top, bottom);

		const ticks = [50, 100, 200, 500, 1000, 2000, 4000, 8000];
		context.font = '10px ui-sans-serif, system-ui, sans-serif';
		context.textAlign = 'center';
		for (const tick of ticks) {
			const x = xOf(tick);
			context.strokeStyle = '#e2e8f0';
			context.beginPath();
			context.moveTo(x, top);
			context.lineTo(x, bottom);
			context.stroke();
			context.fillStyle = '#64748b';
			context.fillText(tick >= 1000 ? `${tick / 1000}k` : `${tick}`, x, bottom + 16);
		}
		context.textAlign = 'left';
		context.fillText('Hz', left, bottom + 32);

		// Find peak heights for relative scaling.
		let maxPeak = 0.001;
		for (const oscillator of list) {
			for (let n = 1; n <= 16; n += 1) {
				const coefficient = harmonicAmplitude(oscillator.waveform, n);
				const frequency = oscillator.frequency * n;
				if (coefficient <= 0 || frequency > maxFreq) continue;
				maxPeak = Math.max(maxPeak, oscillator.amplitude * coefficient);
			}
		}
		const divisor = Math.max(0.25, maxPeak);

		list.forEach((oscillator, index) => {
			const color = OSC_COLORS[index % OSC_COLORS.length] ?? '#2563eb';
			for (let n = 1; n <= 16; n += 1) {
				const coefficient = harmonicAmplitude(oscillator.waveform, n);
				const frequency = oscillator.frequency * n;
				if (coefficient <= 0 || frequency > maxFreq || frequency < minFreq) continue;
				const x = xOf(frequency);
				const magnitude = (oscillator.amplitude * coefficient) / divisor;
				const barHeight = magnitude * (bottom - top);
				context.strokeStyle = color;
				context.globalAlpha = 0.85;
				context.lineWidth = n === 1 ? 3.5 : 2;
				context.beginPath();
				context.moveTo(x, bottom);
				context.lineTo(x, bottom - barHeight);
				context.stroke();
				context.globalAlpha = 1;
				context.fillStyle = color;
				context.beginPath();
				context.arc(x, bottom - barHeight, n === 1 ? 4 : 2.5, 0, Math.PI * 2);
				context.fill();
			}
		});
	}

	function drawSpectrogram(context: CanvasRenderingContext2D, list: Oscillator[], frame: number) {
		const width = context.canvas.width;
		const height = context.canvas.height;
		const left = 54;
		const right = width - 24;
		const top = 34;
		const bottom = height - 34;
		const minFreq = 40;
		const maxFreq = 8000;
		const yOf = (frequency: number) =>
			bottom -
			(Math.log(Math.max(minFreq, frequency) / minFreq) / Math.log(maxFreq / minFreq)) *
				(bottom - top);

		context.fillStyle = '#0f172a';
		context.fillRect(left, top, right - left, bottom - top);

		context.strokeStyle = 'rgba(148, 163, 184, 0.25)';
		context.lineWidth = 1;
		for (let row = 0; row <= 4; row += 1) {
			const y = top + ((bottom - top) * row) / 4;
			context.beginPath();
			context.moveTo(left, y);
			context.lineTo(right, y);
			context.stroke();
		}
		context.font = '10px ui-sans-serif, system-ui, sans-serif';
		context.fillStyle = '#94a3b8';
		context.textAlign = 'right';
		for (const tick of [100, 500, 1000, 4000]) {
			context.fillText(`${tick >= 1000 ? tick / 1000 + 'k' : tick}`, left - 8, yOf(tick) + 3);
		}

		const beat = closestBeat(list);
		const scrollSeconds = (frame % 10000) * 0.004;
		const columns = 82;
		const columnWidth = (right - left) / columns;
		for (let column = 0; column < columns; column += 1) {
			const t = (column / columns) * 2 + scrollSeconds;
			const x = left + column * columnWidth;
			list.forEach((oscillator, index) => {
				const color = OSC_COLORS[index % OSC_COLORS.length] ?? '#2563eb';
				const inBeat =
					beat && (oscillator.id === beat.a.id || oscillator.id === beat.b.id) && beat.delta > 0;
				const beatEnergy = inBeat ? 0.5 + 0.5 * Math.cos(2 * Math.PI * beat.delta * t) : 1;
				for (let n = 1; n <= 8; n += 1) {
					const coefficient = harmonicAmplitude(oscillator.waveform, n);
					const frequency = oscillator.frequency * n;
					if (coefficient <= 0 || frequency > maxFreq) continue;
					const y = yOf(frequency);
					const alpha = Math.min(1, oscillator.amplitude * coefficient * beatEnergy * 1.1);
					if (alpha <= 0.02) continue;
					context.globalAlpha = alpha;
					context.fillStyle = color;
					const bandHeight = n === 1 ? 7 : 4;
					context.fillRect(x, y - bandHeight / 2, columnWidth + 0.5, bandHeight);
				}
			});
		}
		context.globalAlpha = 1;

		context.font = '600 12px ui-sans-serif, system-ui, sans-serif';
		context.fillStyle = '#64748b';
		context.textAlign = 'left';
		context.fillText('SPECTROGRAMME — fréquence (vertical) × temps (horizontal)', left, 22);
		context.textAlign = 'right';
		context.fillText('temps →', right, height - 12);
	}

	function render(context: CanvasRenderingContext2D, frame: number) {
		context.clearRect(0, 0, context.canvas.width, context.canvas.height);
		if (view === 'waveform') drawWaveform(context, oscillators, frame);
		else if (view === 'spectrum') drawSpectrum(context, oscillators);
		else drawSpectrogram(context, oscillators, frame);
	}

	onMount(() => {
		const element = canvas;
		if (!element) return;
		const context = element.getContext('2d');
		if (!context) return;
		let frame = 0;
		let animationId = 0;
		const loop = () => {
			frame += 1;
			if (view === 'spectrum' || frame % 2 === 0) render(context, frame);
			animationId = requestAnimationFrame(loop);
		};
		animationId = requestAnimationFrame(loop);
		return () => cancelAnimationFrame(animationId);
	});
</script>

<canvas
	bind:this={canvas}
	width="900"
	height="340"
	class={['block h-auto w-full rounded-lg', className]}
	aria-label="Visualisation du laboratoire : forme d’onde, spectre ou spectrogramme"
></canvas>
