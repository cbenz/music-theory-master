<script lang="ts">
	import { untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		getMeasureCapacityBeats,
		RHYTHM_VALUE_LIBRARY,
		rhythmValueBeats,
		rhythmValueId,
		sumRhythmBeats,
		validateMeasure,
		type RhythmValueSpec,
		type TimeSignature
	} from '#lib/domain/index.ts';
	import { rhythmValueLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import RhythmSequence from './RhythmSequence.svelte';

	const SIGNATURES: TimeSignature[] = [
		{ beats: 4, beatUnit: 4 },
		{ beats: 3, beatUnit: 4 }
	];

	let {
		timeSignature = { beats: 4, beatUnit: 4 },
		tempo = 80,
		values,
		allowedValues,
		testId = 'rhythm-measure',
		oninteract
	}: {
		timeSignature?: TimeSignature;
		tempo?: number;
		values?: readonly RhythmValueSpec[];
		allowedValues?: readonly RhythmValueSpec[];
		testId?: string;
		oninteract?: () => void;
	} = $props();

	let signature = $state<TimeSignature>(untrack(() => ({ ...timeSignature })));
	let items = $state<RhythmValueSpec[]>(untrack(() => [...(values ?? [])]));
	const palette = $derived(
		allowedValues && allowedValues.length > 0 ? allowedValues : RHYTHM_VALUE_LIBRARY
	);
	const capacity = $derived(getMeasureCapacityBeats(signature));
	const totalBeats = $derived(sumRhythmBeats(items));
	const issues = $derived(validateMeasure({ timeSignature: signature, values: items }));
	const complete = $derived(issues.length === 0);
	const status = $derived.by(() => {
		if (issues.some((issue) => issue.code === 'measure-overfull')) return 'overfull';
		if (issues.some((issue) => issue.code === 'empty-measure')) return 'incomplete';
		if (complete) return 'complete';
		return 'incomplete';
	});
	const statusText = $derived(
		status === 'complete'
			? m.rhythm_measure_complete()
			: status === 'overfull'
				? m.rhythm_measure_overfull()
				: m.rhythm_measure_incomplete()
	);

	function formatNumber(value: number, digits = 2): string {
		return Number(value.toFixed(digits)).toString();
	}

	function signatureLabel(candidate: TimeSignature): string {
		return `${candidate.beats}/${candidate.beatUnit}`;
	}

	function selectSignature(candidate: TimeSignature) {
		signature = { ...candidate };
		items = [];
		oninteract?.();
	}

	function addValue(spec: RhythmValueSpec) {
		items = [...items, { ...spec }];
		oninteract?.();
	}

	function removeValue(index: number) {
		items = items.filter((_, itemIndex) => itemIndex !== index);
		oninteract?.();
	}

	function clear() {
		items = [];
		oninteract?.();
	}
</script>

<div class="flex flex-col gap-3" data-testid={testId}>
	<div class="flex flex-wrap items-center justify-between gap-2">
		<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
			{m.rhythm_measure_signature()}
		</span>
		<div class="flex flex-wrap gap-1.5" role="group" aria-label={m.rhythm_measure_signature()}>
			{#each SIGNATURES as candidate (`${candidate.beats}/${candidate.beatUnit}`)}
				<Button
					variant={signature.beats === candidate.beats && signature.beatUnit === candidate.beatUnit
						? 'default'
						: 'outline'}
					size="sm"
					aria-pressed={signature.beats === candidate.beats &&
						signature.beatUnit === candidate.beatUnit}
					onclick={() => selectSignature(candidate)}
					data-testid={`${testId}-signature-${candidate.beats}-${candidate.beatUnit}`}
				>
					{signatureLabel(candidate)}
				</Button>
			{/each}
		</div>
	</div>

	<div
		class="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-2 text-sm"
		data-testid={`${testId}-status`}
		data-state={status}
	>
		<span class="font-medium tabular-nums" data-testid={`${testId}-fill`}>
			{m.rhythm_measure_fill({ beats: formatNumber(totalBeats), capacity })}
		</span>
		<span
			class={[
				'text-xs font-medium',
				status === 'complete'
					? 'text-emerald-700 dark:text-emerald-300'
					: status === 'overfull'
						? 'text-red-700 dark:text-red-300'
						: 'text-muted-foreground'
			].join(' ')}
		>
			{statusText}
		</span>
	</div>

	<RhythmSequence
		values={items}
		{tempo}
		testId={`${testId}-sequence`}
		onRemove={removeValue}
		{oninteract}
	/>

	<div class="flex flex-col gap-2 rounded-lg border bg-card/60 p-3">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
				{m.rhythm_measure_palette()}
			</span>
			<Button
				variant="outline"
				size="sm"
				onclick={clear}
				data-testid={`${testId}-clear`}
				disabled={items.length === 0}
			>
				{m.rhythm_measure_clear()}
			</Button>
		</div>
		<div class="flex flex-wrap gap-1.5">
			{#each palette as spec (rhythmValueId(spec))}
				<Button
					variant="outline"
					size="sm"
					onclick={() => addValue(spec)}
					data-testid={`${testId}-add-${rhythmValueId(spec)}`}
				>
					{rhythmValueLabel(spec)}
					<span class="ml-1 text-xs text-muted-foreground tabular-nums">
						{formatNumber(rhythmValueBeats(spec))}
					</span>
				</Button>
			{/each}
		</div>
		<p class="text-xs text-muted-foreground">{m.rhythm_measure_hint()}</p>
	</div>
</div>
