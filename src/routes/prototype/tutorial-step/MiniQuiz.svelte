<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { MINI_QUIZ, type TutorialPrototypeState } from './prototype-state.svelte';

	let { state }: { state: TutorialPrototypeState } = $props();

	function isSelected(questionId: string, option: string): boolean {
		return state.quizAnswers[questionId] === option;
	}

	function showCorrect(questionId: string, option: string, correct: string): boolean {
		return state.quizChecked && option === correct;
	}

	function showWrong(questionId: string, option: string): boolean {
		return (
			state.quizChecked && isSelected(questionId, option) && !showCorrectCurrent(questionId, option)
		);
	}

	function showCorrectCurrent(questionId: string, option: string): boolean {
		const question = MINI_QUIZ.find((item) => item.id === questionId);
		return question !== undefined && option === question.correct;
	}
</script>

<div class="space-y-4" data-testid="mini-quiz">
	{#each MINI_QUIZ as question, questionIndex (question.id)}
		<fieldset class="space-y-2" disabled={state.quizLocked}>
			<legend class="text-sm leading-snug font-medium">
				{questionIndex + 1}. {question.prompt}
			</legend>
			<div class="grid gap-1.5">
				{#each question.options as option (option)}
					<button
						type="button"
						aria-pressed={isSelected(question.id, option)}
						disabled={state.quizLocked}
						data-testid={`quiz-${question.id}-${option}`}
						onclick={() => state.selectAnswer(question.id, option)}
						class={[
							'flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
							isSelected(question.id, option)
								? 'border-primary bg-accent font-medium'
								: 'border-border bg-card hover:bg-accent/60',
							showCorrect(question.id, option, question.correct)
								? 'border-emerald-600 bg-emerald-50 text-emerald-950'
								: '',
							showWrong(question.id, option) ? 'border-red-600 bg-red-50 text-red-950' : '',
							state.quizLocked ? 'cursor-default opacity-90' : ''
						]}
					>
						<span>{option}</span>
						{#if showCorrect(question.id, option, question.correct)}
							<span class="shrink-0 text-xs font-semibold text-emerald-700">✓ Correct</span>
						{:else if showWrong(question.id, option)}
							<span class="shrink-0 text-xs font-semibold text-red-700">✗ Incorrect</span>
						{/if}
					</button>
				{/each}
			</div>
			{#if state.isCorrect(question) !== undefined}
				<p
					class={[
						'rounded-md px-2.5 py-1.5 text-xs',
						state.isCorrect(question) ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'
					]}
					data-testid={`quiz-feedback-${question.id}`}
				>
					{state.isCorrect(question) ? 'Correct.' : 'Incorrect.'}
					{question.explanation}
				</p>
			{/if}
		</fieldset>
	{/each}

	<div class="flex flex-wrap items-center gap-2">
		<Button
			size="sm"
			disabled={state.quizLocked}
			onclick={() => state.verifyQuiz()}
			data-testid="verify-quiz"
		>
			{state.quizLocked ? 'Réponses verrouillées' : 'Vérifier'}
		</Button>
		{#if state.quizLocked}
			<span class="text-xs text-muted-foreground">
				{state.quizPassed
					? 'Mini-quiz validé.'
					: state.quizSkipped
						? 'Étape passée sans validation.'
						: 'Réponses verrouillées.'}
			</span>
		{:else if state.quizChecked}
			<span
				class={['text-xs font-medium', state.quizPassed ? 'text-emerald-700' : 'text-red-700']}
				data-testid="quiz-summary"
			>
				{state.quizPassed
					? 'Mini-quiz réussi : vous pouvez cliquer sur Suivant.'
					: 'Certaines réponses sont incorrectes.'}
			</span>
		{:else if state.quizSkipped}
			<span class="text-xs text-muted-foreground">Étape passée : vous pouvez continuer.</span>
		{/if}
	</div>
</div>
