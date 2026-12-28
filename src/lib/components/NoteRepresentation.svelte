<script lang="ts">
	import { onDestroy } from 'svelte';
	import NoteName from '#lib/components/NoteName.svelte';
	import { Play } from '@lucide/svelte';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import { createAuditionPlayer } from '#lib/audio/audition-player.svelte.ts';
	import PianoKeyboard from '#lib/components/representations/PianoKeyboard.svelte';
	import type { RepresentationNote } from '#lib/components/representations/piano-layout.ts';
	import PianoRoll from '#lib/components/representations/PianoRoll.svelte';
	import StaffNotation from '#lib/components/representations/StaffNotation.svelte';
	import {
		normalizeRepresentation,
		notesInOctave,
		resolveKeyboardNoteNames,
		type NoteInfo,
		type NoteNaming,
		type Representation
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		representation,
		notes,
		highlightId = null,
		selectable = false,
		editable = false,
		showNoteNames = false,
		noteNaming = 'letters',
		globalKeyboardNoteNames = true,
		keyboardNoteNamesOverride = null,
		allowKeyboardNoteNamesToggle = true,
		playNote = null,
		playLabel = null,
		showPlayButton = true,
		playable = true,
		disabled = false,
		onNoteSelect,
		class: className = ''
	}: {
		representation: Representation;
		notes: NoteInfo[];
		highlightId?: string | null;
		selectable?: boolean;
		editable?: boolean;
		showNoteNames?: boolean;
		noteNaming?: NoteNaming;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
		allowKeyboardNoteNamesToggle?: boolean;
		playNote?: NoteInfo | null;
		playLabel?: string | null;
		showPlayButton?: boolean;
		playable?: boolean;
		disabled?: boolean;
		onNoteSelect?: (note: NoteInfo) => void;
		class?: string;
	} = $props();

	const audio = getAudioPort();
	const auditionPlayer = createAuditionPlayer();
	onDestroy(() => auditionPlayer.destroy());
	let localKeyboardNoteNames = $state<boolean | null>(null);
	const canonical = $derived(normalizeRepresentation(representation));

	const keyboardNoteNamesVisible = $derived(
		resolveKeyboardNoteNames({
			localToggle: allowKeyboardNoteNamesToggle ? localKeyboardNoteNames : null,
			activityOverride: keyboardNoteNamesOverride,
			globalDefault: globalKeyboardNoteNames
		})
	);

	const octave = $derived(notes[0]?.octave ?? 4);
	const octaveNotes = $derived(notesInOctave(octave));
	const availableIds = $derived(new Set(notes.map((note) => note.id)));
	const availableMidis = $derived(new Set(notes.map((note) => note.midi)));
	const playTarget = $derived(
		playNote ??
			(highlightId ? (notes.find((note) => note.id === highlightId) ?? notes[0]) : notes[0]) ??
			null
	);
	const selectedIds = $derived(highlightId ? [highlightId] : []);

	const keyboardNotes = $derived(
		availableIds.size > 0 || availableMidis.size > 0
			? notes.length > 0
				? notes
				: octaveNotes
			: octaveNotes
	);

	const FRET_STRINGS = [
		{ label: 'E3', baseMidi: 52 },
		{ label: 'A3', baseMidi: 57 },
		{ label: 'D4', baseMidi: 62 },
		{ label: 'G4', baseMidi: 67 },
		{ label: 'B4', baseMidi: 71 },
		{ label: 'E5', baseMidi: 76 }
	] as const;
	const FRET_NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
	const fretboardStrings = $derived(
		FRET_STRINGS.map((string) => ({
			label: string.label,
			frets: FRET_NUMBERS.map((fret) => ({
				fret,
				note: octaveNotes.find((candidate) => candidate.midi === string.baseMidi + fret)
			}))
		}))
	);

	function isAvailable(note: NoteInfo): boolean {
		return availableIds.has(note.id) || availableMidis.has(note.midi);
	}

	function select(note: NoteInfo, options: { allowUnavailable?: boolean } = {}) {
		if (disabled) return;
		if (playable && (options.allowUnavailable || isAvailable(note))) audio.playNote(note);
		emitSelection(note, options);
	}

	function emitSelection(note: NoteInfo, options: { allowUnavailable?: boolean } = {}) {
		if (disabled || !selectable || onNoteSelect === undefined) return;
		if (!options.allowUnavailable && !isAvailable(note)) return;
		onNoteSelect(note);
	}

	function playTargetNote() {
		if (disabled || !playTarget || !playable) return;
		audio.playNote(playTarget);
	}

	const staffNotesForDisplay = $derived(
		notes.map((note) => ({
			id: note.id,
			name: note.name,
			octave: note.octave
		}))
	);
	const staffNotes = $derived(
		notes.length > 0
			? staffNotesForDisplay
			: octaveNotes.map((note) => ({ id: note.id, name: note.name, octave: note.octave }))
	);
</script>

