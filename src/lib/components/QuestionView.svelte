<script lang="ts">
	import ChordRepresentation from '#lib/components/ChordRepresentation.svelte';
	import IntervalRepresentation from '#lib/components/IntervalRepresentation.svelte';
	import SynchronizedNoteRepresentations from '#lib/components/SynchronizedNoteRepresentations.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		chordNoteSetKey,
		getEffectiveRepresentations,
		isNonStaffRepresentation,
		normalizeRepresentation,
		parseQuestionPayload,
		type ChordNote,
		type NoteInfo,
		type NoteNaming,
		type Question,
		type Representation,
		type SpelledNote
	} from '#lib/domain/index.ts';
	import { chordNoteLabel, optionText, questionOptions, questionText } from '#lib/i18n/labels.ts';
	import {
		planQuestionAudio,
		playChordNotes,
		playNoteInfo,
		playQuestionAudio
	} from '#lib/audio/note-player.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		question,
		representation = null,
		mode = 'quiz',
		disabled = false,
		hideStaff = false,
		noteNaming = 'letters',
		globalKeyboardNoteNames = true,
		keyboardNoteNamesOverride = null,
		onAnswer
	}: {
		question: Question;
		representation?: Representation | null;
		mode?: 'quiz' | 'review' | 'pinned';
		disabled?: boolean;
		hideStaff?: boolean;
		noteNaming?: NoteNaming;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
		onAnswer: (answer: unknown) => void;
	} = $props();

	let constructSelection = $state<string[]>([]);
	let lastQuestionId = $state<string | null>(null);

	const payload = $derived(parseQuestionPayload(question));
	const prompt = $derived(questionText(question, { noteNaming }));
	const options = $derived(questionOptions(question));
	const effectiveKeyboardOverride = $derived(
		payload?.kind === 'identify-note' ? false : keyboardNoteNamesOverride
	);
	const allowKeyboardNamesToggle = $derived(effectiveKeyboardOverride !== false);
	const requiresNotation = $derived(
		!question.representations.allowed.some(isNonStaffRepresentation)
	);
	const effectiveRepresentations = $derived.by((): Representation[] => {
		if (representation) return [normalizeRepresentation(representation)];
		return getEffectiveRepresentations(question.representations, {
			hideStaff,
			requiresNotation
		});
	});
	const hasAudio = $derived(planQuestionAudio(question).length > 0);
	const selectedConstructNotes = $derived.by((): ChordNote[] => {
		if (payload?.kind !== 'construct-chord') return [];
		const byId = new Map(payload.choices.map((note) => [note.id, note]));
		return constructSelection
			.map((id) => byId.get(id))
			.filter((note): note is ChordNote => note !== undefined)
			.sort((left, right) => left.midi - right.midi);
	});
	const constructIntervalNotes = $derived.by((): SpelledNote[] => {
		if (payload?.kind !== 'construct-interval') return [];
		const notes: SpelledNote[] = [payload.root];
		for (const note of payload.choices) {
			if (!notes.some((existing) => existing.id === note.id)) notes.push(note);
		}
		return notes;
	});
	const constructIntervalChoiceIds = $derived(
		new Set(payload?.kind === 'construct-interval' ? payload.choices.map((note) => note.id) : [])
	);

	$effect(() => {
		if (question.id === lastQuestionId) return;
		lastQuestionId = question.id;
		constructSelection = [];
	});

	function answer(value: unknown) {
		if (disabled) return;
		onAnswer(value);
	}

	function toggleConstructNote(noteId: string) {
		if (disabled) return;
		constructSelection = constructSelection.includes(noteId)
			? constructSelection.filter((id) => id !== noteId)
			: [...constructSelection, noteId];
	}

	function submitConstructChord() {
		if (payload?.kind !== 'construct-chord') return;
		if (selectedConstructNotes.length !== payload.target.inversionNotes.length) return;
		answer(chordNoteSetKey(selectedConstructNotes));
	}

	function answerKey(value: string) {
		answer(value);
	}
