<script lang="ts">
	import NoteButtons from './NoteButtons.svelte';
	import { NOTE_NAMES, type NoteName } from './mock-questions';

	type Accidental = '' | '♯' | '♭';

	let {
		questionId,
		selected = null,
		allowAccidentals = false,
		allowNatural = true,
		accidentalDisplay = 'symbols',
		verdict,
		disabled = false,
		onselect
	}: {
		questionId: string;
		selected?: string | null;
		allowAccidentals?: boolean;
		allowNatural?: boolean;
		accidentalDisplay?: 'full' | 'symbols';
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
			{ id: 'natural', value: '', symbol: '♮', full: 'Bécarre' },
			{ id: 'sharp', value: '♯', symbol: '♯', full: 'Dièse' },
			{ id: 'flat', value: '♭', symbol: '♭', full: 'Bémol' }
		];
		return allowNatural ? all : all.filter((item) => item.value !== '');
	});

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

<div class="flex flex-col gap-2" data-testid={`note-selector-${questionId}`}>
	<div class="flex flex-col gap-1.5">
		<p class="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
			Nom de la note
		</p>
		<NoteButtons
			selected={parsed.note ? [parsed.note] : []}
			{verdict}
			{disabled}
			prefix={questionId}
			ariaLabel="Nom de la note"
			onnoteclick={handleNoteClick}
		/>
	</div>
	{#if allowAccidentals}
		<div class="flex flex-col gap-1.5">
			<p class="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
				Altération
			</p>
			<div class="flex flex-wrap gap-1.5" role="group" aria-label="Altération">
				{#each accidentalButtons as item (item.id)}
					<button
						type="button"
						class={[
							'rounded-full border-2 px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
							activeAccidental === item.value
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent/70'
						]}
						aria-label={item.full}
						aria-pressed={activeAccidental === item.value}
						data-testid={`accidental-${questionId}-${item.id}`}
						onclick={() => chooseAccidental(item.value)}
					>
						{accidentalDisplay === 'full' ? item.full : item.symbol}
					</button>
				{/each}
			</div>
		</div>
	{/if}
</div>
