<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { page } from '$app/state';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import QuestionCard from '#lib/components/QuestionCard.svelte';
	import ReportFlag from '#lib/components/ReportFlag.svelte';
	import { answerFeedbackTextClass } from '#lib/components/answer-button-tone.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import * as NativeSelect from '#lib/components/ui/native-select/index.ts';
	import {
		contentCatalog,
		createReportContext,
		resolveNoteNaming,
		evaluateAnswer,
		getDueReviewItems,
		getTopic,
		reviewIntervalDays,
		selectDueReviewItems,
		type ReviewItem,
		type Question,
		type QuizDifficultyOption,
		type QuizQuestionState
	} from '#lib/domain/index.ts';
	import {
		difficultyLabel,
		layerLabel,
		questionAnswerLabel,
		questionText,
		topicTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import { reportingContextStore } from '#lib/state/reporting-context.svelte.ts';
	import { formatDateTime } from '#lib/utils.ts';

	let now = $state(new Date().toISOString());
	let initialized = $state(false);
	let activeId = $state<string | null>(null);
	let feedback = $state<{ correct: boolean } | null>(null);
	let submitting = $state(false);
	let questionState = $state<QuizQuestionState | null>(null);
	let hintOpen = $state(false);
	let reviewLength = $state<number | null>(null);
	let reviewDifficulty = $state<QuizDifficultyOption>('all');
	let reviewError = $state<string | null>(null);
	let sessionItemIds = $state<string[] | null>(null);
	let sessionIndex = $state(0);
	let sessionCompleted = $state(false);

	const data = $derived(userDataStore.data);
	const hideStaff = $derived(data?.settings.hideStaff === true);
	const noteNaming = $derived(resolveNoteNaming(data, getLocale()));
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
	const difficultyOptions: QuizDifficultyOption[] = ['all', 'easy', 'medium', 'hard'];
	const availableReviewCount = $derived.by(() => {
		if (!data) return 0;
		return selectDueReviewItems(data, { difficulty: reviewDifficulty, now }).length;
	});
	const defaultReviewLength = $derived(Math.max(1, Math.min(availableReviewCount, 10)));
	const effectiveReviewLength = $derived(
		reviewLength !== null && Number.isFinite(reviewLength) ? reviewLength : defaultReviewLength
	);
	const inSession = $derived(sessionItemIds !== null);
	const isLastSessionItem = $derived(
		sessionItemIds !== null && sessionIndex >= sessionItemIds.length - 1
	);
	const reportOwner = Symbol('review-report');
	const reportContext = $derived.by(() =>
		createReportContext({
			url: page.url.href,
			locale: getLocale(),
			topic: activeQuestion ? topicNameFor(activeQuestion) : undefined,
			activity: m.review_item_question(),
			question: activeQuestion ? questionText(activeQuestion) : undefined,
			selectedAnswer:
				activeQuestion && questionState && questionState.answer !== undefined
					? questionAnswerLabel(activeQuestion, questionState.answer, { noteNaming }) || undefined
					: undefined
		})
	);

	$effect(() => {
		reportingContextStore.set(reportOwner, {
			topic: reportContext.topic,
			activity: reportContext.activity,
			step: reportContext.step,
			question: reportContext.question,
			selectedAnswer: reportContext.selectedAnswer
		});
	});

	onDestroy(() => reportingContextStore.clear(reportOwner));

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

	function emptyState(questionId: string): QuizQuestionState {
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
		if (question.topicId === 'custom') return m.nav_custom_quiz();
		const topic = getTopic(contentCatalog, question.topicId);
		return topic ? topicTitle(topic) : question.topicId;
	}

	function openItem(itemId: string) {
		activeId = itemId;
		feedback = null;
		hintOpen = false;
		const item = allItems.find((candidate) => candidate.id === itemId);
		questionState = item ? emptyState(item.question.id) : null;
	}

	function closeItem() {
		activeId = null;
		feedback = null;
		questionState = null;
		hintOpen = false;
	}

	function closeSession() {
		sessionItemIds = null;
		sessionIndex = 0;
	}

	function startReview() {
		if (!data) return;
		reviewError = null;
		sessionCompleted = false;
		const requested = Math.max(1, Math.trunc(effectiveReviewLength));
		const available = availableReviewCount;
		if (requested > available) {
			reviewError = m.review_pool_insufficient({ requested, available });
			return;
		}
		const items = selectDueReviewItems(data, {
			count: requested,
			difficulty: reviewDifficulty,
			now
		});
		if (items.length === 0) return;
		reviewLength = null;
		sessionItemIds = items.map((item) => item.id);
		sessionIndex = 0;
		openItem(items[0].id);
	}

	function nextSessionItem() {
		if (!sessionItemIds) return;
		if (sessionIndex >= sessionItemIds.length - 1) {
			closeSession();
			closeItem();
			sessionCompleted = true;
			return;
		}
		sessionIndex += 1;
		openItem(sessionItemIds[sessionIndex]);
	}

	async function answer(question: Question, value: unknown) {
		if (!activeItem || !questionState || submitting || feedback) return;
		const evaluation = evaluateAnswer(question, value);
		if (evaluation.status === 'unanswered') {
			questionState = { ...questionState, answer: value, evaluation };
			return;
		}
		questionState = {
			...questionState,
			answer: value,
			evaluation,
			attempts: questionState.attempts + 1,
			incorrectAttempts:
				questionState.incorrectAttempts + (evaluation.status === 'incorrect' ? 1 : 0)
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

	function hint(open: boolean) {
		hintOpen = open;
		if (open && questionState && !questionState.hintUsed) {
			questionState = { ...questionState, hintUsed: true };
		}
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
		{#if activeItem && activeQuestion && questionState}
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
					<div class="flex justify-end">
						<ReportFlag {reportContext} prominent testId="review-report-flag" />
					</div>
					<QuestionCard
						question={activeQuestion}
						{questionState}
						{noteNaming}
						{hideStaff}
						{globalKeyboardNoteNames}
						{hintOpen}
						disabled={submitting || feedback !== null}
						testIdPrefix="review"
						onHintOpenChange={hint}
						onAnswer={(value) => {
							if (activeQuestion) void answer(activeQuestion, value);
						}}
					/>

					{#if feedback}
						<div
							class={[
								'rounded-lg border p-4 text-sm',
								feedback.correct
									? `border-emerald-500/40 bg-emerald-500/10 ${answerFeedbackTextClass(true)}`
									: `border-destructive/40 bg-destructive/10 ${answerFeedbackTextClass(false)}`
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
								{m.review_next_due()}: {formatDateTime(activeItem.dueAt, getLocale())}
							</p>
						</div>
					{/if}
				</Card.Content>
				<Card.Footer>
					{#if inSession}
						<Button onclick={nextSessionItem} data-testid="review-session-next">
							{isLastSessionItem ? m.review_session_finish() : m.review_session_next()}
						</Button>
					{:else}
						<Button variant="outline" onclick={closeItem} data-testid="review-back-to-queue">
							{m.review_back_to_queue()}
						</Button>
					{/if}
				</Card.Footer>
			</Card.Root>
		{/if}

		{#if sessionCompleted && !activeItem}
			<Card.Root data-testid="review-session-complete">
				<Card.Content class="pt-6 text-sm font-medium">
					{m.review_session_complete()}
				</Card.Content>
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
			<Card.Root data-testid="review-settings">
				<Card.Header class="gap-1">
					<Card.Title>{m.review_settings_title()}</Card.Title>
					<Card.Description>{m.review_settings_description()}</Card.Description>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					<label class="flex flex-col gap-1.5 text-sm font-medium">
						{m.quiz_settings_length()}
						<Input
							type="number"
							min="1"
							value={effectiveReviewLength}
							disabled={dueItems.length === 0}
							oninput={(event: Event & { currentTarget: HTMLInputElement }) => {
								reviewLength = Number(event.currentTarget.value);
							}}
							data-testid="review-length"
						/>
					</label>
					<label class="flex flex-col gap-1.5 text-sm font-medium">
						{m.quiz_settings_difficulty()}
						<NativeSelect.Root
							value={reviewDifficulty}
							disabled={dueItems.length === 0}
							onchange={(event: Event & { currentTarget: HTMLSelectElement }) => {
								reviewDifficulty = event.currentTarget.value as QuizDifficultyOption;
								reviewError = null;
							}}
							data-testid="review-difficulty"
						>
							{#each difficultyOptions as option (option)}
								<option value={option}>
									{option === 'all' ? m.difficulty_all() : difficultyLabel(option)}
								</option>
							{/each}
						</NativeSelect.Root>
					</label>
					{#if reviewError}
						<p
							class="text-sm font-medium text-destructive"
							role="alert"
							data-testid="review-pool-error"
						>
							{reviewError}
						</p>
					{/if}
				</Card.Content>
				<Card.Footer>
					<Button onclick={startReview} disabled={dueItems.length === 0} data-testid="review-start">
						{m.review_session_start()}
					</Button>
				</Card.Footer>
			</Card.Root>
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
											{m.review_due_label()}: {formatDateTime(item.dueAt, getLocale())}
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
								{m.review_due_label()}: {formatDateTime(item.dueAt, getLocale())}
							</span>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/if}
</div>