<div
	class={['flex flex-col gap-3', className]}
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
			containerTestId="note-representation-staff"
			onNoteSelect={(noteId) => {
				const note = notes.find((candidate) => candidate.id === noteId);
				if (note) select(note, { allowUnavailable: true });
			}}
		/>
	{:else if canonical === 'keyboard'}
		<PianoKeyboard
			notes={keyboardNotes.length > 0 ? keyboardNotes : octaveNotes}
			{selectedIds}
			{disabled}
			{selectable}
			{editable}
			{playable}
			pressedIds={auditionPlayer.pressedIds}
			showNoteNames={keyboardNoteNamesVisible}
			{noteNaming}
			{allowKeyboardNoteNamesToggle}
			onKeyboardNoteNamesToggle={() => (localKeyboardNoteNames = !keyboardNoteNamesVisible)}
			testIdPrefix="note-representation-key"
			containerTestId="note-representation-keyboard"
			onNotePressStart={(note: RepresentationNote) => {
				if (!disabled) auditionPlayer.press(note);
			}}
			onNotePressEnd={(note: RepresentationNote) => auditionPlayer.release(note.id)}
			onNoteSelect={(note) => emitSelection(note as NoteInfo, { allowUnavailable: true })}
		/>
	{:else if canonical === 'piano-roll'}
		<PianoRoll
			{notes}
			{selectedIds}
			{disabled}
			selectable={selectable || playable}
			{editable}
			{showNoteNames}
			{noteNaming}
			testIdPrefix="note-representation-piano-roll"
			containerTestId="note-representation-piano-roll"
			onNoteSelect={(note) => select(note as NoteInfo)}
		/>
	{:else if canonical === 'fretboard'}
		<div
			class={['overflow-x-auto rounded-lg border bg-card p-3', disabled ? 'opacity-60' : '']}
			data-testid="note-representation-fretboard"
		>
			<div class="flex flex-col gap-2">
				{#each fretboardStrings as string (string.label)}
					<div class="flex items-center gap-1">
						<span class="w-7 text-[0.68rem] font-medium text-muted-foreground">{string.label}</span>
						{#each string.frets as cell (cell.fret)}
							{#if cell.note}
								<button
									type="button"
									class={[
										'flex h-8 min-w-9 items-center justify-center rounded-full border px-1 text-[0.65rem] font-medium transition-colors',
										highlightId === cell.note.id
											? 'border-primary bg-primary text-primary-foreground'
											: isAvailable(cell.note)
												? 'bg-secondary/50 text-foreground hover:bg-accent'
												: 'bg-secondary/20 text-muted-foreground opacity-60'
									]}
									aria-pressed={highlightId === cell.note.id}
									data-testid={`note-representation-fretboard-${cell.note.id}-${cell.fret}`}
									{disabled}
									onclick={() => {
										const note = cell.note;
										if (note) select(note);
									}}
								>
									{#if showNoteNames || highlightId === cell.note.id}<NoteName
											note={cell.note.name}
											naming={noteNaming}
										/>{/if}
								</button>
							{:else}
								<span class="h-8 min-w-9 rounded-full border border-border/40 bg-secondary/20"
								></span>
							{/if}
						{/each}
					</div>
				{/each}
			</div>
		</div>
	{:else if canonical === 'degrees' || canonical === 'solfege'}
		<div class="flex flex-wrap gap-2" data-testid={`note-representation-${canonical}`}>
			{#each octaveNotes as note (note.id)}
				<button
					type="button"
					class={[
						'flex min-w-14 flex-col items-center gap-0.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
						highlightId === note.id
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-card text-foreground hover:bg-accent',
						!isAvailable(note) ? 'opacity-60' : '',
						disabled ? 'cursor-not-allowed' : ''
					]}
					aria-pressed={highlightId === note.id}
					data-testid={`note-representation-degree-${note.id}`}
					{disabled}
					onclick={() => select(note)}
				>
					<span class="text-base font-semibold">
						{canonical === 'degrees' ? note.degree : note.solfege}
					</span>
					{#if showNoteNames}
						<span class="text-[0.68rem] opacity-80">
							<NoteName note={note.name} naming={noteNaming} />
						</span>
					{/if}
				</button>
			{/each}
		</div>
	{:else}
		<div class="flex flex-wrap gap-2" data-testid={`note-representation-${canonical}`}>
			{#each notes as note (note.id)}
				<button
					type="button"
					class={[
						'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
						highlightId === note.id
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-card text-foreground hover:bg-accent',
						disabled ? 'cursor-not-allowed opacity-60' : ''
					]}
					data-testid={`note-representation-note-${note.id}`}
					{disabled}
					onclick={() => select(note)}
				>
					<NoteName note={note.id} naming={noteNaming} />
				</button>
			{/each}
		</div>
	{/if}

	{#if showPlayButton && playable && playTarget}
		<div>
			<button
				type="button"
				class="inline-flex items-center gap-1.5 rounded-md border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
				data-testid="representation-play-note"
				{disabled}
				onclick={playTargetNote}
			>
				<Play class="h-4 w-4" aria-hidden="true" />
				{playLabel ?? m.representation_play_note()}
			</button>
		</div>
	{/if}
</div>
