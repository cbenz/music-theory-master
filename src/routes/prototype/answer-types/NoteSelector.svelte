<script lang="ts">
	import NoteButtons from './NoteButtons.svelte';
	import { noteInputButtonClass, type NoteInputTone } from './note-input-styles';
	import { NOTE_NAMES, type NoteName } from './mock-questions';

	type Accidental = '' | '♯' | '♭';

	let {
		questionId,
		selected = null,
		allowAccidentals = false,
		allowNatural = true,
		accidentalDisplay = 'symbols',
		layout = 'inline',
		showSubtitles = false,
		verdict,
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
		verdict?: boolean;
		disabled?: boolean;
		onselect: (value: string) => void;
	} = $props();

	let pendingAccidental = $state<Accidental>('');

	function parseNote(value: string | null): { note: NoteName | null; accidental: Accidental } {
		if (!value) return { note: null, accidental: '' };
		const accidental: Accidental = value.endsWith('♯') ? '♯' : value.endsWith('♭') ? '♭' : '';
		const base = accidental ? value.slice(0, -1) : value;
		const note = NOTE_NAMES.includes(base as NoteName) ? (base as NoteName) : null;
		return { note, accidental };
	}

	const parsed = $derived(parseNote(selected));
	const activeAccidental = $derived<Accidental>(
		parsed.note ? parsed.accidental : pendingAccidental
	);

	const accidentalButtons = $derived.by(() => {
		const all: readonly { id: string; value: Accidental; symbol: string; full: string }[] = [
			{ id: 'flat', value: '♭', symbol: '♭', full: 'Bémol' },
			{ id: 'natural', value: '', symbol: '♮', full: 'Bécarre' },
			{ id: 'sharp', value: '♯', symbol: '♯', full: 'Dièse' }
		];
		return allowNatural ? all : all.filter((item) => item.value !== '');
	});

	function accidentalTone(value: Accidental): NoteInputTone {
		if (activeAccidental !== value) return 'default';
		if (parsed.note && verdict === true) return 'correct';
		if (parsed.note && verdict === false) return 'incorrect';
		return 'selected';
	}

	function handleNoteClick(note: NoteName) {
		if (disabled) return;
		const accidental = parsed.note ? parsed.accidental : pendingAccidental;
		onselect(`${note}${accidental}`);
		pendingAccidental = '';
	}

	function chooseAccidental(accidental: Accidental) {
		if (disabled || !allowAccidentals) return;
		if (parsed.note) {
			onselect(`${parsed.note}${accidental}`);
		} else {
			pendingAccidental = accidental;
		}
	}
</script>

{#snippet accidentalGroup()}
	<div class="flex flex-wrap gap-1.5" role="group" aria-label="Altération">
		{#each accidentalButtons as item (item.id)}
			<button
				type="button"
				class={noteInputButtonClass(accidentalTone(item.value))}
				aria-label={item.full}
				aria-pressed={activeAccidental === item.value}
				data-testid={`accidental-${questionId}-${item.id}`}
				onclick={() => chooseAccidental(item.value)}
			>
				{accidentalDisplay === 'full' ? item.full : item.symbol}
			</button>
		{/each}
	</div>
{/snippet}

<div
	class={['flex gap-2', layout === 'inline' ? 'flex-wrap items-center' : 'flex-col items-start']}
	data-testid={`note-selector-${questionId}`}
>
	{#if showSubtitles}
		<span class="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
			Nom de la note
		</span>
	{/if}
	<NoteButtons
		selected={parsed.note ? [parsed.note] : []}
		{verdict}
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
</div>
