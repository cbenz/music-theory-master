<script lang="ts">
	import AnswerButton from './AnswerButton.svelte';
	import type { ComponentProps } from 'svelte';
	type AnswerButtonTone = ComponentProps<typeof AnswerButton>['tone'];
	import * as ButtonGroup from '#lib/components/ui/button-group/index.ts';
	import { noteNamesForNaming } from '#lib/i18n/question-labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import {
		isAnswerControlCompatible,
		type NoteName,
		type NoteNaming,
		type NoteSelectorComponent,
		type Representation
	} from '#lib/domain/index.ts';

	type NoteSelectorAnswer = { name?: NoteName; accidental?: number };

	let {
		selected = null,
		components = undefined,
		allowAccidentals = false,
		allowNatural = true,
		accidentalDisplay = 'symbols',
		noteNaming = 'letters',
		noteVerdict,
		accidentalVerdict,
		correctNoteName = null,
		correctAccidental = null,
		disabled = false,
		representation = null,
		testIdPrefix = 'note',
		onSelect
	}: {
		selected?: NoteSelectorAnswer | null;
		/** Components to show; defaults to the letter plus accidental when allowed. */
		components?: readonly NoteSelectorComponent[];
		allowAccidentals?: boolean;
		allowNatural?: boolean;
		accidentalDisplay?: 'full' | 'symbols';
		noteNaming?: NoteNaming;
		noteVerdict?: boolean;
		accidentalVerdict?: boolean;
		/** Expected answer highlighted on a wrong quiz attempt. */
		correctNoteName?: NoteName | null;
		correctAccidental?: number | null;
		disabled?: boolean;
		representation?: Representation | null;
		testIdPrefix?: string;
		onSelect: (answer: NoteSelectorAnswer) => void;
	} = $props();

	let chosenAccidental = $state<number | null>(null);

	const explicitComponents = $derived(Array.isArray(components) && components.length > 0);
	const activeComponents = $derived<readonly NoteSelectorComponent[]>(
		explicitComponents && components
			? components
			: allowAccidentals
				? ['letter', 'accidental']
				: ['letter']
	);
	const showLetter = $derived(activeComponents.includes('letter'));
	const showAccidental = $derived(activeComponents.includes('accidental'));

	const noteNames = $derived(noteNamesForNaming(noteNaming));
	const activeAccidental = $derived(
		chosenAccidental ?? (selected?.accidental !== undefined ? selected.accidental : null)
	);
	const accidentals = $derived.by(() => {
		const all = [
			{ id: 'flat', value: -1, symbol: '♭', full: m.accidental_flat() },
			{ id: 'natural', value: 0, symbol: '♮', full: m.accidental_natural() },
			{ id: 'sharp', value: 1, symbol: '♯', full: m.accidental_sharp() }
		];
		return allowNatural ? all : all.filter((item) => item.value !== 0);
	});

	function toneForNote(name: NoteName): AnswerButtonTone {
		if (selected?.name === name) {
			if (noteVerdict === true) return 'correct';
			if (noteVerdict === false) return 'incorrect';
			return 'selected';
		}
		if (noteVerdict === false && correctNoteName === name) return 'correct';
		return 'default';
	}

	function toneForAccidental(value: number): AnswerButtonTone {
		if (activeAccidental === value && (selected !== null || chosenAccidental !== null)) {
			if (accidentalVerdict === true) return 'correct';
			if (accidentalVerdict === false) return 'incorrect';
			return 'selected';
		}
		if (accidentalVerdict === false && correctAccidental === value) return 'correct';
		return 'default';
	}

	const compatible = $derived(
		representation === null || isAnswerControlCompatible('note-selector', representation)
	);

	function selectNote(name: NoteName) {
		if (disabled || !showLetter) return;
		if (!explicitComponents && !showAccidental) {
			onSelect({ name, accidental: 0 });
			return;
		}
		if (!showAccidental) {
			onSelect({ name });
			return;
		}
		const accidental = chosenAccidental ?? selected?.accidental;
		onSelect(accidental === undefined ? { name } : { name, accidental });
	}

	function selectAccidental(value: number) {
		if (disabled || !showAccidental) return;
		chosenAccidental = value;
		if (selected?.name) {
			onSelect({ name: selected.name, accidental: value });
		} else {
			onSelect({ accidental: value });
		}
	}
</script>

<div
	class="flex flex-wrap items-center gap-2"
	data-testid={`note-selector-${testIdPrefix}`}
	data-disabled={disabled ? 'true' : 'false'}
>
	{#if !compatible}
		<p class="text-sm font-medium text-destructive" data-testid="note-selector-incompatible">
			{m.answer_control_incompatible()}
		</p>
	{:else}
		{#if showLetter}
			<ButtonGroup.Root class="flex flex-wrap" aria-label={m.note_selector_note_name()}>
				{#each noteNames as note (note.name)}
					<AnswerButton
						tone={toneForNote(note.name)}
						aria-pressed={selected?.name === note.name}
						aria-label={note.label}
						{disabled}
						data-testid={`note-${testIdPrefix}-${note.name}`}
						onclick={() => selectNote(note.name)}
					>
						{note.label}
					</AnswerButton>
				{/each}
			</ButtonGroup.Root>
		{/if}
		{#if showAccidental}
			<ButtonGroup.Root class="flex flex-wrap" aria-label={m.note_selector_accidental()}>
				{#each accidentals as item (item.id)}
					<AnswerButton
						tone={toneForAccidental(item.value)}
						aria-pressed={activeAccidental === item.value}
						aria-label={item.full}
						{disabled}
						data-testid={`accidental-${testIdPrefix}-${item.id}`}
						onclick={() => selectAccidental(item.value)}
					>
						{accidentalDisplay === 'full' ? item.full : item.symbol}
					</AnswerButton>
				{/each}
			</ButtonGroup.Root>
		{/if}
	{/if}
</div>
