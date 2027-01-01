<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { getAudioPort, getClockPort } from '#lib/audio/ports.ts';
	import { PianoRollPlayback } from './piano-roll-playback.svelte.ts';
	import PianoRoll from './representations/PianoRoll.svelte';
	import type { PianoRollEvent, RepresentationNote } from './representations/piano-layout.ts';
	import {
		NOTE_DICTATION_TEMPO,
		NOTE_NAMES,
		createSpelledNote,
		noteDictationAnswerItems,
		noteDictationExpectedBeats,
		noteDictationExpectedIds,
		noteDictationSequenceFromAnswer,
		spelledNoteFromId,
		type NoteNaming,
		type Question,
		type SpelledNote
	} from '#lib/domain/index.ts';
	import type { SelectionOptions } from './representations/selection.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		question,
		questionAnswer = undefined,
		noteNaming = 'letters',
		disabled = false,
		showCorrection = false,
		validated = false,
		incorrect = false,
		correct = false,
		promptPlaying = false,
		playSelectedNotes = true,
		playAddedNotes = true,
		testIdPrefix = 'quiz',
		onAnswer
	}: {
		question: Question;
		questionAnswer?: unknown;
		noteNaming?: NoteNaming;
		disabled?: boolean;
		showCorrection?: boolean;
		validated?: boolean;
		incorrect?: boolean;
		correct?: boolean;
		promptPlaying?: boolean;
		playSelectedNotes?: boolean;
		playAddedNotes?: boolean;
		testIdPrefix?: string;
		onAnswer: (answer: unknown) => void;
	} = $props();

	const expectedIds = $derived(noteDictationExpectedIds(question));
	const firstNoteId = $derived(expectedIds[0] ?? null);
	const parameters = $derived(question.parameters ?? {});
	const pianoRollNotes = $derived.by((): SpelledNote[] => {
		const configuredStart =
			typeof parameters.startOctave === 'number' && Number.isInteger(parameters.startOctave)
				? parameters.startOctave
				: undefined;
		const configuredOctaves =
			typeof parameters.octaves === 'number' && parameters.octaves > 0
				? Math.trunc(parameters.octaves)
				: undefined;
		const expectedOctaves = expectedIds
			.map((id) => spelledNoteFromId(id)?.octave)
			.filter((octave): octave is number => octave !== undefined);
		const minExpected = expectedOctaves.length > 0 ? Math.min(...expectedOctaves) : 4;
		const maxExpected = expectedOctaves.length > 0 ? Math.max(...expectedOctaves) : 4;
		const startOctave = configuredStart ?? minExpected;
		const octaveCount = configuredOctaves ?? Math.max(1, maxExpected - startOctave + 1);
		const notes: SpelledNote[] = [];
		for (let octave = startOctave; octave < startOctave + octaveCount; octave += 1) {
			for (const letter of NOTE_NAMES) {
				notes.push(createSpelledNote(letter, 0, octave));
			}
		}
		return notes;
	});

	function noteFromId(noteId: string): SpelledNote | null {
		return spelledNoteFromId(noteId) ?? null;
	}

	function buildEvents(answer: unknown): PianoRollEvent[] {
		const list: PianoRollEvent[] = [];
		const firstId = noteDictationExpectedIds(question)[0];
		if (firstId) {
			const note = noteFromId(firstId);
			if (note) {
				list.push({
					id: 'given-first',
					note,
					start: 0,
					duration: 1,
					readonly: true
				});
			}
		}
		const parsed = noteDictationAnswerItems(answer) ?? [];
		const later = parsed.length > 0 && parsed[0]?.noteId === firstId ? parsed.slice(1) : parsed;
		later.forEach((item, index) => {
			const note = noteFromId(item.noteId);
			if (!note) return;
			list.push({
				id: `note-${index + 1}`,
				note,
				start: item.start ?? index + 1,
				duration: 1
			});
		});
		return list;
	}

	function orderedEvents(): PianoRollEvent[] {
		return [...events]
			.map((event, index) => ({ event, index }))
			.sort((left, right) => left.event.start - right.event.start || left.index - right.index)
			.map((entry) => entry.event);
	}

	function orderedNoteIds(): string[] {
		return orderedEvents().map((event) => event.note.id);
	}

	let events = $state<PianoRollEvent[]>(untrack(() => buildEvents(questionAnswer)));
	let selectedEventIds = $state<string[]>([]);
	let syncedQuestionId = untrack(() => question.id);
	let syncedAnswer = untrack(() => questionAnswer);
	let justCreatedEventId: string | null = null;

	$effect(() => {
		const nextQuestionId = question.id;
		const nextAnswer = questionAnswer;
		if (nextQuestionId === syncedQuestionId && nextAnswer === syncedAnswer) return;
		syncedQuestionId = nextQuestionId;
		syncedAnswer = nextAnswer;
		const incoming = noteDictationSequenceFromAnswer(nextAnswer) ?? [];
		const current = orderedNoteIds();
		if (incoming.length > 0 && incoming.join('|') === current.join('|')) return;
		events = buildEvents(nextAnswer);
		selectedEventIds = [];
	});

	const timelineDuration = $derived(noteDictationExpectedBeats(question));

	const playback = new PianoRollPlayback(getAudioPort(), getClockPort(), {
		getEvents: () => events,
		getTimeline: () => ({ total: timelineDuration, beatsPerUnit: 1, beatsPerBar: 4 }),
		tempoBpm: NOTE_DICTATION_TEMPO,
		metronome: true
	});
	onDestroy(() => playback.destroy());

	const playingEventIds = $derived.by(() => {
		const head = playback.playhead;
		if (!playback.playing || head === null) return [];
		return events
			.filter((event) => head >= event.start - 1e-6 && head < event.start + event.duration - 1e-6)
			.map((event) => event.id);
	});

	function playEventNote(note: RepresentationNote) {
		if (promptPlaying) return;
		getAudioPort().playNote({ frequencyHz: note.frequencyHz, midi: note.midi });
	}

	function handlePitchRowClick(note: RepresentationNote) {
		if (disabled || !playSelectedNotes) return;
		playEventNote(note);
	}

	function handleEventCreate(event: PianoRollEvent) {
		if (disabled || validated) return;
		const existing = events.find(
			(candidate) => candidate.start === event.start && !candidate.readonly
		);
		const readonlyAtSameStart = events.some(
			(candidate) => candidate.start === event.start && candidate.readonly
		);
		if (!existing && readonlyAtSameStart) return;
		if (existing) {
			const previousId = existing.id;
			events = events
				.filter(
					(candidate) =>
						candidate.id === previousId || candidate.start !== event.start || candidate.readonly
				)
				.map((candidate) =>
					candidate.id === previousId ? { ...event, duration: 1, readonly: false } : candidate
				);
			selectedEventIds = selectedEventIds.map((id) => (id === previousId ? event.id : id));
		} else {
			events = [...events, { ...event, duration: 1, readonly: false }];
		}
		if (playAddedNotes) {
			justCreatedEventId = event.id;
			playEventNote(event.note);
		}
	}

	function handleEventUpdate(updated: PianoRollEvent) {
		if (disabled || validated) return;
		events = events.map((event) => {
			if (event.id !== updated.id) return event;
			if (event.readonly) return event;
			return { ...updated, duration: 1, readonly: false };
		});
	}

	function handleEventDelete(event: PianoRollEvent) {
		if (disabled || validated || event.readonly) return;
		events = events.filter((candidate) => candidate.id !== event.id);
		selectedEventIds = selectedEventIds.filter((id) => id !== event.id);
	}

	function handleEventSelect(event: PianoRollEvent, options?: SelectionOptions) {
		const target = events.find((candidate) => candidate.id === event.id);
		if (!target) return;
		const skipPlayback = justCreatedEventId === target.id;
		if (skipPlayback) justCreatedEventId = null;
		if (options?.additive) {
			selectedEventIds = selectedEventIds.includes(target.id)
				? selectedEventIds.filter((id) => id !== target.id)
				: [...selectedEventIds, target.id];
		} else {
			selectedEventIds = [target.id];
		}
		if (playSelectedNotes && !disabled && !skipPlayback) playEventNote(target.note);
	}

	function submit() {
		if (disabled || validated || events.length <= 1) return;
		onAnswer(orderedNoteIds());
	}

	const correctionEvents = $derived.by((): PianoRollEvent[] =>
		expectedIds.flatMap((noteId, index) => {
			const note = noteFromId(noteId);
			if (!note) return [];
			return [
				{
					id: `expected-${index}`,
					note,
					start: index,
					duration: 1,
					readonly: true
				}
			];
		})
	);

	const incorrectEventIds = $derived.by((): string[] => {
		if (!incorrect) return [];
		return orderedEvents()
			.filter((event, index) => expectedIds[index] !== event.note.id)
			.map((event) => event.id);
	});

	function playCorrectionEvent(event: PianoRollEvent) {
		if (disabled || !playSelectedNotes) return;
		playEventNote(event.note);
	}
