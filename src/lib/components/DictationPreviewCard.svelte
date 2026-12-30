<script lang="ts">
	import { untrack } from 'svelte';
	import { RefreshCw, RotateCcw } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/card/index.ts';
	import QuestionCard from './QuestionCard.svelte';
	import {
		evaluateAnswer,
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
		regenerate: (previous: Question) => Question;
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
		currentQuestion = regenerate(currentQuestion);
		resetState(currentQuestion);
	}
</script>

<Card.Root
	class="gap-3 p-4"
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
		class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed bg-muted/30 px-2 py-1.5"
		data-testid={`${testId}-toolbar`}
	>
		<span
			class="min-w-0 font-mono text-xs break-all text-muted-foreground"
			data-testid="bench-dictation-preview-label"
		>
			{currentQuestion.generated?.templateId ?? currentQuestion.id}
		</span>
		<div class="flex flex-wrap items-center gap-1">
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
			testIdPrefix={testId}
			framed={false}
			onAnswer={answer}
		/>
	{/key}
</Card.Root>
