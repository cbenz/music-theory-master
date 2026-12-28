<script lang="ts">
	import type { TimeScale } from './piano-layout.ts';

	let {
		scale = 'beats',
		start = 0,
		end,
		beatsPerBar = 4,
		subdivisions = 2,
		testId = 'timeline-ruler',
		class: className = ''
	}: {
		scale?: TimeScale;
		/** Time axis start, in the caller's unit. */
		start?: number;
		/** Time axis end, in the caller's unit. */
		end: number;
		/** Beat subdivisions drawn inside each bar when scale is "bars". */
		beatsPerBar?: number;
		/** Intermediate ticks drawn inside each main unit when scale is "beats" or "seconds". */
		subdivisions?: number;
		testId?: string;
		class?: string;
	} = $props();

	type BaseTick = { position: number; label?: string; major: boolean };

	const total = $derived(Math.max(Number.EPSILON, end - start));
	const ticks = $derived.by(() => {
		const list: BaseTick[] = [];
		const epsilon = 1e-6;
		const addSubdivisions = (origin: number, unit: number) => {
			for (let step = 1; step < subdivisions; step += 1) {
				const position = origin + (unit * step) / subdivisions;
				if (position < end - epsilon) list.push({ position, major: false });
			}
		};

		if (scale === 'seconds') {
			const step = total <= 6 ? 1 : total <= 12 ? 2 : Math.ceil(total / 8);
			for (let value = start; value <= end + epsilon; value += step) {
				list.push({ position: value, label: `${formatNumber(value)}s`, major: true });
				addSubdivisions(value, step);
			}
		} else if (scale === 'beats') {
			const count = Math.ceil(total - epsilon);
			for (let index = 0; index < count; index += 1) {
				const beat = start + index;
				list.push({ position: beat, label: String(index + 1), major: true });
				addSubdivisions(beat, 1);
			}
		} else {
			const beatsPerBarSafe = Math.max(1, beatsPerBar);
			const barCount = Math.ceil(total - epsilon);
			for (let barIndex = 0; barIndex < barCount; barIndex += 1) {
				const barStart = start + barIndex;
				list.push({ position: barStart, label: String(barIndex + 1), major: true });
				for (let beat = 1; beat < beatsPerBarSafe; beat += 1) {
					const beatPosition = barStart + beat / beatsPerBarSafe;
					if (beatPosition < end - epsilon) list.push({ position: beatPosition, major: false });
				}
			}
		}
		return list.map((tick) => ({
			...tick,
			percent: ((tick.position - start) / Math.max(Number.EPSILON, end - start)) * 100
		}));
	});

	function formatNumber(value: number): string {
		return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, '');
	}
</script>

<div
	class={['relative h-6 w-full select-none', className]}
	data-testid={testId}
	data-scale={scale}
	aria-hidden="true"
>
	{#each ticks as tick, index (index)}
		<span
			class={['absolute top-0 w-px bg-border', tick.major ? 'h-2.5' : 'h-1.5']}
			style={`left: ${tick.percent}%`}
			data-testid={`${testId}-tick`}
		></span>
		{#if tick.label}
			<span
				class={[
					'absolute top-3 text-xs leading-none tabular-nums',
					tick.percent <= 5 ? '' : tick.percent >= 95 ? '-translate-x-full' : '-translate-x-1/2'
				]}
				style={`left: ${tick.percent}%`}
				data-testid={`${testId}-label`}
			>
				{tick.label}
			</span>
		{/if}
	{/each}
</div>
