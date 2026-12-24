<script lang="ts">
	import { untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		RHYTHM_TEMPO_MAX,
		RHYTHM_TEMPO_MIN,
		RHYTHM_VALUE_LIBRARY,
		rhythmValueId,
		rhythmValueNotation,
		type RhythmValueSpec
	} from '#lib/domain/index.ts';
	import { rhythmValueLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import RhythmSequence from './RhythmSequence.svelte';

	let {
		values,
		tempo = 80,
		notation = false,
		editable = false,
		palette,
		showTempo = false,
		testId = 'rhythm-pattern',
		oninteract
	}: {
		values: readonly RhythmValueSpec[];
		tempo?: number;
		notation?: boolean;
		editable?: boolean;
		palette?: readonly RhythmValueSpec[];
		showTempo?: boolean;
		testId?: string;
		oninteract?: () => void;
	} = $props();

	let items = $state<RhythmValueSpec[]>(untrack(() => values.map((spec) => ({ ...spec }))));
	let currentTempo = $state(untrack(() => tempo));
	const paletteItems = $derived(palette && palette.length > 0 ? palette : RHYTHM_VALUE_LIBRARY);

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

	function handleTempoInput(event: Event & { currentTarget: HTMLInputElement }) {
		currentTempo = Number(event.currentTarget.value);
		oninteract?.();
	}
</script>

<div class="flex flex-col gap-3" data-testid={testId}>
	<RhythmSequence
		values={items}
		tempo={currentTempo}
		{notation}
		{oninteract}
		onRemove={editable ? removeValue : undefined}
		testId={`${testId}-sequence`}
	/>

	{#if showTempo}
		<div class="flex flex-col gap-1.5">
			<div class="flex items-center justify-between gap-2 text-sm">
				<label for={`${testId}-tempo`} class="font-medium text-muted-foreground">
					{m.rhythm_tempo_label()}
				</label>
				<output class="font-semibold tabular-nums" data-testid={`${testId}-tempo-value`}>
					{m.rhythm_tempo_bpm({ tempo: currentTempo })}
				</output>
			</div>
			<input
				id={`${testId}-tempo`}
				type="range"
				min={RHYTHM_TEMPO_MIN}
				max={RHYTHM_TEMPO_MAX}
				step="1"
				value={currentTempo}
				oninput={handleTempoInput}
				class="h-2 w-full cursor-default accent-primary"
				aria-label={m.rhythm_tempo_label()}
				data-testid={`${testId}-tempo`}
			/>
		</div>
	{/if}

	{#if editable}
		<div class="flex flex-col gap-2 rounded-lg border bg-muted/20 p-3">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{m.rhythm_pattern_palette()}
				</span>
				<Button
					variant="outline"
					size="sm"
					onclick={clear}
					data-testid={`${testId}-clear`}
					disabled={items.length === 0}
				>
					{m.rhythm_pattern_clear()}
				</Button>
			</div>
			<div class="flex flex-wrap gap-1.5">
				{#each paletteItems as spec (rhythmValueId(spec))}
					<Button
						variant="outline"
						size="sm"
						onclick={() => addValue(spec)}
						data-testid={`${testId}-add-${rhythmValueId(spec)}`}
					>
						{#if notation}
							<span class="mr-1" aria-hidden="true">{rhythmValueNotation(spec)}</span>
						{/if}
						{rhythmValueLabel(spec)}
					</Button>
				{/each}
			</div>
			<p class="text-xs text-muted-foreground">{m.rhythm_pattern_hint()}</p>
		</div>
	{/if}
</div>
