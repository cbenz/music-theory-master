<script lang="ts">
	import type { Snippet } from 'svelte';
	import { answerFeedbackTextClass } from './answer-button-tone.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		correct,
		mode = 'quiz',
		expectedAnswerText = null,
		firstAttemptWrong = false,
		actions
	}: {
		correct: boolean;
		mode?: 'quiz' | 'mini-quiz';
		expectedAnswerText?: string | null;
		firstAttemptWrong?: boolean;
		actions?: Snippet;
	} = $props();
</script>

<div
	class={['mt-3 flex flex-col gap-1 text-sm font-medium', answerFeedbackTextClass(correct)]}
	data-testid="quiz-feedback"
	data-correct={correct ? 'true' : 'false'}
>
	<div class="flex flex-wrap items-center gap-2">
		<p>
			{correct
				? mode === 'quiz'
					? m.quiz_feedback_correct()
					: m.question_feedback_correct()
				: mode === 'quiz'
					? m.quiz_feedback_incorrect()
					: m.question_feedback_incorrect()}
		</p>
		{@render actions?.()}
	</div>
	{#if mode === 'mini-quiz' && (!correct || firstAttemptWrong) && expectedAnswerText}
		<p class="text-foreground" data-testid="quiz-feedback-expected">
			{m.quiz_feedback_expected()}
			<span class="font-semibold">{expectedAnswerText}</span>
		</p>
	{/if}
</div>
