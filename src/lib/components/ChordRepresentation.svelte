<script lang="ts">
	import NoteName from '#lib/components/NoteName.svelte';
	import { Play } from '@lucide/svelte';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import PianoKeyboard from '#lib/components/representations/PianoKeyboard.svelte';
	import PianoRoll from '#lib/components/representations/PianoRoll.svelte';
	import StaffNotation from '#lib/components/representations/StaffNotation.svelte';
	import {
		createSpelledNote,
		normalizeRepresentation,
		type Chord,
		type ChordNote,
		type NoteNaming,
		type Representation
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		representation,
		notes = undefined,
		chord = null,
		showPlayButton = true,
		playable = true,
		playLabel = null,
		noteNaming = 'letters',
		disabled = false,
		selectable = false,
		editable = false,
		selectedIds: selectedIdsProp = undefined,
		onNoteSelect,
		class: className = ''
	}: {
		representation: Representation;
		notes?: ChordNote[];
		chord?: Chord | null;
		showPlayButton?: boolean;
		playable?: boolean;
		playLabel?: string | null;
		noteNaming?: NoteNaming;
		disabled?: boolean;
		selectable?: boolean;
		editable?: boolean;
		selectedIds?: readonly string[];
		onNoteSelect?: (note: ChordNote) => void;
		class?: string;
	} = $props();

	const audio = getAudioPort();
	const canonical = $derived(normalizeRepresentation(representation));
	const displayedNotes = $derived(notes ?? chord?.inversionNotes ?? []);
	const selectedIds = $derived(selectedIdsProp ?? displayedNotes.map((note) => note.id));
	const activeIds = $derived(new Set(selectedIds));
	const canSelect = $derived(selectable && !disabled && onNoteSelect !== undefined);
	const representedNotes = $derived(
		displayedNotes.map((note) => createSpelledNote(note.letter, note.accidental, note.octave))
	);
	const staffNotes = $derived(
		displayedNotes.map((note) => ({
			id: note.id,
			name: note.letter,
			accidental: note.accidental,
			octave: note.octave
		}))
	);

	function play() {
		if (disabled || !playable || displayedNotes.length === 0) return;
		audio.playChordNotes(displayedNotes);
	}

	function selectNote(noteId: string) {
		if (!canSelect) return;
		const note = displayedNotes.find((candidate) => candidate.id === noteId);
		if (note) onNoteSelect?.(note);
	}
</script>

<div
	class={['flex flex-col gap-3', className]}
	data-testid="chord-representation"
	data-selectable={selectable ? 'true' : 'false'}
	data-editable={editable ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
>
	{#if canonical === 'staff'}
		<StaffNotation
			notes={staffNotes}
			{selectedIds}
			{disabled}
			{selectable}
			{editable}
			chord
			containerTestId="note-representation-staff"
			onNoteSelect={selectNote}
		/>
	{:else if canonical === 'keyboard'}
		<div class="flex flex-col gap-3">
			<PianoKeyboard
				notes={representedNotes}
				{selectedIds}
				{disabled}
				{selectable}
				{editable}
				allowAllKeys
				{noteNaming}
				testIdPrefix="chord-representation-key"
				containerTestId="chord-representation-keyboard"
				onNoteSelect={(note: { id: string }) => selectNote(note.id)}
			/>
			<div
				class={['flex flex-wrap gap-1.5', disabled ? 'opacity-60' : '']}
				data-testid="chord-representation-notes"
			>
				{#each displayedNotes as note (note.id)}
					<span
						class={[
							'rounded-full border px-2.5 py-0.5 text-xs font-medium',
							activeIds.has(note.id)
								? 'border-primary bg-primary/10 text-foreground'
								: 'bg-card text-muted-foreground'
						]}
						data-note-id={note.id}
					>
						<NoteName note={`${note.spelling}${note.octave}`} />
					</span>
				{/each}
			</div>
		</div>
	{:else if canonical === 'piano-roll'}
		<PianoRoll
			notes={representedNotes}
			{selectedIds}
			{disabled}
			{selectable}
			{editable}
			showNoteNames
			{noteNaming}
			testIdPrefix="chord-representation-cell"
			containerTestId="chord-representation-roll"
			onNoteSelect={(note: { id: string }) => selectNote(note.id)}
		/>
	{:else if canonical === 'degrees'}
		<div
			class={['flex flex-wrap gap-2', disabled ? 'opacity-60' : '']}
			data-testid="chord-representation-degrees"
		>
			{#each displayedNotes as note (note.id)}
				<button
					type="button"
					class={[
						'flex min-w-16 flex-col items-center gap-0.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
						activeIds.has(note.id) ? 'border-primary bg-primary/10' : 'border-border bg-card',
						canSelect ? 'cursor-pointer hover:bg-accent/60' : 'cursor-default'
					]}
					aria-pressed={activeIds.has(note.id)}
					disabled={disabled || !canSelect}
					data-note-id={note.id}
					onclick={() => selectNote(note.id)}
				>
					<span class="text-base font-semibold">{note.chordDegree}</span>
					<span class="text-[0.68rem] text-muted-foreground">
						<NoteName note={`${note.spelling}${note.octave}`} />
					</span>
				</button>
			{/each}
		</div>
	{:else if canonical === 'audio'}
		<div
			class={[
				'flex items-center justify-center rounded-lg border border-dashed bg-muted/40 p-6 text-sm text-muted-foreground',
				disabled ? 'opacity-60' : ''
			]}
			data-testid="chord-representation-audio"
		>
			{m.representation_audio()}
		</div>
	{:else}
		<div
			class={['flex flex-wrap gap-2', disabled ? 'opacity-60' : '']}
			data-testid={`chord-representation-${canonical}`}
		>
			{#each displayedNotes as note (note.id)}
				<button
					type="button"
					class={[
						'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
						activeIds.has(note.id) ? 'border-primary bg-primary/10' : 'border-border bg-card',
						canSelect ? 'cursor-pointer hover:bg-accent/60' : 'cursor-default'
					]}
					aria-pressed={activeIds.has(note.id)}
					disabled={disabled || !canSelect}
					data-note-id={note.id}
					onclick={() => selectNote(note.id)}
				>
					<NoteName note={`${note.spelling}${note.octave}`} />
				</button>
			{/each}
		</div>
	{/if}

	{#if showPlayButton && playable && displayedNotes.length > 0}
		<div>
			<button
				type="button"
				class="inline-flex items-center gap-1.5 rounded-md border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
				data-testid="chord-representation-play"
				{disabled}
				onclick={play}
			>
				<Play class="h-4 w-4" aria-hidden="true" />
				{playLabel ?? m.explore_chords_play_chord()}
			</button>
		</div>
	{/if}
</div>
