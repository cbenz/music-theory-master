<script lang="ts">
	import NoteName from '#lib/components/NoteName.svelte';
	import { Play } from '@lucide/svelte';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import NoteRepresentation from '#lib/components/NoteRepresentation.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import {
		EXPLORE_NOTE_NAMES_ID,
		isNotationNudgeVisible,
		normalizeRepresentation,
		normalizeRepresentationList,
		notesInOctave,
		resolveRepresentation,
		type NoteInfo,
		type NoteNaming,
		type Representation,
		type RepresentationSpec,
		type UserData
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		representations,
		requiresNotation = false,
		hideStaff = false,
		data = null,
		noteNaming = 'letters',
		globalKeyboardNoteNames = true,
		keyboardNoteNamesOverride = null,
		activeRepresentations = undefined,
		exploreId = EXPLORE_NOTE_NAMES_ID
	}: {
		representations: RepresentationSpec;
		requiresNotation?: boolean;
		hideStaff?: boolean;
		data?: UserData | null;
		noteNaming?: NoteNaming;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
		activeRepresentations?: Representation[];
		exploreId?: string;
	} = $props();

	const audio = getAudioPort();
	let selectedNote = $state<NoteInfo>(notesInOctave(4)[0]);

	const visibleRepresentations = $derived(
		activeRepresentations && activeRepresentations.length > 0
			? normalizeRepresentationList(activeRepresentations)
			: [
					resolveRepresentation(representations, {
						hideStaff,
						requiresNotation
					})
				]
	);
	const notationNudgeVisible = $derived(
		data && visibleRepresentations.some((rep) => normalizeRepresentation(rep) === 'staff')
			? isNotationNudgeVisible(data, 'staff', exploreId)
			: false
	);

	function selectNote(note: NoteInfo) {
		selectedNote = note;
	}
</script>

<div class="flex flex-col gap-5">
	<NotationNudge visible={notationNudgeVisible} />

	<div class="flex flex-col gap-3" data-testid="synchronized-representations">
		{#each visibleRepresentations as representation (representation)}
			<section
				class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
				data-representation={representation}
				data-testid={`synchronized-representation-${representation}`}
			>
				<NoteRepresentation
					{representation}
					notes={notesInOctave(selectedNote.octave)}
					highlightId={selectedNote.id}
					interactive
					showNoteNames={representation !== 'staff'}
					{noteNaming}
					{globalKeyboardNoteNames}
					{keyboardNoteNamesOverride}
					showPlayButton={false}
					onNoteSelect={selectNote}
				/>
			</section>
		{/each}
	</div>

	<div class="flex flex-wrap items-center gap-4 rounded-lg border bg-muted/40 p-4">
		<button
			type="button"
			class="inline-flex items-center gap-1.5 rounded-md border bg-card px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent"
			data-testid="explore-note-play"
			onclick={() => audio.playNote(selectedNote)}
		>
			<Play class="h-4 w-4" aria-hidden="true" />
			{m.representation_play_note()}
		</button>
		<dl class="flex flex-wrap gap-x-6 gap-y-1 text-sm">
			<div class="flex items-baseline gap-2">
				<dt class="text-muted-foreground">{m.note_name_label()}</dt>
				<dd class="text-lg font-semibold" data-testid="explore-note-name">
					<NoteName note={selectedNote.id} naming={noteNaming} />
				</dd>
			</div>
			<div class="flex items-baseline gap-2">
				<dt class="text-muted-foreground">{m.explore_note_names_degree()}</dt>
				<dd class="font-medium" data-testid="explore-note-degree">{selectedNote.degree}</dd>
			</div>
			<div class="flex items-baseline gap-2">
				<dt class="text-muted-foreground">{m.note_solfege_label()}</dt>
				<dd class="font-medium"><NoteName note={selectedNote.name} naming="solfege" /></dd>
			</div>
			<div class="flex items-baseline gap-2">
				<dt class="text-muted-foreground">{m.explore_note_names_frequency()}</dt>
				<dd class="font-medium tabular-nums">{selectedNote.frequencyHz.toFixed(1)} Hz</dd>
			</div>
		</dl>
	</div>
	<p class="text-xs text-muted-foreground">{m.explore_note_names_hint()}</p>
</div>
