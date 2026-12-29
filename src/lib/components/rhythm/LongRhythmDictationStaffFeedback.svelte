<script lang="ts">
	import LongRhythmDictationStaffLine from './LongRhythmDictationStaffLine.svelte';
	import {
		longRhythmDictationMeasureIndexForBeat,
		type LongRhythmDictationSegment,
		type TappedRhythmDictationTapDetail
	} from '#lib/domain/index.ts';

	let {
		segments,
		onsets,
		detail,
		phase,
		playing,
		activeSegmentIndex,
		measureCapacityBeats,
		toleranceBeats,
		showTargets,
		testIdPrefix = 'quiz'
	}: {
		segments: readonly LongRhythmDictationSegment[];
		onsets: readonly number[];
		detail: { tapDetails: readonly TappedRhythmDictationTapDetail[] };
		phase: number;
		playing: boolean;
		activeSegmentIndex: number;
		measureCapacityBeats: number;
		toleranceBeats: number;
		showTargets: boolean;
		testIdPrefix?: string;
	} = $props();

	type OnsetEntry = { index: number; beat: number; globalBeat: number };
	type TapEntry = { index: number; beat: number; detail: TappedRhythmDictationTapDetail };

	function segmentForMeasure(measure: number): number {
		const totalMeasures = segments.reduce(
			(max, segment) => Math.max(max, segment.startMeasure + segment.measureCount),
			0
		);
		const found = segments.find(
			(segment) =>
				measure >= segment.startMeasure && measure < segment.startMeasure + segment.measureCount
		);
		if (found) return found.index;
		return Math.max(0, Math.min(segments.length - 1, totalMeasures > 0 ? segments.length - 1 : 0));
	}

	function segmentForOnset(onset: number): number {
		const found = segments.find(
			(segment) => onset >= segment.startBeat && onset < segment.startBeat + segment.beats
		);
		return found?.index ?? Math.max(0, segments.length - 1);
	}

	const lines = $derived.by(() => {
		const totalMeasures = segments.reduce(
			(max, segment) => Math.max(max, segment.startMeasure + segment.measureCount),
			0
		);
		const onsetSegments = onsets.map((onset) => segmentForOnset(onset));
		const tapsBySegment: TapEntry[][] = segments.map(() => []);
		for (const [index, tap] of detail.tapDetails.entries()) {
			let segmentIndex: number;
			if (!tap.extra && tap.target !== null) {
				const onsetIndex = onsets.findIndex((onset) => Math.abs(onset - tap.target!) < 1e-6);
				segmentIndex = onsetIndex >= 0 ? (onsetSegments[onsetIndex] ?? 0) : 0;
			} else {
				const measure = longRhythmDictationMeasureIndexForBeat(
					tap.beat,
					measureCapacityBeats,
					totalMeasures
				);
				segmentIndex = segmentForMeasure(measure);
			}
			const segment = segments[segmentIndex];
			if (!segment) continue;
			tapsBySegment[segmentIndex]?.push({
				index,
				beat: tap.beat - segment.startBeat,
				detail: tap
			});
		}
		return segments.map((segment) => {
			const segmentOnsets: OnsetEntry[] = [];
			for (const [index, onset] of onsets.entries()) {
				if (onsetSegments[index] !== segment.index) continue;
				segmentOnsets.push({
					index,
					beat: onset - segment.startBeat,
					globalBeat: onset
				});
			}
			const active = activeSegmentIndex === segment.index;
			const localPhase = phase - segment.startBeat;
			const minBeat = -toleranceBeats;
			const maxBeat = segment.beats + toleranceBeats;
			const showPlayhead = active && playing && localPhase >= minBeat && localPhase <= maxBeat;
			return {
				segment,
				onsets: segmentOnsets,
				taps: tapsBySegment[segment.index] ?? [],
				playhead: showPlayhead ? { localBeat: localPhase, globalPhase: phase } : null,
				minBeat: -toleranceBeats,
				maxBeat: segment.beats + toleranceBeats
			};
		});
	});
</script>

<div
	class="flex max-w-full flex-col gap-2 overflow-x-auto"
	data-testid={`${testIdPrefix}-long-rhythm-dictation-staff-feedback`}
	data-prompt-representation="staff"
	data-active-segment={activeSegmentIndex}
>
	{#each lines as line (line.segment.index)}
		<LongRhythmDictationStaffLine
			segmentIndex={line.segment.index}
			values={line.segment.values}
			segmentBeats={line.segment.beats}
			measureCount={line.segment.measureCount}
			{measureCapacityBeats}
			onsets={line.onsets}
			taps={line.taps}
			playhead={line.playhead}
			{showTargets}
			minBeat={line.minBeat}
			maxBeat={line.maxBeat}
			{toleranceBeats}
			{testIdPrefix}
		/>
	{/each}
</div>
