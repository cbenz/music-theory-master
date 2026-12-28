<script lang="ts">
	import { getAudioPort } from '#lib/audio/ports.ts';
	import NoteRepresentation from '#lib/components/NoteRepresentation.svelte';
	import PianoKeyboard from '#lib/components/representations/PianoKeyboard.svelte';
	import PianoRoll from '#lib/components/representations/PianoRoll.svelte';
	import {
		noteFromId,
		notesInOctave,
		normalizeRepresentationList,
		resolveKeyboardNoteNames,
		type NoteInfo,
		type NoteNaming,
		type Representation
	} from '#lib/domain/index.ts';
	import { representationLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		noteIds,
		octave: initialOctave = 4,
		representations,
		naming = 'letters',
		globalKeyboardNoteNames = true,
		keyboardNoteNamesOverride = null,
		allowKeyboardNoteNamesToggle = true,
		disabled = false,
		selectable = true,
		editable = false,
		selectedId = null,
		onselect
	}: {
		noteIds?: string[];
		octave?: number;
		representations: Representation[];
		naming?: NoteNaming;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
		allowKeyboardNoteNamesToggle?: boolean;
		disabled?: boolean;
		selectable?: boolean;
		editable?: boolean;
		selectedId?: string | null;
		onselect: (note: NoteInfo) => void;
	} = $props();

	const audio = getAudioPort();
	const notes = $derived(
		noteIds && noteIds.length > 0
			? noteIds
					.map((noteId) => noteFromId(noteId))
					.filter((note): note is NoteInfo => note !== undefined)
			: notesInOctave(initialOctave)
	);
	const shownRepresentations = $derived(normalizeRepresentationList(representations));
	const selectedIds = $derived(selectedId ? [selectedId] : []);

	let localKeyboardNoteNames = $state<boolean | null>(null);
	const keyboardNoteNamesVisible = $derived(
		resolveKeyboardNoteNames({
			localToggle: allowKeyboardNoteNamesToggle ? localKeyboardNoteNames : null,
			activityOverride: keyboardNoteNamesOverride,
			globalDefault: globalKeyboardNoteNames
		})
	);

	function select(note: NoteInfo) {
		if (disabled || !selectable || note.id === selectedId) return;
		audio.playNote(note);
		onselect(note);
	}
</script>

<div
	class={['flex flex-col gap-4 select-none', disabled ? 'opacity-60' : '']}
	data-testid="note-playground"
	data-selected-id={selectedId ?? ''}
	data-selectable={selectable ? 'true' : 'false'}
	data-editable={editable ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
>
	{#if allowKeyboardNoteNamesToggle}
		<div class="flex justify-end">
			<button
				type="button"
				class="h-7 rounded-md px-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
				aria-pressed={keyboardNoteNamesVisible}
				{disabled}
				onclick={() => (localKeyboardNoteNames = !keyboardNoteNamesVisible)}
				data-testid="tutorial-keyboard-note-names-toggle"
			>
				{m.keyboard_note_names_toggle()}
			</button>
		</div>
	{/if}
	{#each shownRepresentations as representation (representation)}
		{#if representation === 'keyboard'}
			<section
				class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
				data-representation="keyboard"
				data-testid="tutorial-representation-keyboard"
			>
				<h3 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{representationLabel(representation)}
				</h3>
				<PianoKeyboard
					{notes}
					{selectedIds}
					{disabled}
					{selectable}
					{editable}
					showNoteNames={keyboardNoteNamesVisible}
					noteNaming={naming}
					allowAllKeys
					dragSelect
					testIdPrefix="piano-key"
					containerTestId="tutorial-keyboard"
					onNoteSelect={(note) => select(note as NoteInfo)}
				/>
				<p class="mt-2 text-[11px] text-muted-foreground">{m.tutorial_playground_hint()}</p>
			</section>
		{:else if representation === 'piano-roll'}
			<section
				class="flex touch-none flex-col gap-2 rounded-lg border bg-card/40 p-3"
				data-representation="piano-roll"
				data-testid="tutorial-representation-piano-roll"
			>
				<h3 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{representationLabel(representation)}
				</h3>
				<PianoRoll
					{notes}
					{selectedIds}
					{disabled}
					{selectable}
					{editable}
					showNoteNames={keyboardNoteNamesVisible}
					noteNaming={naming}
					testIdPrefix="note-cell"
					containerTestId="tutorial-piano-roll"
					onNoteSelect={(note) => select(note as NoteInfo)}
				/>
			</section>
		{:else}
			<section
				class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
				data-representation={representation}
				data-testid={`tutorial-representation-${representation}`}
			>
				<h3 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{representationLabel(representation)}
				</h3>
				<NoteRepresentation
					{representation}
					{notes}
					highlightId={selectedId}
					{selectable}
					{editable}
					showNoteNames={representation !== 'staff'}
					noteNaming={naming}
					{globalKeyboardNoteNames}
					{keyboardNoteNamesOverride}
					{allowKeyboardNoteNamesToggle}
					{disabled}
					playable={false}
					showPlayButton={false}
					onNoteSelect={(note: NoteInfo) => select(note)}
				/>
			</section>
		{/if}
	{/each}
</div>
