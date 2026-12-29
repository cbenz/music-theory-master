<script lang="ts">
	import DictationStaffFeedbackLine from './DictationStaffFeedbackLine.svelte';
	import type { RhythmValueSpec, TappedRhythmDictationTapDetail } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		values,
		onsets,
		detail,
		phase,
		playing,
		showTargets = true,
		minBeat,
		maxBeat,
		toleranceBeats,
		testIdPrefix = 'quiz'
	}: {
		values: readonly RhythmValueSpec[];
		onsets: readonly number[];
		detail: { tapDetails: readonly TappedRhythmDictationTapDetail[] };
		phase: number;
		playing: boolean;
		showTargets?: boolean;
		minBeat: number;
		maxBeat: number;
		toleranceBeats: number;
		testIdPrefix?: string;
	} = $props();

	const tapPrefix = $derived(`${testIdPrefix}-tapped-rhythm-dictation`);
</script>

<div
	class="flex max-w-full flex-col gap-1 overflow-x-auto"
	data-testid={`${tapPrefix}-staff-feedback`}
	data-prompt-representation="staff"
>
	<DictationStaffFeedbackLine
		{values}
		measureCapacityBeats={4}
		containerTestId={`${tapPrefix}-staff-surface`}
		ruleTestId={`${tapPrefix}-staff-feedback-rule`}
		feedbackLabel={m.dictation_tapping_staff_feedback_label()}
		onsets={onsets.map((beat, index) => ({ index, beat, globalBeat: beat }))}
		taps={(detail.tapDetails ?? []).map((tapDetail, index) => ({
			index,
			beat: tapDetail.beat,
			detail: tapDetail
		}))}
		playhead={playing && phase >= minBeat && phase <= maxBeat
			? { localBeat: phase, globalPhase: phase }
			: null}
		{showTargets}
		{minBeat}
		{maxBeat}
		{toleranceBeats}
		targetTestIdPrefix={`${tapPrefix}-target`}
		tapTestIdPrefix={`${tapPrefix}-tap`}
		playheadTestId={`${tapPrefix}-playhead`}
	/>
</div>
