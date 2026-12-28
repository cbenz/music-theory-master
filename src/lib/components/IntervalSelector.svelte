<script lang="ts">
	import AnswerButton from './AnswerButton.svelte';
	import type { ComponentProps } from 'svelte';
	type AnswerButtonTone = ComponentProps<typeof AnswerButton>['tone'];
	import * as ButtonGroup from '#lib/components/ui/button-group/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import {
		INTERVAL_QUALITIES,
		isAnswerControlCompatible,
		isIntervalQualityCompatible,
		type IntervalQuality,
		type IntervalSelectorComponent,
		type ParsedIntervalSelection,
		type Representation,
		type SimpleIntervalNumber
	} from '#lib/domain/index.ts';

	const DEFAULT_NUMBERS: readonly SimpleIntervalNumber[] = [1, 2, 3, 4, 5, 6, 7, 8];

	let {
		selected = null,
		components = undefined,
		numbers = DEFAULT_NUMBERS,
		qualities = INTERVAL_QUALITIES,
		numberVerdict,
		qualityVerdict,
		correctNumber = null,
		correctQuality = null,
		disabled = false,
		representation = null,
		testIdPrefix = 'interval',
		onSelect
	}: {
		selected?: ParsedIntervalSelection | null;
		components?: readonly IntervalSelectorComponent[];
		numbers?: readonly SimpleIntervalNumber[];
		qualities?: readonly IntervalQuality[];
		numberVerdict?: boolean;
		qualityVerdict?: boolean;
		correctNumber?: SimpleIntervalNumber | null;
		correctQuality?: IntervalQuality | null;
		disabled?: boolean;
		representation?: Representation | null;
		testIdPrefix?: string;
		onSelect: (answer: ParsedIntervalSelection) => void;
	} = $props();

	const activeComponents = $derived<readonly IntervalSelectorComponent[]>(
		Array.isArray(components) && components.length > 0 ? components : ['number', 'quality']
	);
	const showNumber = $derived(activeComponents.includes('number'));
	const showQuality = $derived(activeComponents.includes('quality'));
	const selectedNumber = $derived(selected?.number ?? null);
	const selectedQuality = $derived(selected?.quality ?? null);
	const invalidCombination = $derived(
		selectedNumber !== null &&
			selectedQuality !== null &&
			!isIntervalQualityCompatible(selectedNumber, selectedQuality)
	);
	const compatible = $derived(
		representation === null || isAnswerControlCompatible('interval-selector', representation)
	);

	const numberLabels: Record<SimpleIntervalNumber, string> = {
		1: m.interval_number_1(),
		2: m.interval_number_2(),
		3: m.interval_number_3(),
		4: m.interval_number_4(),
		5: m.interval_number_5(),
		6: m.interval_number_6(),
		7: m.interval_number_7(),
		8: m.interval_number_8()
	};

	const qualityLabels: Record<IntervalQuality, string> = {
		perfect: m.interval_quality_perfect(),
		major: m.interval_quality_major(),
		minor: m.interval_quality_minor(),
		augmented: m.interval_quality_augmented(),
		diminished: m.interval_quality_diminished()
	};

	function numberDisabled(number: SimpleIntervalNumber): boolean {
		return (
			disabled ||
			(selectedQuality !== null && !isIntervalQualityCompatible(number, selectedQuality))
		);
	}

	function qualityDisabled(quality: IntervalQuality): boolean {
		return (
			disabled || (selectedNumber !== null && !isIntervalQualityCompatible(selectedNumber, quality))
		);
	}

	function toneForNumber(number: SimpleIntervalNumber): AnswerButtonTone {
		if (selectedNumber === number) {
			if (numberVerdict === true) return 'correct';
			if (numberVerdict === false) return 'incorrect';
			return 'selected';
		}
		if (numberVerdict === false && correctNumber === number) return 'correct';
		return 'default';
	}

	function toneForQuality(quality: IntervalQuality): AnswerButtonTone {
		if (selectedQuality === quality) {
			if (qualityVerdict === true) return 'correct';
			if (qualityVerdict === false) return 'incorrect';
			return 'selected';
		}
		if (qualityVerdict === false && correctQuality === quality) return 'correct';
		return 'default';
	}

	function selectNumber(number: SimpleIntervalNumber) {
		if (numberDisabled(number)) return;
		const next: ParsedIntervalSelection = { number };
		if (
			showQuality &&
			selectedQuality !== null &&
			isIntervalQualityCompatible(number, selectedQuality)
		) {
			next.quality = selectedQuality;
		}
		onSelect(next);
	}

	function selectQuality(quality: IntervalQuality) {
		if (qualityDisabled(quality)) return;
		const next: ParsedIntervalSelection = { quality };
		if (
			showNumber &&
			selectedNumber !== null &&
			isIntervalQualityCompatible(selectedNumber, quality)
		) {
			next.number = selectedNumber;
		}
		onSelect(next);
	}
</script>

<div
	class="flex flex-wrap items-center gap-2"
	data-testid={`interval-selector-${testIdPrefix}`}
	data-disabled={disabled ? 'true' : 'false'}
>
	{#if !compatible}
		<p class="text-sm font-medium text-destructive" data-testid="interval-selector-incompatible">
			{m.answer_control_incompatible()}
		</p>
	{:else}
		{#if showNumber}
			<ButtonGroup.Root class="flex flex-wrap" aria-label={m.interval_selector_number()}>
				{#each numbers as number (number)}
					<AnswerButton
						tone={toneForNumber(number)}
						aria-pressed={selectedNumber === number}
						aria-label={numberLabels[number]}
						disabled={numberDisabled(number)}
						data-testid={`${testIdPrefix}-number-${number}`}
						onclick={() => selectNumber(number)}
					>
						{numberLabels[number]}
					</AnswerButton>
				{/each}
			</ButtonGroup.Root>
		{/if}
		{#if showQuality}
			<ButtonGroup.Root class="flex flex-wrap" aria-label={m.interval_selector_quality()}>
				{#each qualities as quality (quality)}
					<AnswerButton
						tone={toneForQuality(quality)}
						aria-pressed={selectedQuality === quality}
						aria-label={qualityLabels[quality]}
						disabled={qualityDisabled(quality)}
						data-testid={`${testIdPrefix}-quality-${quality}`}
						onclick={() => selectQuality(quality)}
					>
						{qualityLabels[quality]}
					</AnswerButton>
				{/each}
			</ButtonGroup.Root>
		{/if}
		{#if invalidCombination}
			<p class="text-sm font-medium text-destructive" data-testid="interval-selector-invalid">
				{m.interval_selector_invalid_combination()}
			</p>
		{/if}
	{/if}
</div>
