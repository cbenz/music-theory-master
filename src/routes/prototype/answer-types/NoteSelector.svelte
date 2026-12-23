<script lang="ts">
	import NoteKeyboard from './NoteKeyboard.svelte';
	import { NOTE_NAMES, type NoteName } from './mock-questions';

	type Accidental = '' | '♯' | '♭';

	let {
		questionId,
		selected = null,
		allowAccidentals = false,
		verdict,
		disabled = false,
		onselect
	}: {
		questionId: string;
		selected?: string | null;
		allowAccidentals?: boolean;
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

	const accidentalButtons: readonly { id: string; value: Accidental; label: string }[] = [
		{ id: 'natural', value: '', label: '♮ Bécarre' },
		{ id: 'sharp', value: '♯', label: '♯ Dièse' },
		{ id: 'flat', value: '♭', label: '♭ Bémol' }
	];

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
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex flex-wrap items-center gap-1.5">
			{#if allowAccidentals}
				<span class="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
					Altération
				</span>
				{#each accidentalButtons as item (item.id)}
					<button
						type="button"
						class={[
							'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
							activeAccidental === item.value
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-border bg-card text-foreground hover:bg-accent/70'
						]}
						aria-pressed={activeAccidental === item.value}
						data-testid={`accidental-${questionId}-${item.id}`}
						onclick={() => chooseAccidental(item.value)}
					>
						{item.label}
					</button>
				{/each}
			{/if}
		</div>
		<span class="text-xs text-muted-foreground" data-testid={`note-selected-${questionId}`}>
			Note : <strong class="text-foreground">{selected ?? '∅'}</strong>
		</span>
	</div>
	<NoteKeyboard
		selected={parsed.note ? [parsed.note] : []}
		{verdict}
		{disabled}
		prefix={questionId}
		onnoteclick={handleNoteClick}
	/>
</div>
