<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import QuestionView from '#lib/components/QuestionView.svelte';
	import V2QuizFlow from '#lib/components/V2QuizFlow.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		answerCurrentQuestion,
		contentCatalog,
		contentCatalogV2,
		defaultNoteNaming,
		createQuizSession,
		getActivity,
		getCurrentQuizQuestion,
		getEffectiveAllowedRepresentationsForActivity,
		getMissedQuizQuestions,
		getProgress,
		getQuizSessionScore,
		getTopic,
		getTopicPath,
		getV2SectionByQuizId,
		isNotationNudgeVisible,
		isQuestionPinned,
		type Question,
		type QuizSession
	} from '#lib/domain/index.ts';
	import {
		activityDescription,
		activityKindLabel,
		activityTitle,
		layerLabel,
		progressStatusLabel,
		quizAnswerLabel,
		topicTitle,
		v2SectionTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	const QUESTION_COUNT = 4;

	const sectionQuizSection = $derived(
		getV2SectionByQuizId(contentCatalogV2, page.params.activityId ?? '')
	);
	const activity = $derived(getActivity(contentCatalog, page.params.activityId ?? ''));
	const quiz = $derived(activity?.kind === 'quiz' ? activity : undefined);
	const topic = $derived(activity ? getTopic(contentCatalog, activity.topicId) : undefined);
	const path = $derived(topic ? getTopicPath(contentCatalog, topic.id) : []);
	const progress = $derived(
		quiz && userDataStore.data ? getProgress(userDataStore.data, quiz.id) : undefined
	);
	const status = $derived(progress?.status ?? 'not-started');
	const hideStaff = $derived(userDataStore.data?.settings.hideStaff === true);
	const noteNaming = $derived(
		userDataStore.data?.settings.noteNaming ?? defaultNoteNaming(getLocale())
	);
	const globalKeyboardNoteNames = $derived(userDataStore.data?.settings.keyboardNoteNames ?? true);
	const keyboardNoteNamesOverride = $derived(quiz?.keyboardNoteNames ?? null);

	let session = $state<QuizSession | null>(null);
	let showingFeedback = $state(false);

	const quizShowsStaff = $derived(
		quiz
			? getEffectiveAllowedRepresentationsForActivity(quiz, { hideStaff }).includes('staff')
			: false
	);
	const notationNudgeVisible = $derived(
		quiz && userDataStore.data && quizShowsStaff
			? isNotationNudgeVisible(contentCatalog, userDataStore.data, 'staff', quiz.id)
			: false
	);

	const currentQuestion = $derived(session ? getCurrentQuizQuestion(session) : undefined);
	const answeredQuestion = $derived(
		session && session.answers.length > 0
			? session.questions[session.answers.length - 1]
			: undefined
	);
	const lastAnswer = $derived(
		session && session.answers.length > 0 ? session.answers[session.answers.length - 1] : undefined
	);
	const currentQuestionPinned = $derived(
		currentQuestion && userDataStore.data
			? isQuestionPinned(userDataStore.data, currentQuestion.id)
			: false
	);
	const answeredQuestionPinned = $derived(
		answeredQuestion && userDataStore.data
			? isQuestionPinned(userDataStore.data, answeredQuestion.id)
			: false
	);
	const score = $derived(session ? getQuizSessionScore(session) : { score: 0, total: 0 });
	const showResults = $derived(session?.completed === true && !showingFeedback);
	const questionNumber = $derived(
		session
			? Math.min(
					session.questions.length,
					showingFeedback ? session.answers.length : session.currentIndex + 1
				)
			: 0
	);

	async function pin(question: Question) {
		await userDataStore.pinQuestion(question);
	}

	function randomSeed(): number {
		if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
			const buffer = new Uint32Array(1);
			crypto.getRandomValues(buffer);
			return buffer[0] ?? 0;
		}
		return Math.floor(Math.random() * 0xffffffff);
	}

	function startSession() {
		if (!quiz) return;
		session = createQuizSession(quiz, { seed: randomSeed(), count: QUESTION_COUNT });
		showingFeedback = false;
	}

	async function answer(value: unknown) {
		if (!quiz || !session || showingFeedback || session.completed) return;
		const next = answerCurrentQuestion(session, value);
		session = next;
		showingFeedback = true;
		if (next.completed) {
			await userDataStore.recordQuizResult(quiz.id, {
				...getQuizSessionScore(next),
				missedQuestions: getMissedQuizQuestions(next)
			});
		}
	}

	function next() {
		if (!session) return;
		showingFeedback = false;
	}

	function formatDate(iso: string | undefined): string {
		if (!iso) return m.quiz_stat_never();
		const date = new Date(iso);
		if (Number.isNaN(date.getTime())) return iso;
		return new Intl.DateTimeFormat(getLocale(), {
			dateStyle: 'medium',
			timeStyle: 'short'
		}).format(date);
	}
