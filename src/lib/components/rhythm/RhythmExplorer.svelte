<script lang="ts">
	import { RHYTHM_VALUE_LIBRARY, type RhythmValueSpec } from '#lib/domain/index.ts';
	import RhythmDuration from './RhythmDuration.svelte';
	import RhythmMeasure from './RhythmMeasure.svelte';
	import RhythmMetronome from './RhythmMetronome.svelte';
	import RhythmPattern from './RhythmPattern.svelte';
	import RhythmTracksExplorer from './RhythmTracksExplorer.svelte';
	import { m } from '#lib/paraglide/messages.js';

	let { toolId }: { toolId: string } = $props();

	const patternValues: RhythmValueSpec[] = [
		{ value: 'half' },
		{ value: 'quarter' },
		{ value: 'eighth' },
		{ value: 'eighth' }
	];
	const measureValues: RhythmValueSpec[] = [
		{ value: 'quarter' },
		{ value: 'quarter' },
		{ value: 'quarter' },
		{ value: 'quarter' }
	];
</script>

{#if toolId === 'rhythm-duration'}
	<RhythmDuration testId="explore-duration" />
{:else if toolId === 'rhythm-tempo'}
	<RhythmMetronome testId="explore-metronome" tempo={60} beats={4} />
{:else if toolId === 'rhythm-measure'}
	<RhythmMeasure
		testId="explore-measure"
		timeSignature={{ beats: 4, beatUnit: 4 }}
		values={measureValues}
		allowedValues={RHYTHM_VALUE_LIBRARY}
	/>
{:else if toolId === 'rhythm-values'}
	<RhythmPattern
		testId="explore-pattern"
		values={patternValues}
		tempo={80}
		editable
		showTempo
		palette={RHYTHM_VALUE_LIBRARY}
	/>
{:else if toolId === 'rhythm-tracks'}
	<RhythmTracksExplorer />
{:else if toolId === 'rhythm-lab'}
	<div class="flex flex-col gap-6" data-testid="explore-rhythm-lab">
		<section class="flex flex-col gap-2">
			<h2 class="text-lg font-semibold tracking-tight">{m.explore_rhythm_tempo_title()}</h2>
			<RhythmMetronome testId="lab-metronome" tempo={60} beats={4} />
		</section>
		<section class="flex flex-col gap-2">
			<h2 class="text-lg font-semibold tracking-tight">{m.explore_rhythm_values_title()}</h2>
			<RhythmPattern
				testId="lab-pattern"
				values={patternValues}
				tempo={80}
				editable
				notation
				showTempo
				palette={RHYTHM_VALUE_LIBRARY}
			/>
		</section>
		<section class="flex flex-col gap-2">
			<h2 class="text-lg font-semibold tracking-tight">{m.explore_rhythm_measure_title()}</h2>
			<RhythmMeasure
				testId="lab-measure"
				timeSignature={{ beats: 4, beatUnit: 4 }}
				values={measureValues}
				allowedValues={RHYTHM_VALUE_LIBRARY}
			/>
		</section>
	</div>
{:else}
	<RhythmPattern testId="explore-pattern" values={patternValues} tempo={80} showTempo />
{/if}