</script>

<div
	class={[
		'flex flex-col gap-3',
		correct
			? '-m-3 rounded-lg border border-emerald-300/60 bg-emerald-50/60 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30'
			: incorrect
				? '-m-3 rounded-lg border border-red-300/60 bg-red-50/60 p-3 dark:border-red-900/50 dark:bg-red-950/30'
				: ''
	]}
	data-testid={`${testIdPrefix}-note-dictation-control`}
	data-disabled={disabled ? 'true' : 'false'}
	data-incorrect={incorrect ? 'true' : 'false'}
	data-correct={correct ? 'true' : 'false'}
	data-validated={validated ? 'true' : 'false'}
>
	{#if showCorrection}
		<div
			class="flex flex-wrap items-center gap-2 text-sm"
			data-testid={`${testIdPrefix}-note-dictation-correction`}
		>
			<p class="font-medium">{m.dictation_correction_label()}</p>
			<span
				aria-hidden="true"
				class="inline-flex h-3 w-5 rounded-sm border-2 border-dashed border-muted-foreground/60 bg-muted/60"
			></span>
		</div>
	{/if}

	{#if firstNoteId}
		<PianoRoll
			notes={pianoRollNotes}
			{events}
			feedbackEvents={showCorrection ? correctionEvents : []}
			{incorrectEventIds}
			{selectedEventIds}
			{disabled}
			selectable={!disabled}
			editable={!disabled && !validated}
			createOnPlainClick
			playback={{
				playing: playback.playing,
				playheadTime: playback.playhead,
				eventIds: playingEventIds,
				onToggle: () => playback.toggle()
			}}
			onPitchRowClick={playSelectedNotes && !disabled ? handlePitchRowClick : undefined}
			allowResize={false}
			allowMove={!disabled && !validated}
			onFeedbackEventClick={playCorrectionEvent}
			defaultDuration={1}
			snapStep={1}
			duration={timelineDuration}
			showNoteNames
			{noteNaming}
			rulerSubdivisions={1}
			pixelsPerUnit={48}
			testIdPrefix={`${testIdPrefix}-note-dictation-cell`}
			containerTestId={`${testIdPrefix}-note-dictation-roll`}
			onEventCreate={handleEventCreate}
			onEventUpdate={handleEventUpdate}
			onEventDelete={handleEventDelete}
			onEventSelect={handleEventSelect}
			onEventSelectionChange={(ids: readonly string[]) => (selectedEventIds = [...ids])}
		/>
	{/if}

	<div class="flex flex-wrap items-center justify-center gap-3">
		<Button
			size="lg"
			disabled={disabled || validated || events.length <= 1}
			onclick={submit}
			data-testid={`${testIdPrefix}-note-dictation-validate`}
		>
			{m.quiz_validate()}
		</Button>
	</div>
</div>
