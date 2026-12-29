<script lang="ts">
	import DictationStaffFeedbackLine from './DictationStaffFeedbackLine.svelte';
	import type { RhythmValueSpec, TappedRhythmDictationTapDetail } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	type OnsetEntry = { index: number; beat: number; globalBeat: number };
	type TapEntry = { index: number; beat: number; detail: TappedRhythmDictationTapDetail };

	let {
		segmentIndex,
		values,
		segmentBeats,
		measureCount,
		measureCapacityBeats,
		onsets,
		taps,
		playhead,
		showTargets,
		minBeat,
		maxBeat,
		toleranceBeats,
		testIdPrefix = 'quiz'
	}: {
		segmentIndex: number;
		values: readonly RhythmValueSpec[];
		segmentBeats: number;
		measureCount: number;
		measureCapacityBeats: number;
		onsets: readonly OnsetEntry[];
		taps: readonly TapEntry[];
		playhead: { localBeat: number; globalPhase: number } | null;
		showTargets: boolean;
		minBeat: number;
		maxBeat: number;
		toleranceBeats: number;
		testIdPrefix?: string;
	} = $props();

	const longPrefix = $derived(`${testIdPrefix}-long-rhythm-dictation`);
</script>

<div
	class="flex max-w-full flex-col gap-1 overflow-x-auto rounded-lg border bg-muted/20 p-2"
	data-testid={`${longPrefix}-staff-line-${segmentIndex}`}
	data-segment={segmentIndex}
	data-segment-beats={segmentBeats}
	data-measure-count={measureCount}
>
	<DictationStaffFeedbackLine
		{values}
		{measureCapacityBeats}
		{measureCount}
		{segmentIndex}
		containerTestId={`${longPrefix}-staff-surface-${segmentIndex}`}
		ruleTestId={`${longPrefix}-staff-feedback-rule-${segmentIndex}`}
		feedbackLabel={m.dictation_long_staff_feedback_label()}
		{onsets}
		{taps}
		{playhead}
		{showTargets}
		{minBeat}
		{maxBeat}
		{toleranceBeats}
		targetTestIdPrefix={`${longPrefix}-target`}
		tapTestIdPrefix={`${longPrefix}-tap`}
		playheadTestId={`${longPrefix}-playhead`}
	/>
</div>