</script>

<div
	class="flex flex-col gap-4"
	data-testid={`${mode}-question-view`}
	data-question-kind={payload?.kind ?? 'unknown'}
>
	<p class="text-base leading-relaxed" data-testid={`${mode}-prompt`}>{prompt}</p>

	{#if payload?.kind === 'compare-pitch'}
		<div class="flex flex-col gap-2">
			<div>
				<Button
					size="lg"
					variant="secondary"
					disabled={!hasAudio}
					onclick={() => playQuestionAudio(question)}
					data-testid={`${mode}-play-pitches`}
				>
					{m.quiz_play_pitches()}
				</Button>
			</div>
			<p class="text-xs text-muted-foreground">{m.quiz_play_hint()}</p>
		</div>
		<div class="grid gap-2 sm:grid-cols-3">
			{#each options as option (option.id)}
				<Button
					variant="outline"
					size="lg"
					{disabled}
					onclick={() => answerKey(option.id)}
					data-testid={`${mode}-answer-${option.id}`}
				>
					{optionText(question, option, { noteNaming })}
				</Button>
			{/each}
		</div>
	{:else if payload?.kind === 'identify-note'}
		<SynchronizedNoteRepresentations
			representations={effectiveRepresentations}
			notes={[payload.note]}
			highlightId={payload.note.id}
			showNoteNames={false}
			{noteNaming}
			{globalKeyboardNoteNames}
			keyboardNoteNamesOverride={effectiveKeyboardOverride}
			allowKeyboardNoteNamesToggle={allowKeyboardNamesToggle}
		/>
		<div class="grid grid-cols-4 gap-2 sm:grid-cols-7">
			{#each payload.options as option (option.id)}
				<Button
					variant="outline"
					size="lg"
					{disabled}
					onclick={() => answerKey(option.id)}
					data-testid={`${mode}-answer-${option.id}`}
				>
					{optionText(question, option, { noteNaming })}
				</Button>
			{/each}
		</div>
	{:else if payload?.kind === 'construct-note'}
		<SynchronizedNoteRepresentations
			representations={effectiveRepresentations}
			notes={payload.choices}
			interactive={!disabled}
			showNoteNames={effectiveRepresentations.includes('keyboard')}
			{noteNaming}
			{globalKeyboardNoteNames}
			keyboardNoteNamesOverride={effectiveKeyboardOverride}
			allowKeyboardNoteNamesToggle={allowKeyboardNamesToggle}
			onNoteSelect={(note: NoteInfo) => answer(note.id)}
		/>
		<p class="text-xs text-muted-foreground">{m.quiz_construct_hint()}</p>
	{:else if payload?.kind === 'identify-interval'}
		<div class="flex flex-col gap-3">
			<Button
				variant="secondary"
				size="lg"
				disabled={!hasAudio}
				onclick={() => playQuestionAudio(question)}
				data-testid={`${mode}-play-interval`}
			>
				{m.quiz_play_interval()}
			</Button>
			<div class="flex flex-col gap-3" data-testid="synchronized-representations">
				{#each effectiveRepresentations as representation (representation)}
					{#if representation !== 'audio'}
						<section
							class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
							data-representation={representation}
							data-testid={`synchronized-representation-${representation}`}
						>
							<IntervalRepresentation
								{representation}
								notes={payload.notes}
								selectedIds={payload.notes.map((note) => note.id)}
								showNoteNames={true}
								{noteNaming}
								{globalKeyboardNoteNames}
								keyboardNoteNamesOverride={effectiveKeyboardOverride}
								allowKeyboardNoteNamesToggle={allowKeyboardNamesToggle}
							/>
						</section>
					{/if}
				{/each}
			</div>
		</div>
		<div class="grid gap-2 sm:grid-cols-2">
			{#each payload.options as option (option.id)}
				<Button
					variant="outline"
					size="lg"
					{disabled}
					onclick={() => answerKey(option.id)}
					data-testid={`${mode}-answer-${option.id}`}
				>
					{optionText(question, option, { noteNaming })}
				</Button>
			{/each}
		</div>
	{:else if payload?.kind === 'construct-interval'}
		<p class="text-xs text-muted-foreground">{m.quiz_construct_interval_hint()}</p>
		<div>
			<Button
				variant="secondary"
				size="sm"
				onclick={() => playNoteInfo(payload.root)}
				data-testid={`${mode}-play-start-note`}
			>
				{m.quiz_play_start_note()}
			</Button>
		</div>
		<div class="flex flex-col gap-3" data-testid="synchronized-representations">
			{#each effectiveRepresentations as representation (representation)}
				<section
					class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
					data-representation={representation}
					data-testid={`synchronized-representation-${representation}`}
				>
					<IntervalRepresentation
						{representation}
						notes={constructIntervalNotes}
						selectedIds={[payload.root.id]}
						interactive={!disabled}
						showNoteNames={true}
						{noteNaming}
						{globalKeyboardNoteNames}
						keyboardNoteNamesOverride={effectiveKeyboardOverride}
						allowKeyboardNoteNamesToggle={allowKeyboardNamesToggle}
						onNoteSelect={(note: SpelledNote) => {
							if (disabled || !constructIntervalChoiceIds.has(note.id)) return;
							playNoteInfo(note);
							answer(note.id);
						}}
					/>
				</section>
			{/each}
		</div>
	{:else if payload?.kind === 'compare-interval'}
		<div class="flex flex-col gap-2">
			<Button
				variant="secondary"
				size="lg"
				disabled={!hasAudio}
				onclick={() => playQuestionAudio(question)}
				data-testid={`${mode}-play-intervals`}
			>
				{m.quiz_play_intervals()}
			</Button>
			<p class="text-xs text-muted-foreground">{m.quiz_play_intervals_hint()}</p>
			<div class="flex flex-col gap-3" data-testid="synchronized-representations">
				{#each effectiveRepresentations as representation (representation)}
					{#if representation !== 'audio'}
						<section
							class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
							data-representation={representation}
							data-testid={`synchronized-representation-${representation}`}
						>
							<span class="text-sm font-medium">{m.quiz_interval_first()}</span>
							<IntervalRepresentation
								{representation}
								notes={[payload.first.root, payload.first.second]}
								selectedIds={[payload.first.root.id, payload.first.second.id]}
								showNoteNames={true}
								{noteNaming}
								{globalKeyboardNoteNames}
								keyboardNoteNamesOverride={effectiveKeyboardOverride}
								allowKeyboardNoteNamesToggle={allowKeyboardNamesToggle}
							/>
							<span class="text-sm font-medium">{m.quiz_interval_second()}</span>
							<IntervalRepresentation
								{representation}
								notes={[payload.second.root, payload.second.second]}
								selectedIds={[payload.second.root.id, payload.second.second.id]}
								showNoteNames={true}
								{noteNaming}
								{globalKeyboardNoteNames}
								keyboardNoteNamesOverride={effectiveKeyboardOverride}
								allowKeyboardNoteNamesToggle={allowKeyboardNamesToggle}
							/>
						</section>
					{/if}
				{/each}
			</div>
		</div>
		<div class="grid gap-2 sm:grid-cols-3">
			{#each payload.options as option (option.id)}
				<Button
					variant="outline"
					size="lg"
					{disabled}
					onclick={() => answerKey(option.id)}
					data-testid={`${mode}-answer-${option.id}`}
				>
					{optionText(question, option, { noteNaming })}
				</Button>
			{/each}
		</div>
	{:else if payload?.kind === 'identify-chord'}
		<div class="flex flex-col gap-3" data-testid="synchronized-representations">
			{#each effectiveRepresentations as representation (representation)}
				<section
					class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
					data-representation={representation}
					data-testid={`synchronized-representation-${representation}`}
				>
					<ChordRepresentation
						{representation}
						chord={payload.chord}
						playable={!disabled}
						playLabel={m.quiz_chord_play()}
					/>
				</section>
			{/each}
		</div>
		<div class="grid gap-2 sm:grid-cols-2">
			{#each payload.options as option (option.id)}
				<Button
					variant="outline"
					size="lg"
					{disabled}
					onclick={() => answerKey(option.id)}
					data-testid={`${mode}-answer-${option.id}`}
				>
					{optionText(question, option, { noteNaming })}
				</Button>
			{/each}
		</div>
	{:else if payload?.kind === 'construct-chord'}
		<p class="text-xs text-muted-foreground">{m.quiz_chord_construct_hint()}</p>
		<div>
			<Button
				variant="secondary"
				size="sm"
				onclick={() => playChordNotes(payload.target.inversionNotes)}
				data-testid={`${mode}-play-chord-target`}
			>
				▶ {m.quiz_chord_play()}
			</Button>
		</div>
		<div class="flex flex-wrap gap-2">
			{#each payload.choices as choice (choice.id)}
				<button
					type="button"
					class={[
						'rounded-md border px-3 py-2 text-sm font-medium transition-colors',
						constructSelection.includes(choice.id)
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-card text-foreground hover:bg-accent',
						disabled ? 'cursor-not-allowed opacity-60' : ''
					]}
					aria-pressed={constructSelection.includes(choice.id)}
					{disabled}
					data-testid={`${mode}-chord-note-${choice.id}`}
					onclick={() => toggleConstructNote(choice.id)}
				>
					{chordNoteLabel(choice)}
				</button>
			{/each}
		</div>
		{#if selectedConstructNotes.length > 0}
			<div class="flex flex-col gap-1">
				<span class="text-xs text-muted-foreground">{m.quiz_chord_selected_notes()}</span>
				<div class="flex flex-col gap-3" data-testid="synchronized-representations">
					{#each effectiveRepresentations as representation (representation)}
						<section
							class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
							data-representation={representation}
							data-testid={`synchronized-representation-${representation}`}
						>
							<ChordRepresentation
								{representation}
								notes={selectedConstructNotes}
								playable={!disabled}
								playLabel={m.quiz_chord_play()}
							/>
						</section>
					{/each}
				</div>
			</div>
		{/if}
		<div>
			<Button
				disabled={disabled || constructSelection.length !== payload.target.inversionNotes.length}
				onclick={submitConstructChord}
				data-testid={`${mode}-chord-construct-check`}
			>
				{m.quiz_chord_construct_check()}
			</Button>
		</div>
	{:else if payload?.kind === 'fix-chord'}
		<div class="flex flex-col gap-3" data-testid="synchronized-representations">
			{#each effectiveRepresentations as representation (representation)}
				<section
					class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
					data-representation={representation}
					data-testid={`synchronized-representation-${representation}`}
				>
					<ChordRepresentation
						{representation}
						notes={payload.presentedNotes}
						playable={!disabled}
						playLabel={m.quiz_chord_play()}
					/>
				</section>
			{/each}
		</div>
		<p class="text-xs text-muted-foreground">{m.quiz_chord_choose_replacement()}</p>
		<div class="grid gap-2 sm:grid-cols-4">
			{#each payload.choices as choice (choice.id)}
				<Button
					variant="outline"
					size="lg"
					{disabled}
					onclick={() => answerKey(choice.id)}
					data-testid={`${mode}-chord-fix-${choice.id}`}
				>
					{chordNoteLabel(choice)}
				</Button>
			{/each}
		</div>
	{:else}
		<div class="grid gap-2 sm:grid-cols-2">
			{#each options as option (option.id)}
				<Button
					variant="outline"
					size="lg"
					{disabled}
					onclick={() => answerKey(option.id)}
					data-testid={`${mode}-answer-${option.id}`}
				>
					{optionText(question, option, { noteNaming })}
				</Button>
			{/each}
		</div>
	{/if}
</div>
