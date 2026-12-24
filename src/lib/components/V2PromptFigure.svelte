<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { playChordNotes, playPitchSequence } from '#lib/audio/note-player.ts';
	import { spelledNoteFromId, type NoteNaming, type V2Question } from '#lib/domain/index.ts';
	import { promptNoteLabel, v2PromptNotes, v2QuestionKind } from '#lib/i18n/v2-labels.ts';
	import { renderStaff } from '#lib/representation/staff-adapter.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		question,
		noteNaming = 'letters'
	}: {
		question: V2Question;
		noteNaming?: NoteNaming;
	} = $props();

	let staffContainer = $state<HTMLDivElement | null>(null);

	const kind = $derived(v2QuestionKind(question));
	const promptNotes = $derived(v2PromptNotes(question));
	const spelledNotes = $derived(
		promptNotes
			.map((noteId) => spelledNoteFromId(noteId))
			.filter((note): note is NonNullable<typeof note> => note !== undefined)
	);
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
		if (kind !== 'note' || !staffContainer) return;
		const handle = renderStaff(staffContainer, {
			notes: staffNotes,
			width: 300,
			height: 150
		});
		return () => handle.destroy();
	});

	function playPrompt() {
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

{#if kind === 'note'}
	<div
		class="inline-flex flex-col items-center gap-1 rounded-lg border bg-white p-2"
		data-testid="v2-prompt-figure"
		aria-label={m.v2_quiz_prompt_note()}
	>
		<div bind:this={staffContainer}></div>
	</div>
{:else if promptNotes.length > 0}
	<div
		class="flex flex-wrap items-center justify-center gap-2 rounded-lg border bg-card/60 px-4 py-3"
		data-testid="v2-prompt-figure"
	>
		{#each sequenceNotes as note (note.id)}
			<span
				class="inline-flex h-10 min-w-11 items-center justify-center rounded-full border-2 border-primary px-3 text-sm font-semibold"
				data-testid="v2-prompt-note"
			>
				{promptNoteLabel(note.id, noteNaming)}
			</span>
		{/each}
	</div>
{/if}
{#if spelledNotes.length > 0}
	<div>
		<Button variant="secondary" size="sm" onclick={playPrompt} data-testid="v2-quiz-play-prompt">
			{m.v2_quiz_play_notes()}
		</Button>
	</div>
{/if}