</script>

<svelte:head>
	<title>
		{sectionQuizSection
			? `${v2SectionTitle(sectionQuizSection)} · ${m.v2_section_quiz_title()} · ${m.app_title()}`
			: quiz
				? `${activityTitle(quiz)} · ${m.app_title()}`
				: m.activity_not_found()}
	</title>
</svelte:head>

{#if sectionQuizSection}
	<div class="flex flex-col gap-6" data-testid="v2-section-quiz-page">
		<nav
			aria-label={m.nav_breadcrumb()}
			class="flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
		>
			<a
				href={resolve('/')}
				class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
			>
				{m.nav_topics()}
			</a>
			<span aria-hidden="true">/</span>
			<span class="px-1 py-0.5 font-medium text-foreground">
				{v2SectionTitle(sectionQuizSection)}
			</span>
			<span aria-hidden="true">/</span>
			<span class="px-1 py-0.5 font-medium text-foreground">{m.v2_section_quiz_title()}</span>
		</nav>
		<V2QuizFlow mode="section" section={sectionQuizSection} catalog={contentCatalogV2} />
		<div>
			<Button href={resolve('/')} variant="ghost" size="sm">{m.back_to_topics()}</Button>
		</div>
	</div>
{:else if !quiz || !topic}
	<Card.Root class="max-w-xl">
		<Card.Header>
			<Card.Title>{m.activity_not_found()}</Card.Title>
		</Card.Header>
		<Card.Content>
			<a href={resolve('/')} class={buttonVariants({ variant: 'outline' }) + ' no-underline'}>
				{m.back_to_topics()}
			</a>
		</Card.Content>
	</Card.Root>
{:else}
	<div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
		<div class="flex flex-col gap-6">
			<nav
				aria-label={m.nav_breadcrumb()}
				class="flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
			>
				<a
					href={resolve('/')}
					class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
				>
					{m.nav_topics()}
				</a>
				{#each path as ancestor (ancestor.id)}
					<span aria-hidden="true">/</span>
					<a
						href={resolve('/topics/[topicId]', { topicId: ancestor.id })}
						class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
					>
						{topicTitle(ancestor)}
					</a>
				{/each}
				<span aria-hidden="true">/</span>
				<span class="px-1 py-0.5 font-medium text-foreground">{activityTitle(quiz)}</span>
			</nav>

			<header class="flex flex-col gap-2">
				<div class="flex flex-wrap items-center gap-2">
					<span
						class="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold tracking-wide text-secondary-foreground uppercase"
					>
						{activityKindLabel(quiz.kind)}
					</span>
					<span
						class="rounded-full border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
					>
						{layerLabel(quiz.layer)}
					</span>
					{#if quiz.requiresNotation}
						<span
							class="rounded-full border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
							data-testid="notation-required-badge"
						>
							{m.notation_required_badge()}
						</span>
					{/if}
					<span
						class="inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
						data-testid="quiz-status"
					>
						<span
							class={[
								'inline-block h-2 w-2 rounded-full',
								status === 'done'
									? 'bg-emerald-500'
									: status === 'in-progress'
										? 'bg-amber-500'
										: 'bg-muted-foreground/40'
							]}
							aria-hidden="true"
						></span>
						{progressStatusLabel(status)}
					</span>
				</div>
				<h1 class="text-3xl font-semibold tracking-tight">{activityTitle(quiz)}</h1>
				<p class="max-w-3xl text-base leading-relaxed text-muted-foreground">
					{quiz.recap ? m.quiz_recap_description() : activityDescription(quiz)}
				</p>
				<NotationNudge visible={notationNudgeVisible} />
			</header>

			{#if showResults && session}
				<Card.Root>
					<Card.Header class="gap-2">
						<Card.Title class="text-xl">{m.quiz_result_title()}</Card.Title>
					</Card.Header>
					<Card.Content class="flex flex-col gap-4">
						<div class="flex items-baseline gap-2">
							<span class="text-sm font-medium text-muted-foreground">
								{m.quiz_result_score()}
							</span>
							<output
								class="text-4xl font-semibold tracking-tight tabular-nums"
								data-testid="quiz-result-score"
							>
								{score.score} / {score.total}
							</output>
						</div>
						<div>
							<Button onclick={startSession} data-testid="quiz-replay">{m.quiz_replay()}</Button>
						</div>
					</Card.Content>
				</Card.Root>
			{:else if !session}
				<Card.Root>
					<Card.Header class="gap-2">
						<Card.Title class="text-xl">{activityTitle(quiz)}</Card.Title>
					</Card.Header>
					<Card.Content class="flex flex-col gap-3">
						<p class="text-sm text-muted-foreground">{activityDescription(quiz)}</p>
						<div>
							<Button size="lg" onclick={startSession} data-testid="quiz-start">
								{m.quiz_start()}
							</Button>
						</div>
					</Card.Content>
				</Card.Root>
			{:else if showingFeedback && answeredQuestion && lastAnswer}
				<Card.Root>
					<Card.Header class="gap-2">
						<span class="text-sm text-muted-foreground" data-testid="quiz-question-counter">
							{m.quiz_question_of()}
							{questionNumber} / {session.questions.length}
						</span>
						<span
							class="w-fit rounded-full border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
							data-testid="quiz-question-layer"
						>
							{layerLabel(answeredQuestion.layer)}
						</span>
					</Card.Header>
					<Card.Content class="flex flex-col gap-4">
						<QuestionView
							question={answeredQuestion}
							mode="quiz"
							disabled
							{hideStaff}
							{noteNaming}
							{globalKeyboardNoteNames}
							{keyboardNoteNamesOverride}
							onAnswer={() => {}}
						/>
						<div
							class={[
								'rounded-lg border p-4 text-sm',
								lastAnswer.correct
									? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
									: 'border-destructive/40 bg-destructive/10 text-destructive'
							]}
							data-testid="quiz-feedback"
							data-correct={lastAnswer.correct ? 'true' : 'false'}
						>
							<p class="font-semibold">
								{lastAnswer.correct ? m.quiz_feedback_correct() : m.quiz_feedback_incorrect()}
							</p>
							{#if !lastAnswer.correct}
								<p class="mt-1">
									{m.quiz_feedback_expected()}
									{quizAnswerLabel(answeredQuestion.expectedAnswer.value, { noteNaming })}
								</p>
							{/if}
						</div>
						<div>
							<Button
								variant="outline"
								size="sm"
								disabled={answeredQuestionPinned}
								onclick={() => pin(answeredQuestion)}
								data-testid="quiz-pin-answered"
							>
								{answeredQuestionPinned ? m.pinned_pinned() : m.pinned_pin()}
							</Button>
						</div>
					</Card.Content>
					<Card.Footer>
						<Button onclick={next} data-testid="quiz-next">
							{session.completed ? m.quiz_see_results() : m.quiz_next_question()}
						</Button>
					</Card.Footer>
				</Card.Root>
			{:else if currentQuestion}
				<Card.Root>
					<Card.Header class="gap-3">
						<div class="flex flex-wrap items-center gap-2">
							<span class="text-sm text-muted-foreground" data-testid="quiz-question-counter">
								{m.quiz_question_of()}
								{questionNumber} / {session.questions.length}
							</span>
							<span
								class="rounded-full border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
								data-testid="quiz-question-layer"
							>
								{layerLabel(currentQuestion.layer)}
							</span>
						</div>
						<div class="flex gap-1.5" aria-hidden="true">
							{#each session.questions as question, index (question.id)}
								<span
									class={[
										'h-1.5 flex-1 rounded-full',
										index < session.answers.length ? 'bg-primary' : 'bg-secondary'
									]}
								></span>
							{/each}
						</div>
					</Card.Header>
					<Card.Content class="flex flex-col gap-4">
						<QuestionView
							question={currentQuestion}
							mode="quiz"
							{hideStaff}
							{noteNaming}
							{globalKeyboardNoteNames}
							{keyboardNoteNamesOverride}
							onAnswer={answer}
						/>
						<div>
							<Button
								variant="outline"
								size="sm"
								disabled={currentQuestionPinned}
								onclick={() => pin(currentQuestion)}
								data-testid="quiz-pin"
							>
								{currentQuestionPinned ? m.pinned_pinned() : m.pinned_pin()}
							</Button>
						</div>
					</Card.Content>
				</Card.Root>
			{/if}

			<div class="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
				<a
					href={resolve('/topics/[topicId]', { topicId: topic.id })}
					class={buttonVariants({ variant: 'ghost', size: 'sm' }) + ' no-underline'}
				>
					← {topicTitle(topic)}
				</a>
			</div>
		</div>

		<aside class="h-fit rounded-xl border bg-card/70 p-4 shadow-sm">
			<h2 class="mb-3 text-sm font-semibold">{m.quiz_stats_title()}</h2>
			<dl class="flex flex-col gap-2 text-sm">
				<div class="flex items-center justify-between gap-2">
					<dt class="text-muted-foreground">{m.quiz_stat_status()}</dt>
					<dd class="font-medium">{progressStatusLabel(status)}</dd>
				</div>
				<div class="flex items-center justify-between gap-2">
					<dt class="text-muted-foreground">{m.quiz_stat_attempts()}</dt>
					<dd class="font-medium tabular-nums" data-testid="quiz-attempts">
						{progress?.attempts ?? 0}
					</dd>
				</div>
				<div class="flex items-center justify-between gap-2">
					<dt class="text-muted-foreground">{m.quiz_stat_successes()}</dt>
					<dd class="font-medium tabular-nums" data-testid="quiz-successes">
						{progress?.successes ?? 0}
					</dd>
				</div>
				<div class="flex flex-col gap-0.5">
					<dt class="text-muted-foreground">{m.quiz_stat_last_practiced()}</dt>
					<dd class="font-medium" data-testid="quiz-last-practiced">
						{formatDate(progress?.lastPracticedAt)}
					</dd>
				</div>
			</dl>
			<div class="mt-4 border-t pt-3">
				<h3 class="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{m.quiz_stat_recent_sessions()}
				</h3>
				{#if progress && (progress.recentSessions?.length ?? 0) > 0}
					<ul class="flex flex-col gap-1.5 text-sm" data-testid="quiz-recent-sessions">
						{#each [...(progress.recentSessions ?? [])].reverse() as recent, index (index)}
							<li class="flex items-center justify-between gap-2" data-testid="quiz-session-item">
								<span class="text-muted-foreground">{formatDate(recent.at)}</span>
								<span class="font-medium tabular-nums">{recent.score} / {recent.total}</span>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="text-sm text-muted-foreground" data-testid="quiz-no-sessions">
						{m.quiz_stat_no_sessions()}
					</p>
				{/if}
			</div>
		</aside>
	</div>
{/if}
