<script lang="ts">
	import { frequencyRegion, frequencyToSlider, isAudible, type FrequencyRegion } from './types.ts';

	let { frequency, class: className = '' }: { frequency: number; class?: string } = $props();

	const infrasonEnd = $derived(frequencyToSlider(20) * 100);
	const audibleWidth = $derived((frequencyToSlider(20000) - frequencyToSlider(20)) * 100);
	const markerLeft = $derived(frequencyToSlider(frequency) * 100);
	const region = $derived<FrequencyRegion>(frequencyRegion(frequency));
	const regionText = $derived(
		region === 'infrason' ? 'Infrasons' : region === 'ultrason' ? 'Ultrasons' : 'Plage audible'
	);
</script>

<div class={['flex flex-col gap-1.5', className]} data-testid="hearing-range">
	<div
		class="relative h-3.5 w-full overflow-hidden rounded-full border bg-muted"
		role="img"
		aria-label={`Plage auditive : 20 Hz à 20 kHz. Position actuelle : ${Math.round(frequency)} Hz, ${regionText}${isAudible(frequency) ? '' : ' (non synthétisé)'}`}
	>
		<div
			class="absolute inset-y-0 left-0 bg-amber-200/80 dark:bg-amber-900/60"
			style:width={`${infrasonEnd}%`}
		></div>
		<div
			class="absolute inset-y-0 bg-sky-200/80 dark:bg-sky-900/60"
			style:left={`${infrasonEnd}%`}
			style:width={`${audibleWidth}%`}
		></div>
		<div
			class="absolute inset-y-0 right-0 bg-violet-200/80 dark:bg-violet-900/60"
			style:width={`${100 - infrasonEnd - audibleWidth}%`}
		></div>
		<div
			class="absolute top-0 bottom-0 w-0.5 -translate-x-1/2 bg-primary"
			style:left={`${markerLeft}%`}
		></div>
	</div>
	<div class="flex justify-between gap-2 text-[10px] leading-tight text-muted-foreground">
		<span>Infrasons &lt; 20 Hz</span>
		<span class="text-center">Audible 20 Hz – 20 kHz</span>
		<span class="text-right">Ultrasons &gt; 20 kHz</span>
	</div>
</div>
