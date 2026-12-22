<script lang="ts">
	import { playNoteInfo } from '#lib/audio/note-player.ts';
	import NoteRepresentation from '#lib/components/NoteRepresentation.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import RepresentationSwitch from '#lib/components/RepresentationSwitch.svelte';
	import {
		contentCatalog,
		isNotationNudgeVisible,
		notesInOctave,
		resolveRepresentation,
		type NoteInfo,
		type Representation,
		type RepresentationSpec,
		type UserData
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		representations,
		requiresNotation = false,
		hideStaff = false,
		data = null
	}: {
		representations: RepresentationSpec;
		requiresNotation?: boolean;
		hideStaff?: boolean;
		data?: UserData | null;
	} = $props();

	let preferred = $state<Representation | null>(null);
	let selectedNote = $state<NoteInfo>(notesInOctave(4)[0]);

	const representation = $derived(
		resolveRepresentation(representations, {
			preferred: preferred ?? undefined,
			hideStaff,
			requiresNotation
		})
	);
	const notationNudgeVisible = $derived(
		data
			? isNotationNudgeVisible(contentCatalog, data, representation, 'explore-note-names')
			: false
	);

	function changeRepresentation(next: Representation) {
		preferred = next;
	}

	function selectNote(note: NoteInfo) {
		selectedNote = note;
	}
</script>

<div class="flex flex-col gap-5">
	<RepresentationSwitch
		spec={representations}
		value={representation}
		{requiresNotation}
		{hideStaff}
		onchange={changeRepresentation}
	/>
	<NotationNudge visible={notationNudgeVisible} />

	<NoteRepresentation
		{representation}
		notes={notesInOctave(selectedNote.octave)}
		highlightId={selectedNote.id}
		interactive
		showNoteNames={representation !== 'staff'}
		showPlayButton={false}
		onNoteSelect={selectNote}
	/>

	<div class="flex flex-wrap items-center gap-4 rounded-lg border bg-muted/40 p-4">
		<button
			type="button"
			class="rounded-md border bg-card px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent"
			data-testid="explore-note-play"
			onclick={() => playNoteInfo(selectedNote)}
		>
			▶ {m.representation_play_note()}
		</button>
		<dl class="flex flex-wrap gap-x-6 gap-y-1 text-sm">
			<div class="flex items-baseline gap-2">
				<dt class="text-muted-foreground">{m.note_name_label()}</dt>
				<dd class="text-lg font-semibold" data-testid="explore-note-name">{selectedNote.id}</dd>
			</div>
			<div class="flex items-baseline gap-2">
				<dt class="text-muted-foreground">{m.explore_note_names_degree()}</dt>
				<dd class="font-medium" data-testid="explore-note-degree">{selectedNote.degree}</dd>
			</div>
			<div class="flex items-baseline gap-2">
				<dt class="text-muted-foreground">{m.note_solfege_label()}</dt>
				<dd class="font-medium">{selectedNote.solfege}</dd>
			</div>
			<div class="flex items-baseline gap-2">
				<dt class="text-muted-foreground">{m.explore_note_names_frequency()}</dt>
				<dd class="font-medium tabular-nums">{selectedNote.frequencyHz.toFixed(1)} Hz</dd>
			</div>
		</dl>
	</div>
	<p class="text-xs text-muted-foreground">{m.explore_note_names_hint()}</p>
</div>
