<script lang="ts">
	import NoteName from '#lib/components/NoteName.svelte';
	import { Play } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import IntervalRepresentation from '#lib/components/IntervalRepresentation.svelte';
	import NoteRepresentation from '#lib/components/NoteRepresentation.svelte';
	import { getAudioPort, type Playback } from '#lib/audio/ports.ts';
	import {
		getQuestionRepresentations,
		isAudioOnlyQuestion,
		notesInOctave,
		noteFromId,
		spelledNoteFromId,
		type NoteInfo,
		type NoteNaming,
		type Question
	} from '#lib/domain/index.ts';
	import { representationLabel } from '#lib/i18n/labels.ts';
	import {
		promptNoteLabel,
		promptAudio as questionPromptAudio,
		promptNotes as questionPromptNotes,
		questionKind
	} from '#lib/i18n/question-labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		question,
		noteNaming = 'letters',
		hideStaff = false,
		globalKeyboardNoteNames = true,
		keyboardNoteNamesOverride = null,
		onAudioConsumed
	}: {
		question: Question;
		noteNaming?: NoteNaming;
		hideStaff?: boolean;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
		onAudioConsumed?: () => void;
	} = $props();

	const audio = getAudioPort();
	let selectedNoteId = $state<string | null>(null);

	const kind = $derived(questionKind(question));
	const promptNotes = $derived(questionPromptNotes(question));
	const audioPrompt = $derived(questionPromptAudio(question));
	const audioOnly = $derived(isAudioOnlyQuestion(question));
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
	const representations = $derived(getQuestionRepresentations(question, { hideStaff }));
	const sequenceNotes = $derived(
		kind === 'chord'
			? [...spelledNotes].sort((left, right) => left.midi - right.midi)
			: spelledNotes
	);

	function afterPlayback(playback: Playback | null | undefined, consume: boolean) {
		if (!consume || !playback || !playback.played) return;
		void playback.completed.then(() => {
			onAudioConsumed?.();
		});
	}

	function playPrompt() {
		let playback: Playback | null = null;
		if (audioPrompt) {
			playback =
				audioPrompt.kind === 'compare'
					? audio.playComparePitch(audioPrompt)
					: audio.playFrequencyHz(audioPrompt.frequencyHz);
		} else if (spelledNotes.length > 0) {
			const pitches = spelledNotes.map((note) => ({
				frequencyHz: note.frequencyHz,
				midi: note.midi
			}));
			playback =
				kind === 'chord' ? audio.playChordNotes(pitches) : audio.playPitchSequence(pitches);
		}
		afterPlayback(playback, audioOnly);
	}

	function playPromptNote(index: number) {
		const note = spelledNotes[index];
		if (!note) return;
		const playback = audio.playNote({ frequencyHz: note.frequencyHz, midi: note.midi });
		afterPlayback(playback, false);
	}

	const hasNoteSequenceAudio = $derived(
		audioPrompt === null && spelledNotes.length > 0 && audioOnly
	);
</script>

{#snippet audioControls()}
	<div
		class="flex flex-wrap items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/40 p-4"
		data-testid="prompt-audio-controls"
	>
		{#if hasNoteSequenceAudio && spelledNotes.length > 1}
			{#each spelledNotes as note, index (note.id)}
				<Button
					variant="outline"
					size="sm"
					class="cursor-pointer active:scale-[0.98] active:bg-accent"
					onclick={() => playPromptNote(index)}
					aria-label={m.quiz_play_note({ note: promptNoteLabel(note.id, noteNaming) })}
					data-testid={`prompt-audio-note-${index}`}
				>
					<Play class="h-4 w-4" aria-hidden="true" />
					<NoteName note={note.id} naming={noteNaming} />
				</Button>
			{/each}
		{/if}
		<Button
			variant="outline"
			size="sm"
			class="cursor-pointer active:scale-[0.98] active:bg-accent"
			onclick={playPrompt}
			data-testid="prompt-audio-play"
		>
			{#if hasNoteSequenceAudio && spelledNotes.length > 1}
				<Play class="h-4 w-4" aria-hidden="true" />
				{m.quiz_play_all_notes()}
			{:else}
				<Play class="h-4 w-4" aria-hidden="true" />
				{m.representation_audio()}
			{/if}
		</Button>
	</div>
{/snippet}

<div
	class="flex flex-col gap-3"
	data-testid="prompt-figure"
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
					{#if representation === 'audio'}
						{#if spelledNotes.length > 0 || audioPrompt}
							{@render audioControls()}
						{:else}
							<div
								class="flex items-center justify-center rounded-lg border border-dashed bg-muted/40 p-4 text-sm text-muted-foreground"
							>
								{m.representation_audio()}
							</div>
						{/if}
					{:else if surfaceNotes.length > 0}
						<NoteRepresentation
							{representation}
							notes={surfaceNotes}
							highlightId={activeNoteId}
							selectable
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
						data-testid="prompt-note"
					>
						<NoteName note={note.id} naming={noteNaming} />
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
		{#if representations.includes('audio') && (audioPrompt || spelledNotes.length > 0)}
			<section
				class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
				data-representation="audio"
				data-testid="synchronized-representation-audio"
			>
				<h3 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{representationLabel('audio')}
				</h3>
				{@render audioControls()}
			</section>
		{/if}
	{/if}
	{#if (spelledNotes.length > 0 || audioPrompt) && !representations.includes('audio')}
		<div>
			<Button
				variant="outline"
				size="sm"
				class="cursor-pointer active:scale-[0.98] active:bg-accent"
				onclick={playPrompt}
				data-testid="quiz-play-prompt"
			>
				{m.quiz_play_notes()}
			</Button>
		</div>
	{/if}
</div>
