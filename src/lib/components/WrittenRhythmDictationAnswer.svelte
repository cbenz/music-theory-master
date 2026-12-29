<script lang="ts">
	import { untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import PianoRoll from './representations/PianoRoll.svelte';
	import RhythmSequence from './rhythm/RhythmSequence.svelte';
	import type { PianoRollEvent } from './representations/piano-layout.ts';
	import {
		WRITTEN_RHYTHM_DICTATION_TEMPO,
		createSpelledNote,
		rhythmValuesFromDictationEvents,
		writtenRhythmDictationExpectedEvents,
		writtenRhythmDictationSequenceFromAnswer,
		type Question,
		type WrittenRhythmDictationEvent
	} from '#lib/domain/index.ts';
	import type { SelectionOptions } from './representations/selection.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		question,
		questionAnswer = undefined,
		disabled = false,
		showCorrection = false,
		testIdPrefix = 'quiz',
		onAnswer
	}: {
		question: Question;
		questionAnswer?: unknown;
		disabled?: boolean;
		showCorrection?: boolean;
		testIdPrefix?: string;
		onAnswer: (answer: unknown) => void;
	} = $props();

	const rhythmNote = createSpelledNote('C', 0, 4);
	const rhythmNotes = $derived([rhythmNote]);
	const expectedEvents = $derived(writtenRhythmDictationExpectedEvents(question));
	const firstExpected = $derived(expectedEvents[0] ?? null);
	const parameters = $derived(question.parameters ?? {});
	const totalBeats = $derived.by(() => {
		if (typeof parameters.beats === 'number' && parameters.beats > 0) return parameters.beats;
		const ends = expectedEvents.map((event) => event.start + event.duration);
		return ends.length > 0 ? Math.max(...ends) : 4;
	});

	function buildEvents(answer: unknown): PianoRollEvent[] {
		const list: PianoRollEvent[] = [];
		const first = writtenRhythmDictationExpectedEvents(question)[0];
		if (first) {
			list.push({
				id: 'given-first',
				note: rhythmNote,
				start: first.start,
				duration: first.duration,
				readonly: true
			});
		}
		const parsed = writtenRhythmDictationSequenceFromAnswer(answer) ?? [];
		const later =
			parsed.length > 0 && parsed[0].start === (first?.start ?? 0) ? parsed.slice(1) : parsed;
		later.forEach((item, index) => {
			list.push({
				id: `value-${index + 1}`,
				note: rhythmNote,
				start: item.start,
				duration: item.duration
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

	function orderedAnswer(): WrittenRhythmDictationEvent[] {
		return orderedEvents().map((event) => ({ start: event.start, duration: event.duration }));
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
		const incoming = writtenRhythmDictationSequenceFromAnswer(nextAnswer) ?? [];
		const current = orderedAnswer();
		if (
			incoming.length > 0 &&
			incoming.length === current.length &&
			incoming.every(
				(event, index) =>
					event.start === current[index].start && event.duration === current[index].duration
			)
		) {
			return;
		}
		events = buildEvents(nextAnswer);
		selectedEventIds = [];
	});

	const replayValues = $derived(rhythmValuesFromDictationEvents(orderedAnswer()));
	const selectedEditableEvents = $derived(
		orderedEvents().filter((event) => selectedEventIds.includes(event.id) && !event.readonly)
	);

	function nextEventId(): string {
		let index = 1;
		const used = new Set(events.map((event) => event.id));
		while (used.has(`value-${index}`)) index += 1;
		return `value-${index}`;
	}

	function overlaps(
		candidate: Pick<PianoRollEvent, 'start' | 'duration'>,
		ignoreId?: string
	): boolean {
		return events.some(
			(event) =>
				event.id !== ignoreId &&
				candidate.start < event.start + event.duration - 1e-6 &&
				event.start < candidate.start + candidate.duration - 1e-6
		);
	}

	function placementStart(duration: 1 | 2): number | undefined {
		for (let start = 0; start + duration <= totalBeats + 1e-6; start += 1) {
			if (!overlaps({ start, duration })) return start;
		}
		return undefined;
	}

	const canAddQuarter = $derived(placementStart(1) !== undefined);
	const canAddHalf = $derived(placementStart(2) !== undefined);

	function canChangeSelectedDuration(duration: 1 | 2): boolean {
		const selected = selectedEditableEvents;
		if (selected.length !== 1) return false;
		const event = selected[0];
		if (!event) return false;
		if (event.duration === duration) return false;
		if (event.start + duration > totalBeats + 1e-6) return false;
		return !overlaps({ start: event.start, duration }, event.id);
	}

	const canSetQuarter = $derived(canChangeSelectedDuration(1));
	const canSetHalf = $derived(canChangeSelectedDuration(2));

	function addValue(duration: 1 | 2) {
		if (disabled) return;
		const start = placementStart(duration);
		if (start === undefined) return;
		const created: PianoRollEvent = {
			id: nextEventId(),
			note: rhythmNote,
			start,
			duration
		};
		events = [...events, created];
		selectedEventIds = [created.id];
	}

	function handleEventCreate(event: PianoRollEvent) {
		if (disabled) return;
		const start = event.start;
		const duration = 1;
		if (start + duration > totalBeats + 1e-6 || overlaps({ start, duration })) return;
		const created = { ...event, id: nextEventId(), duration, readonly: false };
		events = [...events, created];
		selectedEventIds = [created.id];
	}

	function handleEventUpdate(updated: PianoRollEvent) {
		if (disabled) return;
		const original = events.find((event) => event.id === updated.id);
		if (!original || original.readonly) return;
		const duration = updated.duration;
		if (duration !== 1 && duration !== 2) return;
		const start =
			Number.isInteger(updated.start) && updated.start >= 0 ? updated.start : original.start;
		if (start + duration > totalBeats + 1e-6 || overlaps({ start, duration }, updated.id)) return;
		events = events.map((event) =>
			event.id === updated.id ? { ...event, start, duration } : event
		);
	}

	function setSelectedDuration(duration: 1 | 2) {
		const selected = selectedEditableEvents;
		if (selected.length !== 1 || !canChangeSelectedDuration(duration)) return;
		const target = selected[0];
		if (!target) return;
		events = events.map((event) => (event.id === target.id ? { ...event, duration } : event));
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
		onAnswer(orderedAnswer());
	}

	const correctionEvents = $derived.by((): PianoRollEvent[] =>
		expectedEvents.map((event, index) => ({
			id: `expected-${index}`,
			note: rhythmNote,
			start: event.start,
			duration: event.duration,
			readonly: true
		}))
	);
</script>

<div
	class="flex flex-col gap-3"
	data-testid={`${testIdPrefix}-written-rhythm-dictation-control`}
	data-disabled={disabled ? 'true' : 'false'}
>
	{#if firstExpected}
		<PianoRoll
			notes={rhythmNotes}
			{events}
			{selectedEventIds}
			{disabled}
			mode="rhythm"
			timeScale="beats"
			selectable={!disabled}
			editable={!disabled}
			allowResize={!disabled}
			allowMove={false}
			defaultDuration={1}
			snapStep={1}
			duration={totalBeats}
			testIdPrefix={`${testIdPrefix}-written-rhythm-dictation-cell`}
			containerTestId={`${testIdPrefix}-written-rhythm-dictation-roll`}
			onEventCreate={handleEventCreate}
			onEventUpdate={handleEventUpdate}
			onEventDelete={handleEventDelete}
			onEventSelect={handleEventSelect}
			onEventSelectionChange={(ids: readonly string[]) => (selectedEventIds = [...ids])}
		/>
	{/if}

	<div class="flex flex-wrap items-center gap-2">
		<Button
			size="sm"
			variant="outline"
			disabled={disabled || !canAddQuarter}
			onclick={() => addValue(1)}
			data-testid={`${testIdPrefix}-written-rhythm-dictation-add-quarter`}
		>
			{m.dictation_add_quarter()}
		</Button>
		<Button
			size="sm"
			variant="outline"
			disabled={disabled || !canAddHalf}
			onclick={() => addValue(2)}
			data-testid={`${testIdPrefix}-written-rhythm-dictation-add-half`}
		>
			{m.dictation_add_half()}
		</Button>
		<Button
			size="sm"
			variant="secondary"
			disabled={disabled || !canSetQuarter}
			onclick={() => setSelectedDuration(1)}
			data-testid={`${testIdPrefix}-written-rhythm-dictation-duration-quarter`}
		>
			{m.dictation_duration_quarter()}
		</Button>
		<Button
			size="sm"
			variant="secondary"
			disabled={disabled || !canSetHalf}
			onclick={() => setSelectedDuration(2)}
			data-testid={`${testIdPrefix}-written-rhythm-dictation-duration-half`}
		>
			{m.dictation_duration_half()}
		</Button>
		<Button
			size="sm"
			disabled={disabled || events.length <= 1}
			onclick={submit}
			data-testid={`${testIdPrefix}-written-rhythm-dictation-validate`}
		>
			{m.quiz_validate()}
		</Button>
	</div>

	{#if replayValues.length > 0}
		<div class="flex flex-col gap-2">
			<p
				class="text-sm font-medium"
				data-testid={`${testIdPrefix}-written-rhythm-dictation-answer-replay-label`}
			>
				{m.dictation_answer_replay_label()}
			</p>
			<RhythmSequence
				values={replayValues}
				tempo={WRITTEN_RHYTHM_DICTATION_TEMPO}
				notation
				showMeta={false}
				testId={`${testIdPrefix}-written-rhythm-dictation-answer-replay`}
			/>
		</div>
	{/if}

	{#if showCorrection}
		<div
			class="flex flex-col gap-2"
			data-testid={`${testIdPrefix}-written-rhythm-dictation-correction`}
		>
			<p class="text-sm font-medium">{m.dictation_correction_rhythm_label()}</p>
			<PianoRoll
				notes={rhythmNotes}
				events={correctionEvents}
				disabled
				mode="rhythm"
				timeScale="beats"
				beatsPerBar={4}
				selectable={false}
				editable={false}
				allowResize={false}
				allowMove={false}
				defaultDuration={1}
				snapStep={1}
				duration={totalBeats}
				testIdPrefix={`${testIdPrefix}-written-rhythm-dictation-correction-cell`}
				containerTestId={`${testIdPrefix}-written-rhythm-dictation-correction-roll`}
			/>
		</div>
	{/if}
</div>
