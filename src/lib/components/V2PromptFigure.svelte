<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import IntervalRepresentation from '#lib/components/IntervalRepresentation.svelte';
	import NoteRepresentation from '#lib/components/NoteRepresentation.svelte';
	import {
		playChordNotes,
		playComparePitch,
		playFrequencyHz,
		playPitchSequence
	} from '#lib/audio/note-player.ts';
	import {
		getV2QuestionRepresentations,
		notesInOctave,
		noteFromId,
		spelledNoteFromId,
		type NoteInfo,
		type NoteNaming,
		type V2Question
	} from '#lib/domain/index.ts';
	import { representationLabel } from '#lib/i18n/labels.ts';
	import {
		promptNoteLabel,
		v2PromptAudio,
		v2PromptNotes,
		v2QuestionKind
	} from '#lib/i18n/v2-labels.ts';
	import { renderStaff } from '#lib/representation/staff-adapter.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		question,
		noteNaming = 'letters',
		hideStaff = false,
		globalKeyboardNoteNames = true,
		keyboardNoteNamesOverride = null
	}: {
		question: V2Question;
		noteNaming?: NoteNaming;
		hideStaff?: boolean;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
	} = $props();

	let staffContainer = $state<HTMLDivElement | null>(null);
	let selectedNoteId = $state<string | null>(null);

	const kind = $derived(v2QuestionKind(question));
	const promptNotes = $derived(v2PromptNotes(question));
	const audioPrompt = $derived(v2PromptAudio(question));
	const spelledNotes = $derived(
		promptNotes
			.map((noteId) => spelledNoteFromId(noteId))
			.filter((note): note is NonNullable<typeof note> => note !== undefined)
	);
	const naturalPromptNote = $derived.by(() => {
		for (const noteId of promptNotes) {
			const note = noteFromId(noteId);
			if (note) return note;
		}
		return undefined;
	});
	const surfaceNotes = $derived(
		notesInOctave(spelledNotes[0]?.octave ?? naturalPromptNote?.octave ?? 4)
	);
	const activeNoteId = $derived(selectedNoteId ?? naturalPromptNote?.id ?? null);
	const representations = $derived(getV2QuestionRepresentations(question, { hideStaff }));
	const staffNotes = $derived(
		spelledNotes.map((note) => ({
			id: note.id,
			name: note.letter,
			accidental: note.accidental,
			octave: note.octave
		}))
	);
	const sequenceNotes = $derived(
		kind === 'chord'
			? [...spelledNotes].sort((left, right) => left.midi - right.midi)
			: spelledNotes
	);

	$effect(() => {
		if (kind !== 'note' || !staffContainer || !representations.includes('staff')) return;
		const handle = renderStaff(staffContainer, {
			notes: staffNotes,
			width: 300,
			height: 150
		});
		return () => handle.destroy();
	});

	function playPrompt() {
		if (audioPrompt) {
			if (audioPrompt.kind === 'compare') {
				playComparePitch(audioPrompt);
			} else {
				playFrequencyHz(audioPrompt.frequencyHz);
			}
			return;
		}
		if (spelledNotes.length === 0) return;
		const pitches = spelledNotes.map((note) => ({
			frequencyHz: note.frequencyHz,
			midi: note.midi
		}));
		if (kind === 'chord') {
			playChordNotes(pitches);
		} else {
			playPitchSequence(pitches);
		}
	}
</script>

<div
	class="flex flex-col gap-3"
	data-testid="v2-prompt-figure"
	data-representations={representations.join(',')}
>
	{#if kind === 'note'}
		<div class="flex flex-col gap-3" data-testid="synchronized-representations">
			{#each representations as representation (representation)}
				<section
					class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
					data-representation={representation}
					data-testid={`synchronized-representation-${representation}`}
				>
					<h3 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
						{representationLabel(representation)}
					</h3>
					{#if representation === 'staff'}
						<div
							class="inline-flex flex-col items-center gap-1 rounded-lg border bg-white p-2"
							aria-label={m.v2_quiz_prompt_note()}
						>
							<div bind:this={staffContainer}></div>
						</div>
					{:else if representation === 'audio'}
						<div
							class="flex items-center justify-center rounded-lg border border-dashed bg-muted/40 p-4 text-sm text-muted-foreground"
						>
							{m.representation_audio()}
						</div>
					{:else if surfaceNotes.length > 0}
						<NoteRepresentation
							{representation}
							notes={surfaceNotes}
							highlightId={activeNoteId}
							interactive
							showNoteNames={false}
							{noteNaming}
							globalKeyboardNoteNames={false}
							allowKeyboardNoteNamesToggle={false}
							playable={false}
							showPlayButton={false}
							onNoteSelect={(note: NoteInfo) => (selectedNoteId = note.id)}
						/>
					{/if}
				</section>
			{/each}
		</div>
	{:else}
		{#if promptNotes.length > 0}
			<div
				class="flex flex-wrap items-center justify-center gap-2 rounded-lg border bg-card/60 px-4 py-3"
			>
				{#each sequenceNotes as note, index (`${note.id}-${index}`)}
					<span
						class="inline-flex h-10 min-w-11 items-center justify-center rounded-full border-2 border-primary px-3 text-sm font-semibold"
						data-testid="v2-prompt-note"
					>
						{promptNoteLabel(note.id, noteNaming)}
					</span>
				{/each}
			</div>
		{/if}
		{#if representations.filter((representation) => representation !== 'audio').length > 0 && spelledNotes.length > 0}
			<div
				class="flex flex-col gap-3"
				data-testid="synchronized-representations"
				data-selected-id={spelledNotes.map((note) => note.id).join(',')}
			>
				{#each representations as representation (representation)}
					{#if representation !== 'audio'}
						<section
							class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
							data-representation={representation}
							data-testid={`synchronized-representation-${representation}`}
						>
							<h3 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
								{representationLabel(representation)}
							</h3>
							<IntervalRepresentation
								{representation}
								notes={spelledNotes}
								selectedIds={spelledNotes.map((note) => note.id)}
								showNoteNames
								{noteNaming}
								{globalKeyboardNoteNames}
								{keyboardNoteNamesOverride}
								allowKeyboardNoteNamesToggle={false}
							/>
						</section>
					{/if}
				{/each}
			</div>
		{/if}
		{#if audioPrompt && representations.includes('audio')}
			<section
				class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
				data-representation="audio"
				data-testid="synchronized-representation-audio"
			>
				<h3 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{representationLabel('audio')}
				</h3>
				<div
					class="flex items-center justify-center rounded-lg border border-dashed bg-muted/40 p-4"
				>
					<Button
						variant="secondary"
						size="sm"
						onclick={playPrompt}
						data-testid="v2-prompt-audio-play"
					>
						▶ {m.representation_audio()}
					</Button>
				</div>
			</section>
		{/if}
	{/if}
	{#if (spelledNotes.length > 0 || audioPrompt) && !(audioPrompt && representations.includes('audio'))}
		<div>
			<Button variant="secondary" size="sm" onclick={playPrompt} data-testid="v2-quiz-play-prompt">
				{m.v2_quiz_play_notes()}
			</Button>
		</div>
	{/if}
</div>
