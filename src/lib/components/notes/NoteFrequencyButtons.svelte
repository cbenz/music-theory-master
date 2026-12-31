<script lang="ts">
	import NoteName from '#lib/components/NoteName.svelte';
	import { untrack } from 'svelte';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import {
		formatFrequencyHz,
		noteFrequencyHz,
		spelledNoteFromId,
		type NoteNaming
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		notes = ['A3', 'C4', 'D4', 'E4', 'G4', 'A4', 'B4', 'C5'],
		initialNoteId = 'A4',
		showHz: initialShowHz = true,
		naming = 'letters'
	}: {
		notes?: string[];
		initialNoteId?: string;
		showHz?: boolean;
		naming?: NoteNaming;
	} = $props();

	const audio = getAudioPort();
	let selectedId = $state(
		untrack(() => (notes.includes(initialNoteId) ? initialNoteId : (notes[0] ?? 'A4')))
	);
	let showHz = $state(untrack(() => initialShowHz));
	const selectedFrequency = $derived(noteFrequencyHz(selectedId));
	const noteEntries = $derived(
		notes.map((noteId) => ({ noteId, frequency: noteFrequencyHz(noteId) }))
	);

	function select(noteId: string) {
		selectedId = noteId;
		const note = spelledNoteFromId(noteId);
		if (note) audio.playNote(note);
	}
</script>

<div
	class="flex flex-col gap-4 rounded-lg border bg-secondary/30 p-4"
	data-testid="note-frequency-buttons-block"
>
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex flex-wrap items-baseline gap-2" data-testid="note-frequency-readout">
			<span class="text-xl font-semibold" data-testid="note-frequency-selected">
				<NoteName note={selectedId} {naming} />
			</span>
			{#if showHz && selectedFrequency !== undefined}
				<span class="text-sm text-muted-foreground" data-testid="note-frequency-selected-hz">
					{formatFrequencyHz(selectedFrequency)} Hz
				</span>
			{/if}
		</div>
		<label for="note-frequency-hz-switch" class="flex items-center gap-2 text-sm font-medium">
			<Switch
				id="note-frequency-hz-switch"
				bind:checked={showHz}
				data-testid="note-frequency-hz-toggle"
			/>
			<span>{m.notes_show_hz()}</span>
		</label>
	</div>

	<div class="flex flex-wrap gap-2" role="group" aria-label={m.notes_frequency_note_hz_label()}>
		{#each noteEntries as { noteId, frequency } (noteId)}
			<button
				type="button"
				aria-pressed={selectedId === noteId}
				data-testid={`note-frequency-button-${noteId}`}
				onclick={() => select(noteId)}
				class={[
					'flex min-w-16 cursor-default flex-col items-center gap-0.5 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
					selectedId === noteId
						? 'border-primary bg-accent text-foreground'
						: 'border-border bg-card text-foreground hover:bg-accent/60'
				]}
			>
				<span><NoteName note={noteId} {naming} /></span>
				{#if showHz && frequency !== undefined}
					<span class="text-[0.7rem] font-normal text-muted-foreground">
						{formatFrequencyHz(frequency)} Hz
					</span>
				{/if}
			</button>
		{/each}
	</div>

	<p class="text-xs text-muted-foreground" data-testid="note-frequency-hint">
		{m.notes_frequency_note_hz_label()} : {formatFrequencyHz(selectedFrequency ?? 0)} Hz
	</p>
</div>
