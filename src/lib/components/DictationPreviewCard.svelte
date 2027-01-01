<script lang="ts">
	import { untrack } from 'svelte';
	import { RefreshCw, RotateCcw } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { NativeSelect } from '#lib/components/ui/native-select/index.ts';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import QuestionCard from './QuestionCard.svelte';
	import {
		evaluateAnswer,
		NOTE_DICTATION_BEAT_COUNTS,
		noteDictationExpectedBeats,
		noteDictationExpectedIds,
		tappedRhythmDictationExpectedOnsets,
		writtenRhythmDictationExpectedEvents,
		type Question,
		type QuizQuestionState
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		question,
		regenerate,
		testId
	}: {
		question: Question;
		regenerate: (previous: Question, options?: { beats?: number }) => Question;
		testId: string;
	} = $props();

	function emptyState(question: Question): QuizQuestionState {
		return {
			questionId: question.id,
			answer: undefined,
			evaluation: evaluateAnswer(question, undefined),
			hintUsed: false,
			attempts: 0,
			incorrectAttempts: 0
		};
	}

	let currentQuestion = $state<Question>(untrack(() => question));
	let selectedBeats = $state<number | null>(null);
	let playClickedNotes = $state(true);
	let noteDictationMetronome = $state(true);
	const isNoteDictation = $derived(currentQuestion.expectedAnswer.type === 'note-dictation');
	const noteDictationBeats = $derived(
		isNoteDictation ? (selectedBeats ?? noteDictationExpectedBeats(currentQuestion)) : 0
	);
	let questionState = $state<QuizQuestionState>(untrack(() => emptyState(currentQuestion)));
	let instance = $state(0);

	function resetState(target: Question): void {
		questionState = emptyState(target);
		instance += 1;
	}

	function answer(value: unknown): void {
		const evaluation = evaluateAnswer(currentQuestion, value);
		if (evaluation.status === 'unanswered') return;
		questionState = {
			questionId: currentQuestion.id,
			answer: value,
			evaluation,
			firstAnswer: questionState.firstAnswer ?? value,
			firstEvaluation: questionState.firstEvaluation ?? evaluation,
			hintUsed: questionState.hintUsed,
			attempts: questionState.attempts + 1,
			incorrectAttempts:
				questionState.incorrectAttempts + (evaluation.status === 'incorrect' ? 1 : 0)
		};
	}

	function wrongAnswer(): unknown {
		if (currentQuestion.expectedAnswer.type === 'note-dictation') {
			const ids = noteDictationExpectedIds(currentQuestion);
			if (ids.length === 0) return [];
			return ids.map((id, index) => (index === ids.length - 1 ? (id === 'C4' ? 'D4' : 'C4') : id));
		}
		if (currentQuestion.expectedAnswer.type === 'written-rhythm-dictation') {
			const events = writtenRhythmDictationExpectedEvents(currentQuestion);
			return events.map((event, index) =>
				index === 0 ? event : { ...event, duration: event.duration === 1 ? 2 : 1 }
			);
		}
		const onsets = tappedRhythmDictationExpectedOnsets(currentQuestion);
		if (onsets.length === 0) return [];
		return onsets.map((onset, index) => (index === 0 ? onset + 0.6 : onset));
	}

	function showFeedback(): void {
		answer(wrongAnswer());
	}

	function resetQuestion(): void {
		resetState(currentQuestion);
	}

	function regenerateQuestion(): void {
		currentQuestion = regenerate(
			currentQuestion,
			selectedBeats === null ? undefined : { beats: selectedBeats }
		);
		resetState(currentQuestion);
	}

	function chooseNoteDictationBeats(beats: number): void {
		selectedBeats = beats;
		currentQuestion = regenerate(currentQuestion, { beats });
		resetState(currentQuestion);
	}
</script>

<article
	class="flex flex-col gap-3"
	data-testid={testId}
	data-preview-card="true"
	data-question-id={currentQuestion.id}
	data-testid-prefix={testId}
	data-prompt-representation={currentQuestion.promptRepresentation ?? ''}
	data-prompt-audio={currentQuestion.promptAudio === undefined
		? ''
		: String(currentQuestion.promptAudio)}
	data-timing={currentQuestion.timing ?? ''}
>
	<header
		class="flex flex-wrap items-center justify-start gap-2 rounded-md border border-dashed px-2 py-1.5"
		data-testid={`${testId}-toolbar`}
	>
		<div class="flex flex-wrap items-center gap-1">
			{#if isNoteDictation}
				<NativeSelect
					class="h-7 text-xs"
					value={String(noteDictationBeats)}
					aria-label={m.bench_note_dictation_beats()}
					data-testid={`${testId}-beats`}
					onchange={(event: Event & { currentTarget: HTMLSelectElement }) =>
						chooseNoteDictationBeats(Number(event.currentTarget.value))}
				>
					{#each NOTE_DICTATION_BEAT_COUNTS as beats (beats)}
						<option value={String(beats)}>
							{m.rhythm_beats_value({ beats })}
						</option>
					{/each}
				</NativeSelect>
				<label
					for={`${testId}-play-notes-switch`}
					class="flex items-center gap-1.5 text-xs font-medium"
				>
					<Switch
						id={`${testId}-play-notes-switch`}
						bind:checked={playClickedNotes}
						data-testid={`${testId}-play-notes`}
					/>
					<span>{m.bench_note_dictation_play_notes()}</span>
				</label>
				<label
					for={`${testId}-metronome-switch`}
					class="flex items-center gap-1.5 text-xs font-medium"
				>
					<Switch
						id={`${testId}-metronome-switch`}
						bind:checked={noteDictationMetronome}
						data-testid={`${testId}-metronome`}
					/>
					<span>{m.dictation_metronome()}</span>
				</label>
			{/if}
			<Button
				variant="ghost"
				size="icon-sm"
				onclick={resetQuestion}
				aria-label={m.bench_reset_question()}
				title={m.bench_reset_question()}
				data-testid={`${testId}-reset`}
			>
				<RotateCcw class="h-3.5 w-3.5" aria-hidden="true" />
			</Button>
			<Button
				variant="ghost"
				size="icon-sm"
				onclick={regenerateQuestion}
				aria-label={m.bench_regenerate()}
				title={m.bench_regenerate()}
				data-testid={`${testId}-regenerate`}
			>
				<RefreshCw class="h-3.5 w-3.5" aria-hidden="true" />
			</Button>
			<Button
				variant="outline"
				size="sm"
				class="h-7 px-2 text-xs"
				data-testid={`${testId}-show-feedback`}
				onclick={showFeedback}
			>
				{m.bench_dictation_preview_feedback()}
			</Button>
		</div>
	</header>
	{#key instance}
		<QuestionCard
			question={currentQuestion}
			{questionState}
			noteNaming="letters"
			playNoteDictationNotes={playClickedNotes}
			{noteDictationMetronome}
			testIdPrefix={testId}
			framed={false}
			onAnswer={answer}
		/>
	{/key}
</article>
