<script lang="ts">
	import NoteSelector from './NoteSelector.svelte';
	import AnswerButton from './AnswerButton.svelte';
	import { ANSWER_BUTTON_GROUP_CLASS, resolveAnswerButtonTone } from './answer-button-tone.ts';
	import type { ComponentProps } from 'svelte';
	type AnswerButtonTone = ComponentProps<typeof AnswerButton>['tone'];
	import * as ButtonGroup from '#lib/components/ui/button-group/index.ts';
	import { chordTypeLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import {
		CHORD_TYPE_IDS,
		isAnswerControlCompatible,
		type ChordSelectorComponent,
		type ChordType,
		type NoteName,
		type NoteNaming,
		type NoteSelectorComponent,
		type ParsedChordSelection,
		type Representation
	} from '#lib/domain/index.ts';

	let {
		selected = null,
		components = undefined,
		qualities = CHORD_TYPE_IDS,
		rootComponents = undefined,
		allowAccidentals = false,
		allowNatural = true,
		accidentalDisplay = 'symbols',
		noteNaming = 'letters',
		rootVerdict,
		rootAccidentalVerdict,
		qualityVerdict,
		correctRoot = null,
		correctQuality = null,
		disabled = false,
		representation = null,
		testIdPrefix = 'chord',
		onSelect
	}: {
		selected?: ParsedChordSelection | null;
		components?: readonly ChordSelectorComponent[];
		qualities?: readonly ChordType[];
		rootComponents?: readonly NoteSelectorComponent[];
		allowAccidentals?: boolean;
		allowNatural?: boolean;
		accidentalDisplay?: 'full' | 'symbols';
		noteNaming?: NoteNaming;
		rootVerdict?: boolean;
		rootAccidentalVerdict?: boolean;
		qualityVerdict?: boolean;
		correctRoot?: { name: NoteName; accidental?: number } | null;
		correctQuality?: ChordType | null;
		disabled?: boolean;
		representation?: Representation | null;
		testIdPrefix?: string;
		onSelect: (answer: ParsedChordSelection) => void;
	} = $props();

	const activeComponents = $derived<readonly ChordSelectorComponent[]>(
		Array.isArray(components) && components.length > 0 ? components : ['root', 'quality']
	);
	const showRoot = $derived(activeComponents.includes('root'));
	const showQuality = $derived(activeComponents.includes('quality'));
	const compatible = $derived(
		representation === null || isAnswerControlCompatible('chord-selector', representation)
	);

	function toneForQuality(quality: ChordType): AnswerButtonTone {
		return resolveAnswerButtonTone({
			selected: selected?.quality === quality,
			correct: qualityVerdict,
			showCorrect: qualityVerdict === false,
			expected: correctQuality === quality
		});
	}

	function selectRoot(root: ParsedChordSelection['root']) {
		if (disabled || !root) return;
		const next: ParsedChordSelection = { root };
		if (showQuality && selected?.quality !== undefined) next.quality = selected.quality;
		onSelect(next);
	}

	function selectQuality(quality: ChordType) {
		if (disabled) return;
		const next: ParsedChordSelection = { quality };
		if (showRoot && selected?.root !== undefined) next.root = selected.root;
		onSelect(next);
	}
</script>

<div
	class="flex flex-col gap-3"
	data-testid={`${testIdPrefix}-control`}
	data-disabled={disabled ? 'true' : 'false'}
>
	{#if !compatible}
		<p class="text-sm font-medium text-destructive" data-testid="chord-selector-incompatible">
			{m.answer_control_incompatible()}
		</p>
	{:else}
		{#if showRoot}
			<div class="flex flex-col gap-1.5">
				<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{m.chord_selector_root()}
				</span>
				<NoteSelector
					selected={selected?.root ?? null}
					components={rootComponents}
					allowAccidentals={allowAccidentals || rootComponents?.includes('accidental') === true}
					{allowNatural}
					{accidentalDisplay}
					{noteNaming}
					noteVerdict={rootVerdict}
					accidentalVerdict={rootAccidentalVerdict}
					correctNoteName={correctRoot?.name ?? null}
					correctAccidental={correctRoot?.accidental ?? null}
					{disabled}
					testIdPrefix={`${testIdPrefix}-root`}
					onSelect={selectRoot}
				/>
			</div>
		{/if}
		{#if showQuality}
			<div class="flex flex-col gap-1.5">
				<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{m.chord_selector_quality()}
				</span>
				<ButtonGroup.Root class={ANSWER_BUTTON_GROUP_CLASS} aria-label={m.chord_selector_quality()}>
					{#each qualities as quality (quality)}
						<AnswerButton
							tone={toneForQuality(quality)}
							aria-pressed={selected?.quality === quality}
							{disabled}
							data-testid={`${testIdPrefix}-quality-${quality}`}
							onclick={() => selectQuality(quality)}
						>
							{chordTypeLabel(quality)}
						</AnswerButton>
					{/each}
				</ButtonGroup.Root>
			</div>
		{/if}
	{/if}
</div>
