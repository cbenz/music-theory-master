<script lang="ts">
	import * as ButtonGroup from '#lib/components/ui/button-group/index.ts';
	import AnswerButton from './AnswerButton.svelte';
	import NoteButtons from './NoteButtons.svelte';
	import type { AnswerButtonTone } from './answer-button-styles';
	import {
		composeNoteAnswer,
		splitNoteAnswer,
		type NoteAccidental,
		type NoteName
	} from './mock-questions';

	let {
		questionId,
		selected = null,
		allowAccidentals = false,
		allowNatural = true,
		accidentalDisplay = 'symbols',
		layout = 'inline',
		showSubtitles = false,
		noteVerdict,
		accidentalVerdict,
		disabled = false,
		onselect
	}: {
		questionId: string;
		selected?: string | null;
		allowAccidentals?: boolean;
		allowNatural?: boolean;
		accidentalDisplay?: 'full' | 'symbols';
		layout?: 'inline' | 'stacked';
		showSubtitles?: boolean;
		noteVerdict?: boolean;
		accidentalVerdict?: boolean;
		disabled?: boolean;
		onselect: (value: string, complete?: boolean) => void;
	} = $props();

	let chosenAccidental = $state<NoteAccidental | null>(null);

	const parsed = $derived(splitNoteAnswer(selected));
	const activeAccidental = $derived<NoteAccidental | null>(
		chosenAccidental ?? (parsed.note && parsed.accidental !== '' ? parsed.accidental : null)
	);

	const accidentalButtons = $derived.by(() => {
		const all: readonly {
			id: string;
			value: NoteAccidental;
			symbol: string;
			full: string;
		}[] = [
			{ id: 'flat', value: '♭', symbol: '♭', full: 'Bémol' },
			{ id: 'natural', value: '', symbol: '♮', full: 'Bécarre' },
			{ id: 'sharp', value: '♯', symbol: '♯', full: 'Dièse' }
		];
		return allowNatural ? all : all.filter((item) => item.value !== '');
	});

	function accidentalTone(value: NoteAccidental): AnswerButtonTone {
		if (activeAccidental !== value) return 'default';
		if (parsed.note && accidentalVerdict === true) return 'correct';
		if (parsed.note && accidentalVerdict === false) return 'incorrect';
		return 'selected';
	}

	function handleNoteClick(note: NoteName) {
		if (disabled) return;
		const accidental = chosenAccidental ?? parsed.accidental;
		const complete = !allowAccidentals || chosenAccidental !== null || parsed.accidental !== '';
		onselect(composeNoteAnswer(note, accidental), complete);
	}

	function chooseAccidental(accidental: NoteAccidental) {
		if (disabled || !allowAccidentals) return;
		chosenAccidental = accidental;
		if (parsed.note) {
			onselect(composeNoteAnswer(parsed.note, accidental), true);
		}
	}
</script>

{#snippet accidentalGroup()}
	<ButtonGroup.Root class="flex-wrap gap-1.5" aria-label="Altération">
		{#each accidentalButtons as item (item.id)}
			<AnswerButton
				tone={accidentalTone(item.value)}
				aria-label={item.full}
				aria-pressed={activeAccidental === item.value}
				data-testid={`accidental-${questionId}-${item.id}`}
				onclick={() => chooseAccidental(item.value)}
			>
				{accidentalDisplay === 'full' ? item.full : item.symbol}
			</AnswerButton>
		{/each}
	</ButtonGroup.Root>
{/snippet}

<ButtonGroup.Root
	class={layout === 'inline' ? 'flex-wrap items-center gap-10' : 'flex-col items-start gap-2'}
	data-testid={`note-selector-${questionId}`}
>
	{#if showSubtitles}
		<span class="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
			Nom de la note
		</span>
	{/if}
	<NoteButtons
		selected={parsed.note ? [parsed.note] : []}
		verdict={noteVerdict}
		{disabled}
		prefix={questionId}
		ariaLabel="Nom de la note"
		onnoteclick={handleNoteClick}
	/>
	{#if allowAccidentals}
		{#if layout === 'stacked'}
			<div class="flex flex-col gap-1.5">
				{#if showSubtitles}
					<span class="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
						Altération
					</span>
				{/if}
				{@render accidentalGroup()}
			</div>
		{:else}
			{#if showSubtitles}
				<span class="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
					Altération
				</span>
			{/if}
			{@render accidentalGroup()}
		{/if}
	{/if}
</ButtonGroup.Root>
