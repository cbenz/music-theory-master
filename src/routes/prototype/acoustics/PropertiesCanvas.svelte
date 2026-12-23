<script lang="ts">
	import { onMount } from 'svelte';

	let {
		frequency,
		amplitude,
		playing = false,
		class: className = ''
	}: {
		frequency: number;
		amplitude: number;
		playing?: boolean;
		class?: string;
	} = $props();

	let canvas = $state<HTMLCanvasElement | null>(null);

	function draw(context: CanvasRenderingContext2D, phase: number) {
		const width = context.canvas.width;
		context.clearRect(0, 0, width, context.canvas.height);
		context.lineJoin = 'round';
		context.lineCap = 'round';

		const isInfrason = frequency < 20;
		const isUltrason = frequency > 20000;
		const regionColor = isInfrason ? '#b45309' : isUltrason ? '#6d28d9' : '#2563eb';

		context.font = '600 12px ui-sans-serif, system-ui, sans-serif';
		context.fillStyle = '#64748b';
		context.textAlign = 'left';
		context.fillText('HAUT-PARLEUR', 28, 28);
		context.fillText('DÉPLACEMENT DE L’AIR', 160, 28);
		context.fillText('ONDE DE PRESSION (diagramme simplifié)', 40, 212);
		if (playing) {
			context.fillStyle = '#059669';
			context.textAlign = 'right';
			context.fillText('● son actif', width - 28, 28);
		}

		const coneOffset = amplitude * 18 * Math.sin(phase);
		context.fillStyle = '#e2e8f0';
		context.strokeStyle = '#94a3b8';
		context.lineWidth = 2;
		context.beginPath();
		context.roundRect(28, 78, 58, 86, 6);
		context.fill();
		context.stroke();

		context.fillStyle = '#cbd5e1';
		context.strokeStyle = '#475569';
		context.beginPath();
		context.moveTo(86, 92);
		context.lineTo(122 + coneOffset, 66);
		context.lineTo(122 + coneOffset, 176);
		context.lineTo(86, 150);
		context.closePath();
		context.fill();
		context.stroke();

		const startX = 160;
		const endX = width - 24;
		const count = 62;
		for (let index = 0; index < count; index += 1) {
			const baseX = startX + (index / (count - 1)) * (endX - startX);
			const wave = Math.sin(phase * 1.4 - (baseX - startX) * 0.035);
			const offset = amplitude * 20 * wave;
			const density = Math.cos(phase * 1.4 - (baseX - startX) * 0.035);
			const y = 124 + ((index % 4) - 1.5) * 12;
			context.fillStyle = regionColor;
			context.globalAlpha = amplitude === 0 ? 0.18 : 0.32 + 0.48 * (0.5 + 0.5 * density);
			context.beginPath();
			context.arc(baseX + offset, y, 2.3, 0, Math.PI * 2);
			context.fill();
		}
		context.globalAlpha = 1;

		context.strokeStyle = '#e2e8f0';
		context.lineWidth = 1;
		context.beginPath();
		context.moveTo(28, 194);
		context.lineTo(width - 24, 194);
		context.stroke();

		const waveLeft = 40;
		const waveRight = width - 24;
		const centerY = 286;
		const halfHeight = 62;
		context.strokeStyle = '#cbd5e1';
		context.lineWidth = 1;
		context.beginPath();
		context.moveTo(waveLeft, centerY);
		context.lineTo(waveRight, centerY);
		context.stroke();

		if (isInfrason) {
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
			context.fillStyle = regionColor;
			context.font = '600 12px ui-sans-serif, system-ui, sans-serif';
			context.textAlign = 'right';
			context.fillText('Clics séparés — pas un son grave continu', waveRight, 244);
		} else {
			const cycles = isUltrason
				? 24
				: 1.5 + 5.5 * Math.min(1, Math.max(0, Math.log10(frequency / 20) / 3));
			context.strokeStyle = regionColor;
			context.lineWidth = isUltrason ? 1 : 2.5;
			context.globalAlpha = isUltrason ? 0.5 : 1;
			context.beginPath();
			const steps = 360;
			for (let step = 0; step <= steps; step += 1) {
				const t = step / steps;
				const x = waveLeft + t * (waveRight - waveLeft);
				const y = centerY - amplitude * halfHeight * Math.sin(t * Math.PI * 2 * cycles - phase);
				if (step === 0) context.moveTo(x, y);
				else context.lineTo(x, y);
			}
			context.stroke();
			context.globalAlpha = 1;
			if (isUltrason) {
				context.fillStyle = regionColor;
				context.font = '600 12px ui-sans-serif, system-ui, sans-serif';
				context.textAlign = 'right';
				context.fillText('Ultrason — inaudible, non synthétisé', waveRight, 244);
			}
		}

		context.strokeStyle = '#94a3b8';
		context.lineWidth = 1.5;
		const ampHeight = Math.max(1, amplitude * halfHeight);
		context.beginPath();
		context.moveTo(28, centerY - ampHeight);
		context.lineTo(28, centerY + ampHeight);
		context.moveTo(23, centerY - ampHeight);
		context.lineTo(33, centerY - ampHeight);
		context.moveTo(23, centerY + ampHeight);
		context.lineTo(33, centerY + ampHeight);
		context.stroke();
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
			let increment: number;
			if (frequency < 20) increment = 0.035;
			else if (frequency > 20000) increment = 0.06;
			else increment = 0.055 + 0.12 * Math.min(1, Math.max(0, Math.log10(frequency / 20) / 3));
			const phase = frame * increment;
			draw(context, phase);
			animationId = requestAnimationFrame(loop);
		};
		animationId = requestAnimationFrame(loop);
		return () => cancelAnimationFrame(animationId);
	});
</script>

<canvas
	bind:this={canvas}
	width="900"
	height="380"
	class={['block h-auto w-full', className]}
	aria-label="Schéma animé d’un haut-parleur, du déplacement de l’air et de l’onde sonore"
></canvas>
