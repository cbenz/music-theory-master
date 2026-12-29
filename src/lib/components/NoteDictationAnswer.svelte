<script lang="ts">
	import { untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import PianoRoll from './representations/PianoRoll.svelte';
	import type { PianoRollEvent } from './representations/piano-layout.ts';
	import {
		NOTE_NAMES,
		createSpelledNote,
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
		testIdPrefix = 'quiz',
		onAnswer
	}: {
		question: Question;
		questionAnswer?: unknown;
		noteNaming?: NoteNaming;
		disabled?: boolean;
		showCorrection?: boolean;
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

	function parseAnswerItems(answer: unknown): Array<{ noteId: string; start?: number }> {
		if (!Array.isArray(answer)) return [];
		const items: Array<{ noteId: string; start?: number }> = [];
		for (const item of answer) {
			if (typeof item === 'string') {
				const spelled = spelledNoteFromId(item.trim());
				if (spelled) items.push({ noteId: spelled.id });
				continue;
			}
			if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
			const record = item as Record<string, unknown>;
			let noteId: string | undefined;
			if (typeof record.noteId === 'string') {
				noteId = spelledNoteFromId(record.noteId.trim())?.id;
			} else if (typeof record.note === 'string') {
				noteId = spelledNoteFromId(record.note.trim())?.id;
			} else if (record.note && typeof record.note === 'object') {
				const nested = record.note as Record<string, unknown>;
				if (typeof nested.id === 'string') noteId = spelledNoteFromId(nested.id.trim())?.id;
			} else if (typeof record.id === 'string') {
				noteId = spelledNoteFromId(record.id.trim())?.id;
			}
			if (!noteId) continue;
			const start =
				typeof record.start === 'number' && Number.isFinite(record.start)
					? record.start
					: undefined;
			items.push({ noteId, start });
		}
		return items;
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
		const parsed = parseAnswerItems(answer);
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

	const timelineDuration = $derived(Math.max(8, expectedIds.length));

	function handleEventCreate(event: PianoRollEvent) {
		if (disabled) return;
		events = [...events, { ...event, duration: 1, readonly: false }];
	}

	function handleEventUpdate(updated: PianoRollEvent) {
		if (disabled) return;
		events = events.map((event) => {
			if (event.id !== updated.id) return event;
			if (event.readonly) return event;
			return { ...updated, duration: 1, readonly: false };
		});
	}

	function handleEventDelete(event: PianoRollEvent) {
		if (disabled || event.readonly) return;
		events = events.filter((candidate) => candidate.id !== event.id);
		selectedEventIds = selectedEventIds.filter((id) => id !== event.id);
	}

	function handleEventSelect(event: PianoRollEvent, options?: SelectionOptions) {
		if (options?.additive) {
			selectedEventIds = selectedEventIds.includes(event.id)
				? selectedEventIds.filter((id) => id !== event.id)
				: [...selectedEventIds, event.id];
		} else {
			selectedEventIds = [event.id];
		}
	}

	function submit() {
		if (disabled || events.length <= 1) return;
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
</script>

<div
	class="flex flex-col gap-3"
	data-testid={`${testIdPrefix}-note-dictation-control`}
	data-disabled={disabled ? 'true' : 'false'}
>
	{#if firstNoteId}
		<PianoRoll
			notes={pianoRollNotes}
			{events}
			{selectedEventIds}
			{disabled}
			selectable={!disabled}
			editable={!disabled}
			allowResize={false}
			allowMove={!disabled}
			defaultDuration={1}
			snapStep={1}
			duration={timelineDuration}
			showNoteNames
			{noteNaming}
			testIdPrefix={`${testIdPrefix}-note-dictation-cell`}
			containerTestId={`${testIdPrefix}-note-dictation-roll`}
			onEventCreate={handleEventCreate}
			onEventUpdate={handleEventUpdate}
			onEventDelete={handleEventDelete}
			onEventSelect={handleEventSelect}
			onEventSelectionChange={(ids: readonly string[]) => (selectedEventIds = [...ids])}
		/>
	{/if}

	<div class="flex flex-wrap items-center gap-3">
		<Button
			size="sm"
			disabled={disabled || events.length <= 1}
			onclick={submit}
			data-testid={`${testIdPrefix}-note-dictation-validate`}
		>
			{m.quiz_validate()}
		</Button>
	</div>

	{#if showCorrection}
		<div class="flex flex-col gap-2" data-testid={`${testIdPrefix}-note-dictation-correction`}>
			<p class="text-sm font-medium">{m.dictation_correction_label()}</p>
			<PianoRoll
				notes={pianoRollNotes}
				events={correctionEvents}
				disabled
				selectable={false}
				editable={false}
				allowResize={false}
				allowMove={false}
				duration={timelineDuration}
				showNoteNames
				{noteNaming}
				testIdPrefix={`${testIdPrefix}-note-dictation-correction-cell`}
				containerTestId={`${testIdPrefix}-note-dictation-correction-roll`}
			/>
		</div>
	{/if}
</div>
