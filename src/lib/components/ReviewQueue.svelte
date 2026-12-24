<script lang="ts">
	import { onMount } from 'svelte';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import QuestionView from '#lib/components/QuestionView.svelte';
	import V2QuestionCard from '#lib/components/V2QuestionCard.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		contentCatalog,
		contentCatalogV2,
		defaultNoteNaming,
		evaluateV2Answer,
		getDueReviewItems,
		getTopic,
		getV2Question,
		getV2Topic,
		isAnswerCorrect,
		reviewIntervalDays,
		type Question,
		type ReviewItem,
		type V2Question,
		type V2QuizQuestionState
	} from '#lib/domain/index.ts';
	import { layerLabel, questionText, topicTitle } from '#lib/i18n/labels.ts';
	import { v2TopicTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	let now = $state(new Date().toISOString());
	let initialized = $state(false);
	let activeId = $state<string | null>(null);
	let feedback = $state<{ correct: boolean } | null>(null);
	let submitting = $state(false);
	let v2State = $state<V2QuizQuestionState | null>(null);
	let v2HintOpen = $state(false);

	const data = $derived(userDataStore.data);
	const hideStaff = $derived(data?.settings.hideStaff === true);
	const noteNaming = $derived(data?.settings.noteNaming ?? defaultNoteNaming(getLocale()));
	const globalKeyboardNoteNames = $derived(data?.settings.keyboardNoteNames ?? true);
	const dueItems = $derived(data ? getDueReviewItems(data, now) : []);
	const allItems = $derived(
		data
			? [...data.reviewItems].sort((left, right) => {
					const dueDifference = Date.parse(left.dueAt) - Date.parse(right.dueAt);
					return dueDifference !== 0 ? dueDifference : left.id.localeCompare(right.id);
				})
			: []
	);
	const activeItem = $derived(allItems.find((item) => item.id === activeId));
	const activeQuestion = $derived(activeItem?.question);
	const activeV2Question = $derived(
		activeQuestion ? getV2Question(contentCatalogV2, activeQuestion.id) : undefined
	);

	onMount(() => {
		let cancelled = false;
		void (async () => {
			await userDataStore.init();
			if (cancelled) return;
			now = new Date().toISOString();
			initialized = true;
		})();
		return () => {
			cancelled = true;
		};
	});

	function emptyV2State(questionId: string): V2QuizQuestionState {
		return {
			questionId,
			answer: undefined,
			evaluation: { status: 'unanswered', correct: null, parts: [] },
			hintUsed: false,
			attempts: 0,
			incorrectAttempts: 0
		};
	}

	function topicNameFor(question: Question): string {
		const v2Topic = getV2Topic(contentCatalogV2, question.topicId);
		if (v2Topic) return v2TopicTitle(v2Topic);
		const topic = getTopic(contentCatalog, question.topicId);
		return topic ? topicTitle(topic) : question.topicId;
	}

	function openItem(itemId: string) {
		activeId = itemId;
		feedback = null;
		v2HintOpen = false;
		const item = allItems.find((candidate) => candidate.id === itemId);
		const v2Question = item ? getV2Question(contentCatalogV2, item.question.id) : undefined;
		v2State = v2Question ? emptyV2State(v2Question.id) : null;
	}

	function closeItem() {
		activeId = null;
		feedback = null;
		v2State = null;
		v2HintOpen = false;
	}

	async function answer(value: unknown) {
		if (!activeItem || submitting || feedback) return;
		const correct = isAnswerCorrect(activeItem.question, value);
		submitting = true;
		try {
			if (correct) {
				await userDataStore.passReviewItem(activeItem.id);
			} else {
				await userDataStore.failReviewItem(activeItem.id);
			}
			feedback = { correct };
		} finally {
			submitting = false;
		}
	}

	async function answerV2(question: V2Question, value: unknown) {
		if (!activeItem || !v2State || submitting || feedback) return;
		const evaluation = evaluateV2Answer(question, value);
		if (evaluation.status === 'unanswered') {
			v2State = { ...v2State, answer: value, evaluation };
			return;
		}
		v2State = {
			...v2State,
			answer: value,
			evaluation,
			attempts: v2State.attempts + 1,
			incorrectAttempts: v2State.incorrectAttempts + (evaluation.status === 'incorrect' ? 1 : 0)
		};
		const correct = evaluation.status === 'correct';
		submitting = true;
		try {
			if (correct) {
				await userDataStore.passReviewItem(activeItem.id);
			} else {
				await userDataStore.failReviewItem(activeItem.id);
			}
			feedback = { correct };
		} finally {
			submitting = false;
		}
	}

	function hintV2(open: boolean) {
		v2HintOpen = open;
		if (open && v2State && !v2State.hintUsed) {
			v2State = { ...v2State, hintUsed: true };
		}
	}

	function formatDate(iso: string): string {
		const date = new Date(iso);
		if (Number.isNaN(date.getTime())) return iso;
		return new Intl.DateTimeFormat(getLocale(), {
			dateStyle: 'medium',
			timeStyle: 'short'
		}).format(date);
	}

	function statusLabel(item: ReviewItem): string {
		if (item.lastResult === 'pass') return m.review_status_passed();
		if (item.lastResult === 'fail') return m.review_status_failed();
		return m.review_status_new();
	}
</script>

<div class="flex flex-col gap-8" data-testid="review-page">
	{#if !initialized}
		<Card.Root>
			<Card.Content class="pt-6 text-sm text-muted-foreground">{m.loading()}</Card.Content>
		</Card.Root>
	{:else}
		{#if activeItem && activeQuestion}
			<Card.Root data-testid="review-active-item">
				<Card.Header class="gap-2">
					<div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
						<span
							class="rounded-full bg-secondary px-2.5 py-0.5 font-medium text-secondary-foreground"
						>
							{topicNameFor(activeQuestion)}
						</span>
						<span class="rounded-full border bg-card px-2.5 py-0.5 font-medium">
							{layerLabel(activeQuestion.layer)}
						</span>
					</div>
					<Card.Title class="text-xl">{m.review_item_question()}</Card.Title>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					{#if activeV2Question && v2State}
						<V2QuestionCard
							question={activeV2Question}
							questionState={v2State}
							{noteNaming}
							{hideStaff}
							{globalKeyboardNoteNames}
							hintOpen={v2HintOpen}
							disabled={submitting || feedback !== null}
							testIdPrefix="review"
							onHintOpenChange={hintV2}
							onAnswer={(value) => {
								if (activeV2Question) void answerV2(activeV2Question, value);
							}}
						/>
					{:else}
						<QuestionView
							question={activeQuestion}
							mode="review"
							disabled={submitting || feedback !== null}
							{hideStaff}
							{noteNaming}
							{globalKeyboardNoteNames}
							onAnswer={answer}
						/>
					{/if}

					{#if feedback}
						<div
							class={[
								'rounded-lg border p-4 text-sm',
								feedback.correct
									? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
									: 'border-destructive/40 bg-destructive/10 text-destructive'
							]}
							data-testid="review-feedback"
							data-correct={feedback.correct ? 'true' : 'false'}
						>
							<p class="font-semibold">
								{feedback.correct ? m.review_answer_correct() : m.review_answer_incorrect()}
							</p>
							<p class="mt-1" data-testid="review-next-schedule">
								{m.review_next_interval()}:
								{reviewIntervalDays(activeItem.intervalIndex)}
								{m.review_days_unit()} ·
								{m.review_next_due()}: {formatDate(activeItem.dueAt)}
							</p>
						</div>
					{/if}
				</Card.Content>
				<Card.Footer>
					<Button variant="outline" onclick={closeItem} data-testid="review-back-to-queue">
						{m.review_back_to_queue()}
					</Button>
				</Card.Footer>
			</Card.Root>
		{/if}

		<section class="flex flex-col gap-3" aria-labelledby="review-due-heading">
			<div class="flex flex-wrap items-center gap-2">
				<h2 id="review-due-heading" class="text-xl font-semibold tracking-tight">
					{m.review_due_heading()}
				</h2>
				<span
					class="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground tabular-nums"
					data-testid="due-count-badge"
				>
					{dueItems.length}
				</span>
			</div>
			{#if dueItems.length === 0}
				<Card.Root>
					<Card.Content class="pt-6 text-sm text-muted-foreground" data-testid="review-empty">
						{m.review_empty()}
					</Card.Content>
				</Card.Root>
			{:else}
				<ul class="flex flex-col gap-3" data-testid="review-due-list">
					{#each dueItems as item (item.id)}
						<li>
							<Card.Root data-testid={`review-due-item-${item.id}`}>
								<Card.Content
									class="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between"
								>
									<div class="flex flex-col gap-1">
										<p class="text-sm font-medium">{questionText(item.question)}</p>
										<p class="text-xs text-muted-foreground">
											{topicNameFor(item.question)} ·
											{layerLabel(item.question.layer)} ·
											{m.review_interval_label()}:
											{reviewIntervalDays(item.intervalIndex)}
											{m.review_days_unit()} ·
											{m.review_due_label()}: {formatDate(item.dueAt)}
										</p>
									</div>
									<div>
										<Button
											onclick={() => openItem(item.id)}
											data-testid={`review-replay-${item.id}`}
										>
											{m.review_replay()}
										</Button>
									</div>
								</Card.Content>
							</Card.Root>
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<section class="flex flex-col gap-3" aria-labelledby="review-all-heading">
			<h2 id="review-all-heading" class="text-xl font-semibold tracking-tight">
				{m.review_all_heading()}
			</h2>
			{#if allItems.length === 0}
				<Card.Root>
					<Card.Content class="pt-6 text-sm text-muted-foreground" data-testid="review-all-empty">
						{m.review_all_empty()}
					</Card.Content>
				</Card.Root>
			{:else}
				<ul class="flex flex-col gap-2" data-testid="review-all-list">
					{#each allItems as item (item.id)}
						<li
							class="flex flex-col gap-1 rounded-lg border bg-card p-3 text-sm"
							data-testid={`review-all-item-${item.id}`}
						>
							<span class="font-medium">{questionText(item.question)}</span>
							<span class="text-xs text-muted-foreground">
								{statusLabel(item)} · {m.review_interval_label()}:
								{reviewIntervalDays(item.intervalIndex)}
								{m.review_days_unit()} ·
								{m.review_due_label()}: {formatDate(item.dueAt)}
							</span>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/if}
</div>
