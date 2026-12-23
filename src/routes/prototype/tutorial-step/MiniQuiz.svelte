<script lang="ts">
	import InfoPopover from './InfoPopover.svelte';
	import {
		MINI_QUIZ,
		type QuizQuestion,
		type TutorialPrototypeState
	} from './prototype-state.svelte';

	let { state }: { state: TutorialPrototypeState } = $props();

	function isSelected(question: QuizQuestion, option: string): boolean {
		return state.quizAnswers[question.id] === option;
	}

	function optionClass(question: QuizQuestion, option: string): string {
		const selected = isSelected(question, option);
		const correct = option === question.correct;
		if (selected && correct) return 'border-emerald-600 bg-emerald-50 font-medium text-emerald-950';
		if (selected && !correct) return 'border-red-600 bg-red-50 font-medium text-red-950';
		if (state.quizLocked && correct) return 'border-emerald-300 bg-emerald-50/60 text-emerald-900';
		return 'border-border bg-card hover:bg-accent/60';
	}

	function showExplanation(question: QuizQuestion, option: string): boolean {
		return option === question.correct && (state.isQuestionSolved(question) || state.quizLocked);
	}
</script>

<div class="space-y-4" data-testid="mini-quiz">
	{#each MINI_QUIZ as question, questionIndex (question.id)}
		<fieldset class="space-y-2">
			<legend class="text-sm leading-snug font-medium">
				{questionIndex + 1}. {question.prompt}
			</legend>
			<div class="grid gap-1.5">
				{#each question.options as option (option)}
					<div class="flex items-stretch gap-1.5">
						<button
							type="button"
							aria-pressed={isSelected(question, option)}
							disabled={state.quizLocked || state.isQuestionSolved(question)}
							data-quiz-option
							data-testid={`quiz-${question.id}-${option}`}
							onclick={() => state.selectAnswer(question.id, option)}
							class={[
								'min-w-0 flex-1 rounded-md border px-3 py-2 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-default',
								optionClass(question, option),
								state.quizLocked || state.isQuestionSolved(question) ? 'cursor-default' : ''
							]}
						>
							<span class="flex flex-wrap items-center justify-between gap-2">
								<span>{option}</span>
								{#if isSelected(question, option)}
									{#if option === question.correct}
										<span class="shrink-0 text-xs font-semibold text-emerald-700">✓ Correct</span>
									{:else}
										<span class="shrink-0 text-xs font-semibold text-red-700">✗ Incorrect</span>
									{/if}
								{/if}
							</span>
						</button>
						{#if showExplanation(question, option)}
							<InfoPopover
								text={question.explanation}
								label={`Explication pour la réponse ${option}`}
							/>
						{/if}
					</div>
				{/each}
			</div>
		</fieldset>
	{/each}

	{#if state.quizLocked && state.quizSkipped && !state.quizPassed}
		<p class="text-xs text-muted-foreground">Étape passée : ce mini-quiz n'a pas été complété.</p>
	{/if}
</div>
