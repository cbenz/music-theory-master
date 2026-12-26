<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.ts';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import QuestionCard from '#lib/components/QuestionCard.svelte';
	import {
		evaluateAnswer,
		isAnswerCorrect,
		type NoteNaming,
		type Question,
		type QuizQuestionState
	} from '#lib/domain/index.ts';
	import { hintText, optionText, questionOptions, questionText } from '#lib/i18n/labels.ts';
	import { questionKind } from '#lib/i18n/question-labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		question,
		noteNaming = 'letters',
		hideStaff = false,
		globalKeyboardNoteNames = true,
		keyboardNoteNamesOverride = null,
		answer,
		revealed,
		locked,
		passed,
		skipped,
		onanswer
	}: {
		question: Question;
		noteNaming?: NoteNaming;
		hideStaff?: boolean;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
		answer: unknown;
		revealed: boolean;
		locked: boolean;
		passed: boolean;
		skipped: boolean;
		onanswer: (answer: unknown) => void;
	} = $props();

	const correct = $derived(isAnswerCorrect(question, answer));
	const kind = $derived(questionKind(question));
	const hint = $derived(hintText(question.hint));
	const options = $derived(
		questionOptions(question).map((option) => ({
			option,
			correct: isAnswerCorrect(question, option.id)
		}))
	);

	function stateFor(question: Question): QuizQuestionState {
		const questionEvaluation = evaluateAnswer(question, answer);
		return {
			questionId: question.id,
			answer,
			evaluation: questionEvaluation,
			hintUsed: false,
			attempts: questionEvaluation.status === 'unanswered' ? 0 : 1,
			incorrectAttempts: questionEvaluation.status === 'incorrect' ? 1 : 0
		};
	}

	function optionClass(optionId: string, optionCorrect: boolean): string {
		const selected = answer === optionId;
		if (selected && optionCorrect) return 'border-emerald-600 bg-emerald-50 text-emerald-950';
		if (selected && !optionCorrect) return 'border-red-600 bg-red-50 text-red-950';
		if (locked && !skipped && optionCorrect) {
			return 'border-emerald-300 bg-emerald-50/60 text-emerald-900';
		}
		return 'border-border bg-card hover:bg-accent/60';
	}
</script>

<div class="min-w-0" data-testid="step-checkpoint-card" data-revealed={revealed}>
	<Card.Root
		class={revealed
			? 'overflow-hidden shadow-sm'
			: 'overflow-hidden border-dashed bg-muted/30 text-muted-foreground shadow-none'}
	>
		<Card.Header class="gap-1 p-4">
			<h2 class="text-base leading-snug font-semibold">{m.tutorial_mini_quiz_heading()}</h2>
			<div class="text-xs text-muted-foreground" data-testid="step-checkpoint-status">
				{#if !revealed}
					{m.tutorial_mini_quiz_locked()}
				{:else if passed}
					<span
						class="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
					>
						{m.tutorial_mini_quiz_passed()}
					</span>
				{:else if skipped && locked}
					{m.tutorial_mini_quiz_skipped()}
				{:else if locked}
					{m.tutorial_mini_quiz_locked_answers()}
				{:else}
					{m.tutorial_mini_quiz_status({ solved: correct ? 1 : 0, total: 1 })}
				{/if}
			</div>
		</Card.Header>
		{#if revealed}
			<Card.Content class="border-t p-4">
				<div class="quiz-reveal flex flex-col gap-4" data-testid="step-checkpoint-content">
					<fieldset
						class="flex flex-col gap-2"
						data-testid={`step-checkpoint-question-${question.id}`}
					>
						<legend class="text-sm leading-snug font-medium">{questionText(question)}</legend>
						{#if kind !== 'choice'}
							<QuestionCard
								{question}
								questionState={stateFor(question)}
								{noteNaming}
								{hideStaff}
								{globalKeyboardNoteNames}
								{keyboardNoteNamesOverride}
								disabled={locked || correct}
								testIdPrefix={`step-checkpoint-${question.id}`}
								onAnswer={(value) => onanswer(value)}
							/>
						{:else}
							<div class="flex flex-col gap-1.5">
								{#each options as entry (entry.option.id)}
									<div class="flex items-stretch gap-1.5">
										<button
											type="button"
											aria-pressed={answer === entry.option.id}
											disabled={locked || correct}
											data-testid={`step-checkpoint-option-${question.id}-${entry.option.id}`}
											onclick={() => onanswer(entry.option.id)}
											class={[
												'min-w-0 flex-1 rounded-md border px-3 py-2 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-default',
												optionClass(entry.option.id, entry.correct),
												locked || correct ? 'cursor-default' : ''
											]}
										>
											<span class="flex flex-wrap items-center justify-between gap-2">
												<span>
													{optionText(entry.option, { question, noteNaming })}
												</span>
												{#if answer === entry.option.id}
													{#if entry.correct}
														<span class="shrink-0 text-xs font-semibold text-emerald-700">
															{m.tutorial_mini_quiz_correct()}
														</span>
													{:else}
														<span class="shrink-0 text-xs font-semibold text-red-700">
															{m.tutorial_mini_quiz_incorrect()}
														</span>
													{/if}
												{/if}
											</span>
										</button>
										{#if hint && (correct || (locked && !skipped && entry.correct))}
											<Popover.Root>
												<Popover.Trigger
													class="flex h-9 w-9 shrink-0 items-center justify-center self-center rounded-full border bg-card text-xs font-semibold text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
													aria-label={m.tutorial_mini_quiz_explanation({
														option: optionText(entry.option, { question, noteNaming })
													})}
													data-testid={`step-checkpoint-explanation-${question.id}-${entry.option.id}`}
												>
													?
												</Popover.Trigger>
												<Popover.Content
													side="right"
													class="w-auto max-w-64 p-3 text-xs leading-relaxed"
													data-testid="step-checkpoint-explanation-popover"
												>
													{hint}
												</Popover.Content>
											</Popover.Root>
										{/if}
									</div>
								{/each}
							</div>
						{/if}
					</fieldset>
					{#if locked && skipped && !correct}
						<p class="text-xs text-muted-foreground">
							{m.tutorial_mini_quiz_not_completed()}
						</p>
					{/if}
				</div>
			</Card.Content>
		{/if}
	</Card.Root>
</div>

<style>
	@keyframes quiz-reveal {
		from {
			opacity: 0;
			transform: translateY(-6px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.quiz-reveal {
		animation: quiz-reveal 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	@media (prefers-reduced-motion: reduce) {
		.quiz-reveal {
			animation: none;
		}
	}
</style>
