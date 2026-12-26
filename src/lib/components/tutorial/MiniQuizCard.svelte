<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.ts';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import QuestionCard from '#lib/components/QuestionCard.svelte';
	import {
		evaluateAnswer,
		evaluateMiniQuiz,
		getMiniQuizQuestions,
		isAnswerCorrect,
		type MixedActivity,
		type NoteNaming,
		type Question,
		type QuizQuestionState,
		type Step
	} from '#lib/domain/index.ts';
	import { hintText, optionText, questionOptions, questionText } from '#lib/i18n/labels.ts';
	import { questionKind } from '#lib/i18n/question-labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		activity,
		step,
		noteNaming = 'letters',
		hideStaff = false,
		globalKeyboardNoteNames = true,
		keyboardNoteNamesOverride = null,
		answers,
		revealed,
		locked,
		passed,
		skipped,
		onanswer
	}: {
		activity: MixedActivity;
		step: Step;
		noteNaming?: NoteNaming;
		hideStaff?: boolean;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
		answers: Record<string, unknown>;
		revealed: boolean;
		locked: boolean;
		passed: boolean;
		skipped: boolean;
		onanswer: (questionId: string, answer: unknown) => void;
	} = $props();

	const questions = $derived(step.miniQuiz ? getMiniQuizQuestions(activity, step) : []);
	const evaluation = $derived(evaluateMiniQuiz(activity, step, answers));
	const solvedCount = $derived(
		questions.filter((question) => isAnswerCorrect(question, answers[question.id])).length
	);
	const questionViews = $derived(
		questions.map((question) => ({
			question,
			kind: questionKind(question),
			hint: hintText(question.hint),
			options: questionOptions(question).map((option) => ({
				option,
				correct: isAnswerCorrect(question, option.id)
			}))
		}))
	);

	function stateFor(question: Question): QuizQuestionState {
		const answer = answers[question.id];
		const evaluation = evaluateAnswer(question, answer);
		return {
			questionId: question.id,
			answer,
			evaluation,
			hintUsed: false,
			attempts: evaluation.status === 'unanswered' ? 0 : 1,
			incorrectAttempts: evaluation.status === 'incorrect' ? 1 : 0
		};
	}

	function optionClass(question: Question, optionId: string, optionCorrect: boolean): string {
		const selected = answers[question.id] === optionId;
		if (selected && optionCorrect) return 'border-emerald-600 bg-emerald-50 text-emerald-950';
		if (selected && !optionCorrect) return 'border-red-600 bg-red-50 text-red-950';
		if (locked && optionCorrect) return 'border-emerald-300 bg-emerald-50/60 text-emerald-900';
		return 'border-border bg-card hover:bg-accent/60';
	}
</script>

<div class="min-w-0" data-testid="mini-quiz-card" data-revealed={revealed}>
	<Card.Root
		class={revealed
			? 'overflow-hidden shadow-sm'
			: 'overflow-hidden border-dashed bg-muted/30 text-muted-foreground shadow-none'}
	>
		<Card.Header class="gap-1 p-4">
			<h2 class="text-base leading-snug font-semibold">
				{m.tutorial_mini_quiz_heading({ count: questions.length })}
			</h2>
			<div class="text-xs text-muted-foreground" data-testid="mini-quiz-status">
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
					{m.tutorial_mini_quiz_status({ solved: solvedCount, total: questions.length })}
				{/if}
			</div>
		</Card.Header>
		{#if revealed}
			<Card.Content class="border-t p-4">
				<div class="quiz-reveal flex flex-col gap-4" data-testid="mini-quiz-content">
					{#each questionViews as view, questionIndex (view.question.id)}
						<fieldset
							class="flex flex-col gap-2"
							data-testid={`mini-quiz-question-${view.question.id}`}
						>
							<legend class="text-sm leading-snug font-medium">
								{questionIndex + 1}. {questionText(view.question)}
							</legend>
							{#if view.kind !== 'choice'}
								<QuestionCard
									question={view.question}
									questionState={stateFor(view.question)}
									{noteNaming}
									{hideStaff}
									{globalKeyboardNoteNames}
									{keyboardNoteNamesOverride}
									disabled={locked || isAnswerCorrect(view.question, answers[view.question.id])}
									testIdPrefix={`mini-quiz-${view.question.id}`}
									onAnswer={(value) => onanswer(view.question.id, value)}
								/>
							{:else}
								<div class="flex flex-col gap-1.5">
									{#each view.options as entry (entry.option.id)}
										<div class="flex items-stretch gap-1.5">
											<button
												type="button"
												aria-pressed={answers[view.question.id] === entry.option.id}
												disabled={locked ||
													isAnswerCorrect(view.question, answers[view.question.id])}
												data-testid={`mini-quiz-option-${view.question.id}-${entry.option.id}`}
												onclick={() => onanswer(view.question.id, entry.option.id)}
												class={[
													'min-w-0 flex-1 rounded-md border px-3 py-2 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-default',
													optionClass(view.question, entry.option.id, entry.correct),
													locked || isAnswerCorrect(view.question, answers[view.question.id])
														? 'cursor-default'
														: ''
												]}
											>
												<span class="flex flex-wrap items-center justify-between gap-2">
													<span>
														{optionText(entry.option, { question: view.question, noteNaming })}
													</span>
													{#if answers[view.question.id] === entry.option.id}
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
											{#if view.hint && (isAnswerCorrect(view.question, answers[view.question.id]) || (locked && entry.correct))}
												<Popover.Root>
													<Popover.Trigger
														class="flex h-9 w-9 shrink-0 items-center justify-center self-center rounded-full border bg-card text-xs font-semibold text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
														aria-label={m.tutorial_mini_quiz_explanation({
															option: optionText(entry.option, {
																question: view.question,
																noteNaming
															})
														})}
														data-testid={`mini-quiz-explanation-${view.question.id}-${entry.option.id}`}
													>
														?
													</Popover.Trigger>
													<Popover.Content
														side="right"
														class="w-auto max-w-64 p-3 text-xs leading-relaxed"
														data-testid="mini-quiz-explanation-popover"
													>
														{view.hint}
													</Popover.Content>
												</Popover.Root>
											{/if}
										</div>
									{/each}
								</div>
							{/if}
						</fieldset>
					{/each}
					{#if locked && skipped && !evaluation.passed}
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
