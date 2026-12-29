<script lang="ts">
	import { untrack } from 'svelte';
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

	let { question, testId }: { question: Question; testId: string } = $props();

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

	let questionState = $state<QuizQuestionState>(untrack(() => emptyState(question)));

	function answer(value: unknown): void {
		const evaluation = evaluateAnswer(question, value);
		if (evaluation.status === 'unanswered') return;
		questionState = {
			questionId: question.id,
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
		if (question.expectedAnswer.type === 'note-dictation') {
			const ids = noteDictationExpectedIds(question);
			if (ids.length === 0) return [];
			return ids.map((id, index) => (index === ids.length - 1 ? (id === 'C4' ? 'D4' : 'C4') : id));
		}
		if (question.expectedAnswer.type === 'written-rhythm-dictation') {
			const events = writtenRhythmDictationExpectedEvents(question);
			return events.map((event, index) =>
				index === 0 ? event : { ...event, duration: event.duration === 1 ? 2 : 1 }
			);
		}
		const onsets = tappedRhythmDictationExpectedOnsets(question);
		if (onsets.length === 0) return [];
		return onsets.map((onset, index) => (index === 0 ? onset + 0.6 : onset));
	}

	function showFeedback(): void {
		answer(wrongAnswer());
	}
</script>

<article
	class="flex flex-col gap-3 rounded-lg border bg-card p-3"
	data-testid={testId}
	data-preview-card="true"
	data-question-id={question.id}
	data-testid-prefix={testId}
	data-prompt-representation={question.promptRepresentation ?? ''}
	data-prompt-audio={question.promptAudio === undefined ? '' : String(question.promptAudio)}
	data-timing={question.timing ?? ''}
>
	<header class="flex flex-wrap items-center justify-between gap-2">
		<span
			class="text-xs font-medium text-muted-foreground"
			data-testid="bench-dictation-preview-label"
		>
			{question.generated?.templateId ?? question.id}
		</span>
		<button
			type="button"
			class="rounded border px-2 py-1 text-xs"
			data-testid={`${testId}-show-feedback`}
			onclick={showFeedback}
		>
			{m.bench_dictation_preview_feedback()}
		</button>
	</header>
	<QuestionCard
		{question}
		{questionState}
		noteNaming="letters"
		testIdPrefix={testId}
		onAnswer={answer}
	/>
</article>
