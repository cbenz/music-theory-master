<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { answerFeedbackTextClass } from './answer-button-tone.ts';
	import type { NoteNaming, QuizQuestionScore, QuizSessionScore } from '#lib/domain/index.ts';
	import { questionAnswerLabel, questionText, questionTypeLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		results,
		score,
		noteNaming,
		itemTestIdPrefix = 'result',
		scoreTestId = 'quiz-result-score',
		correctTestId = 'quiz-result-correct',
		hintPenaltyTestId = 'result-hint-penalty',
		showHintPenalty = true,
		replayLabel,
		replayTestId = 'quiz-replay',
		onReplay,
		backLabel,
		backTestId = 'quiz-back',
		onBack
	}: {
		results: QuizQuestionScore[];
		score: QuizSessionScore;
		noteNaming: NoteNaming;
		itemTestIdPrefix?: string;
		scoreTestId?: string;
		correctTestId?: string;
		hintPenaltyTestId?: string;
		showHintPenalty?: boolean;
		replayLabel: string;
		replayTestId?: string;
		onReplay: () => void;
		backLabel?: string;
		backTestId?: string;
		onBack?: () => void;
	} = $props();
</script>

<header class="flex flex-col gap-2">
	<h1 class="text-3xl font-semibold tracking-tight">{m.quiz_result_title()}</h1>
	<div class="flex items-baseline gap-2">
		<span class="text-sm font-medium text-muted-foreground">{m.quiz_result_score()}</span>
		<output class="text-4xl font-semibold tracking-tight tabular-nums" data-testid={scoreTestId}>
			{score.score} / {score.maxScore}
		</output>
	</div>
	<p class="text-sm text-muted-foreground" data-testid={correctTestId}>
		{m.quiz_result_correct({ correct: score.correct, total: score.total })}
	</p>
</header>
<ul class="flex flex-col gap-2">
	{#each results as result (result.questionId)}
		<li>
			<details
				class="rounded-lg border bg-card px-3 py-2 text-sm"
				data-testid={`${itemTestIdPrefix}-item`}
			>
				<summary
					class="flex cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-1"
					data-testid={`${itemTestIdPrefix}-summary`}
				>
					<span class="min-w-0 flex-1">{questionText(result.question)}</span>
					<span class="flex items-center gap-2">
						<span class="text-xs text-muted-foreground">
							{questionTypeLabel(result.question)}
						</span>
						{#if showHintPenalty && result.hintUsed}
							<span
								class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-950/60 dark:text-amber-100"
								data-testid={hintPenaltyTestId}
							>
								{m.quiz_hint_penalty_badge()}
							</span>
						{/if}
						<span
							class={[
								'font-mono font-semibold tabular-nums',
								answerFeedbackTextClass(result.correct)
							]}
							data-testid="result-question-score"
						>
							{result.score} / {result.maxScore}
						</span>
					</span>
				</summary>
				<dl class="mt-2 grid gap-1 border-t pt-2 text-sm">
					<div>
						<dt class="inline font-medium text-muted-foreground">{m.quiz_recap_selected()}:</dt>
						<dd class="inline" data-testid={`${itemTestIdPrefix}-selected`}>
							{questionAnswerLabel(result.question, result.selectedAnswer, { noteNaming }) || '—'}
						</dd>
					</div>
					<div>
						<dt class="inline font-medium text-muted-foreground">{m.quiz_recap_expected()}:</dt>
						<dd class="inline" data-testid={`${itemTestIdPrefix}-expected`}>
							{questionAnswerLabel(result.question, result.expectedAnswer.value, { noteNaming })}
						</dd>
					</div>
				</dl>
			</details>
		</li>
	{/each}
</ul>
<div class="flex flex-wrap gap-2">
	<Button onclick={onReplay} data-testid={replayTestId}>{replayLabel}</Button>
	{#if backLabel && onBack}
		<Button variant="outline" onclick={onBack} data-testid={backTestId}>{backLabel}</Button>
	{/if}
</div>
