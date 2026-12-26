<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { page } from '$app/state';
	import QuestionCard from './QuestionCard.svelte';
	import { answerFeedbackTextClass } from './answer-button-tone.ts';
	import FavoriteToggle from '#lib/components/catalog/FavoriteToggle.svelte';
	import ReportFlag from '#lib/components/ReportFlag.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import * as NativeSelect from '#lib/components/ui/native-select/index.ts';
	import {
		canAdvanceQuiz,
		contentCatalog,
		countAvailableQuestions,
		createDefaultUserData,
		createReportContext,
		createMixedQuizSession,
		createRepresentationCollectionQuizSession,
		createSectionQuizSession,
		createTopicCustomQuizSession,
		createTopicQuizSession,
		CustomQuizValidationError,
		customQuizConfigEquals,
		customQuizIdFor,
		isCustomQuizStarred,
		getActiveQuizSession,
		getActivityQuizSettings,
		getCurrentQuestion,
		getMixedQuizQuestions,
		getQuestionRepresentations,
		getQuestionState,
		getQuizSessionResults,
		getQuizSessionScore,
		getSectionQuizQuestions,
		getRepresentationCollectionQuizQuestions,
		goToNextQuestion,
		goToPreviousQuestion,
		isNotationNudgeVisible,
		isMixedQuizAvailable,
		isSectionQuizAvailable,
		QuizSessionDrawError,
		randomSeed,
		resolveNoteNaming,
		submitQuizAnswer,
		topicCustomQuizConfig,
		useHint,
		MIXED_QUIZ_DEFAULT_COUNT,
		SECTION_QUIZ_DEFAULT_COUNT,
		type ContentCatalog,
		type NoteNaming,
		type Question,
		type QuizDifficultyOption,
		type QuizSettings,
		type QuizSession,
		type RepresentationCollection,
		type Section,
		type Topic
	} from '#lib/domain/index.ts';
	import {
		difficultyLabel,
		questionAnswerLabel,
		questionText,
		questionTypeLabel,
		representationCollectionTitle,
		sectionTitle,
		topicTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import { reportingContextStore } from '#lib/state/reporting-context.svelte.ts';
	import { getLocale } from '#lib/paraglide/runtime.js';

	let {
		topic,
		collection,
		section,
		catalog = contentCatalog,
		mode = 'topic'
	}: {
		topic?: Topic;
		collection?: RepresentationCollection;
		section?: Section;
		catalog?: ContentCatalog;
		mode?: 'topic' | 'mixed' | 'section' | 'collection';
	} = $props();

	let session = $state<QuizSession | null>(null);
	let hintOpen = $state(false);
	let initialized = $state(false);
	let poolError = $state<string | null>(null);
	let lengthTouched = $state(false);
	let difficultyTouched = $state(false);
	let settingsLength = $state(1);
	let settingsDifficulty = $state<QuizDifficultyOption>('all');
	let customStarError = $state<string | null>(null);
	let dataRevision = $state(0);
	let lastTopicCustomConfig: ReturnType<typeof topicCustomQuizConfig> | null = null;

	const data = $derived.by(() => {
		void dataRevision;
		return userDataStore.data ?? createDefaultUserData('en');
	});
	const hideStaff = $derived(userDataStore.data?.settings.hideStaff === true);
	const globalKeyboardNoteNames = $derived(userDataStore.data?.settings.keyboardNoteNames ?? true);
	const keyboardNoteNamesOverride = $derived(topic?.activity.keyboardNoteNames ?? null);
	const noteNaming = $derived<NoteNaming>(resolveNoteNaming(userDataStore.data, getLocale()));
	const mixedAvailable = $derived(
		mode === 'mixed' ? isMixedQuizAvailable(contentCatalog, data) : true
	);
	const collectionTitle = $derived(collection ? representationCollectionTitle(collection) : '');
	const quizHeading = $derived(
		mode === 'mixed'
			? m.quiz_mixed_title()
			: mode === 'section'
				? section
					? sectionTitle(section)
					: ''
				: mode === 'collection'
					? collectionTitle
					: topic
						? topicTitle(topic)
						: ''
	);
	const sectionAvailable = $derived(
		mode === 'section' && section ? isSectionQuizAvailable(contentCatalog, section.id) : true
	);

	const availableQuestions = $derived.by(() => {
		if (mode === 'topic' && topic) return topic.activity.pool.questions;
		if (mode === 'mixed') return getMixedQuizQuestions(contentCatalog, data);
		if (mode === 'section' && section) return getSectionQuizQuestions(contentCatalog, section.id);
		if (mode === 'collection' && collection) {
			return getRepresentationCollectionQuizQuestions(catalog, collection.id, data);
		}
		return [];
	});

	const defaultSettings = $derived.by((): QuizSettings => {
		if (mode === 'topic' && topic) return getActivityQuizSettings(topic.activity);
		const available = countAvailableQuestions(availableQuestions, 'all');
		const fallback =
			mode === 'mixed'
				? MIXED_QUIZ_DEFAULT_COUNT
				: mode === 'section'
					? SECTION_QUIZ_DEFAULT_COUNT
					: available;
		return {
			length: Math.max(1, Math.min(fallback, Math.max(available, 1))),
			difficulty: 'all'
		};
	});
	const effectiveLength = $derived(lengthTouched ? settingsLength : defaultSettings.length);
	const effectiveDifficulty = $derived(
		difficultyTouched ? settingsDifficulty : defaultSettings.difficulty
	);
	const isTopicMode = $derived(mode === 'topic' && topic !== undefined);
	const isCustomSettings = $derived(isTopicMode && (lengthTouched || difficultyTouched));
	const requestedLength = $derived(
		Number.isFinite(effectiveLength)
			? Math.max(1, Math.trunc(effectiveLength))
			: defaultSettings.length
	);
	const currentTopicCustomConfig = $derived.by(() => {
		void dataRevision;
		if (!topic || !isTopicMode) return null;
		if (session?.scope === 'custom' && session.customConfig?.sourceTopicId === topic.id) {
			return session.customConfig;
		}
		if (!isCustomSettings) return null;
		return topicCustomQuizConfig(topic, {
			length: requestedLength,
			difficulty: effectiveDifficulty
		});
	});
	const customStarred = $derived.by(() => {
		void dataRevision;
		const config = currentTopicCustomConfig;
		return config ? isCustomQuizStarred(data, config) : false;
	});

	$effect(() => {
		const current = currentTopicCustomConfig;
		if (
			current &&
			lastTopicCustomConfig &&
			!customQuizConfigEquals(current, lastTopicCustomConfig) &&
			isCustomQuizStarred(data, lastTopicCustomConfig)
		) {
			const previousId = customQuizIdFor(lastTopicCustomConfig);
			void userDataStore.modifyStarredCustomQuiz(previousId, current).then(() => {
				dataRevision += 1;
			});
		}
		lastTopicCustomConfig = current;
	});

	const currentQuestion = $derived(session ? getCurrentQuestion(session) : undefined);
	const currentState = $derived(session ? getQuestionState(session) : undefined);
	const canAdvance = $derived(session ? canAdvanceQuiz(session) : false);
	const isLastQuestion = $derived(
		session ? session.currentIndex >= session.questions.length - 1 : false
	);
	const score = $derived(session ? getQuizSessionScore(session) : null);
	const results = $derived(session && session.completed ? getQuizSessionResults(session) : []);
	const notationNudgeVisible = $derived.by(() => {
		const currentData = userDataStore.data;
		const question = currentQuestion;
		if (!currentData || !question) return false;
		const showsStaff = getQuestionRepresentations(question, { hideStaff }).includes('staff');
		if (!showsStaff) return false;
		const activityId =
			mode === 'mixed'
				? 'mixed-quiz'
				: mode === 'section'
					? (section?.quiz?.id ?? 'section-quiz')
					: mode === 'collection'
						? (collection?.activityId ?? collection?.id ?? 'collection-quiz')
						: (topic?.activity.id ?? 'topic-quiz');
		return isNotationNudgeVisible(currentData, 'staff', activityId);
	});

	const reportOwner = Symbol('quiz-report');
	const reportContext = $derived.by(() =>
		createReportContext({
			url: page.url.href,
			locale: getLocale(),
			topic: quizHeading || undefined,
			activity: mode === 'section' ? m.section_quiz_title() : m.activity_kind_quiz(),
			question: currentQuestion ? questionText(currentQuestion) : undefined,
			selectedAnswer:
				currentQuestion && currentState
					? questionAnswerLabel(currentQuestion, currentState.answer, { noteNaming }) || undefined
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

	function sessionMatchesContext(candidate: QuizSession): boolean {
		if (mode === 'mixed') return candidate.scope === 'mixed';
		if (mode === 'section') {
			return candidate.scope === 'section' && candidate.sectionId === section?.id;
		}
		if (mode === 'collection') {
			return candidate.scope === 'collection' && candidate.topicId === collection?.topicId;
		}
		return (
			(candidate.scope === 'topic' &&
				candidate.topicId === (topic?.activity.topicId ?? '') &&
				candidate.activityId === (topic?.activity.id ?? '')) ||
			(candidate.scope === 'custom' && candidate.customConfig?.sourceTopicId === (topic?.id ?? ''))
		);
	}

	onMount(() => {
		let cancelled = false;
		void (async () => {
			await userDataStore.init();
			if (cancelled) return;
			const stored = userDataStore.data;
			if (stored) {
				const active = getActiveQuizSession(stored);
				if (active && sessionMatchesContext(active)) {
					session = active;
					hintOpen = false;
					if (mode === 'topic' && active.scope === 'custom') {
						lengthTouched = true;
						difficultyTouched = true;
						settingsLength = active.settings?.length ?? defaultSettings.length;
						settingsDifficulty = active.settings?.difficulty ?? defaultSettings.difficulty;
					}
				}
			}
			initialized = true;
		})();
		return () => {
			cancelled = true;
		};
	});

	async function start() {
		await userDataStore.init();
		const currentData = userDataStore.data ?? createDefaultUserData('en');
		const seed = randomSeed();
		const now = new Date().toISOString();
		const difficulty = effectiveDifficulty;
		poolError = null;
		customStarError = null;
		try {
			if (mode === 'mixed') {
				session = createMixedQuizSession(contentCatalog, currentData, {
					seed,
					count: requestedLength,
					difficulty,
					now
				});
			} else if (mode === 'section' && section) {
				session = createSectionQuizSession(contentCatalog, section.id, currentData, {
					seed,
					count: requestedLength,
					difficulty,
					now
				});
			} else if (mode === 'collection' && collection) {
				session = createRepresentationCollectionQuizSession(catalog, collection.id, currentData, {
					seed,
					count: requestedLength,
					difficulty,
					now
				});
			} else if (topic) {
				session = isCustomSettings
					? createTopicCustomQuizSession(topic, currentData, {
							seed,
							length: requestedLength,
							difficulty,
							now
						})
					: createTopicQuizSession(topic, currentData, { seed, now });
			}
		} catch (error) {
			if (error instanceof QuizSessionDrawError) {
				poolError = m.quiz_pool_insufficient({
					requested: error.requested,
					available: error.available
				});
				session = null;
				return;
			}
			throw error;
		}
		hintOpen = false;
		if (session) void userDataStore.setActiveQuizSession(session);
	}

	function customStarErrorText(error: CustomQuizValidationError): string {
		const first = error.issues[0];
		if (!first) return m.custom_quiz_error_generic();
		if (first.code === 'invalid-custom-length') return m.custom_quiz_error_length();
		if (first.code === 'insufficient-custom-pool') {
			return m.quiz_pool_insufficient({
				requested: first.requested ?? requestedLength,
				available: first.available ?? 0
			});
		}
		if (first.code === 'invalid-custom-representations') {
			return m.custom_quiz_error_representation();
		}
		return m.custom_quiz_error_generic();
	}

	async function toggleCustomStar() {
		const target = currentTopicCustomConfig;
		if (!target) return;
		customStarError = null;
		try {
			if (isCustomQuizStarred(data, target)) {
				await userDataStore.unstarCustomQuiz(customQuizIdFor(target));
			} else {
				await userDataStore.starCustomQuiz(target);
			}
		} catch (error) {
			if (error instanceof CustomQuizValidationError) {
				customStarError = customStarErrorText(error);
				return;
			}
			throw error;
		} finally {
			dataRevision += 1;
		}
	}

	function answer(value: unknown) {
		if (!session || !currentQuestion) return;
		const state = session.states[currentQuestion.id];
		if (state?.firstEvaluation?.correct === true || state?.evaluation.correct === true) return;
		const nextSession = submitQuizAnswer(session, value);
		session = nextSession;
		void userDataStore.setActiveQuizSession(nextSession);
	}

	function handleHintOpen(open: boolean) {
		hintOpen = open;
		if (open && session) {
			const nextSession = useHint(session);
			session = nextSession;
			void userDataStore.setActiveQuizSession(nextSession);
		}
	}

	async function next() {
		if (!session) return;
		const nextSession = goToNextQuestion(session);
		session = nextSession;
		hintOpen = false;
		await userDataStore.setActiveQuizSession(nextSession);
		if (nextSession.completed) {
			if (mode === 'mixed') {
				await userDataStore.recordMixedQuizSession(nextSession);
			} else if (mode === 'section') {
				await userDataStore.recordQuizSession(contentCatalog, nextSession);
			} else if (mode === 'collection') {
				await userDataStore.recordRepresentationCollectionQuizSession(nextSession);
			} else if (nextSession.scope === 'custom') {
				await userDataStore.recordCustomQuizSession(nextSession);
			} else {
				await userDataStore.recordQuizSession(catalog, nextSession);
			}
		}
	}

	function previous() {
		if (!session) return;
		const nextSession = goToPreviousQuestion(session);
		session = nextSession;
		hintOpen = false;
		void userDataStore.setActiveQuizSession(nextSession);
	}

	function gateHint(): string {
		if (!currentState) return '';
		const first = currentState.firstEvaluation;
		const isCorrect = first?.correct === true;
		const isIncorrect = first?.correct === false;
		const kind = currentQuestion ? currentQuestion.expectedAnswer.type : 'choice';
		if (isCorrect) {
			return isLastQuestion ? m.quiz_gate_finish() : m.quiz_gate_next();
		}
		if (isIncorrect) return m.quiz_gate_retry();
		if (kind === 'number' || kind === 'note-set') return m.quiz_gate_validate();
		return m.quiz_gate_choose();
	}

	const gateTone = $derived.by(() => {
		const first = currentState?.firstEvaluation;
		if (first?.correct === true) return answerFeedbackTextClass(true);
		if (first?.correct === false) return answerFeedbackTextClass(false);
		return 'text-muted-foreground';
	});

	const difficultyOptions: QuizDifficultyOption[] = ['all', 'easy', 'medium', 'hard'];
</script>

<div class="mx-auto flex w-full max-w-2xl flex-col gap-5" data-testid="quiz-flow">
	{#if session?.scope === 'custom' && isTopicMode}
		<div
			class="flex items-start justify-between gap-3 rounded-lg border border-amber-300/60 bg-amber-50/60 p-3 text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100"
		>
			<p class="leading-relaxed" role="status" data-testid="quiz-custom-mode-notice">
				{m.quiz_custom_mode_notice()}
			</p>
			<FavoriteToggle
				active={customStarred}
				label={customStarred ? m.custom_quiz_unstar() : m.custom_quiz_star()}
				testId="quiz-custom-star"
				onToggle={() => void toggleCustomStar()}
			/>
		</div>
	{/if}
	{#if !session}
		<header class="flex flex-col gap-2">
			<p class="text-sm font-medium tracking-wide text-muted-foreground uppercase">
				{mode === 'section' ? m.section_quiz_title() : m.activity_kind_quiz()}
			</p>
			<h1 class="text-3xl font-semibold tracking-tight">
				{quizHeading}
			</h1>
		</header>
		{#if (mode === 'mixed' && !mixedAvailable) || (mode === 'section' && !sectionAvailable)}
			<p
				class="text-sm text-muted-foreground"
				data-testid={mode === 'mixed' ? 'mixed-quiz-empty' : 'section-quiz-empty'}
			>
				{mode === 'mixed' ? m.quiz_mixed_empty() : m.section_quiz_empty()}
			</p>
		{:else if initialized}
			<Card.Root data-testid="quiz-settings">
				<Card.Header>
					<div class="flex items-start justify-between gap-3">
						<div class="flex flex-col gap-1.5">
							<Card.Title>{m.quiz_settings_title()}</Card.Title>
							<Card.Description>{m.quiz_settings_description()}</Card.Description>
						</div>
						{#if currentTopicCustomConfig}
							<FavoriteToggle
								active={customStarred}
								label={customStarred ? m.custom_quiz_unstar() : m.custom_quiz_star()}
								testId="quiz-custom-star"
								onToggle={() => void toggleCustomStar()}
							/>
						{/if}
					</div>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					{#if currentTopicCustomConfig}
						<p
							class="rounded-lg border border-amber-300/60 bg-amber-50/60 p-3 text-sm leading-relaxed text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100"
							role="status"
							data-testid="quiz-custom-mode-notice"
						>
							{m.quiz_custom_mode_notice()}
						</p>
					{/if}
					{#if customStarError}
						<p
							class="text-sm font-medium text-destructive"
							role="alert"
							data-testid="quiz-custom-star-error"
						>
							{customStarError}
						</p>
					{/if}
					<label class="flex flex-col gap-1.5 text-sm font-medium">
						{m.quiz_settings_length()}
						<Input
							type="number"
							min="1"
							value={effectiveLength}
							oninput={(event: Event & { currentTarget: HTMLInputElement }) => {
								lengthTouched = true;
								settingsLength = Number(event.currentTarget.value);
							}}
							data-testid="quiz-length"
						/>
					</label>
					<label class="flex flex-col gap-1.5 text-sm font-medium">
						{m.quiz_settings_difficulty()}
						<NativeSelect.Root
							value={effectiveDifficulty}
							onchange={(event: Event & { currentTarget: HTMLSelectElement }) => {
								difficultyTouched = true;
								settingsDifficulty = event.currentTarget.value as QuizDifficultyOption;
							}}
							data-testid="quiz-difficulty"
						>
							{#each difficultyOptions as option (option)}
								<option value={option}>
									{option === 'all' ? m.difficulty_all() : difficultyLabel(option)}
								</option>
							{/each}
						</NativeSelect.Root>
					</label>
					{#if poolError}
						<p
							class="text-sm font-medium text-destructive"
							role="alert"
							data-testid="quiz-pool-error"
						>
							{poolError}
						</p>
					{/if}
				</Card.Content>
				<Card.Footer>
					<Button size="lg" onclick={start} data-testid="quiz-start">
						{m.quiz_start()}
					</Button>
				</Card.Footer>
			</Card.Root>
		{/if}
	{:else if session.completed && score}
		<header class="flex flex-col gap-2">
			<h1 class="text-3xl font-semibold tracking-tight">{m.quiz_result_title()}</h1>
			<div class="flex items-baseline gap-2">
				<span class="text-sm font-medium text-muted-foreground">
					{m.quiz_result_score()}
				</span>
				<output
					class="text-4xl font-semibold tracking-tight tabular-nums"
					data-testid="quiz-result-score"
				>
					{score.score} / {score.maxScore}
				</output>
			</div>
			<p class="text-sm text-muted-foreground" data-testid="quiz-result-correct">
				{m.quiz_result_correct({ correct: score.correct, total: score.total })}
			</p>
		</header>
		<ul class="flex flex-col gap-2">
			{#each results as result (result.questionId)}
				<li>
					<details class="rounded-lg border bg-card px-3 py-2 text-sm" data-testid="result-item">
						<summary
							class="flex cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-1"
							data-testid="result-summary"
						>
							<span class="min-w-0 flex-1">{questionText(result.question)}</span>
							<span class="flex items-center gap-2">
								<span class="text-xs text-muted-foreground">
									{questionTypeLabel(result.question)}
								</span>
								{#if result.hintUsed}
									<span
										class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-950/60 dark:text-amber-100"
										data-testid="result-hint-penalty"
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
								<dt class="inline font-medium text-muted-foreground">
									{m.quiz_recap_selected()}:
								</dt>
								<dd class="inline" data-testid="result-selected">
									{questionAnswerLabel(result.question, result.selectedAnswer, { noteNaming }) ||
										'—'}
								</dd>
							</div>
							<div>
								<dt class="inline font-medium text-muted-foreground">
									{m.quiz_recap_expected()}:
								</dt>
								<dd class="inline" data-testid="result-expected">
									{questionAnswerLabel(result.question, result.expectedAnswer.value, {
										noteNaming
									})}
								</dd>
							</div>
						</dl>
					</details>
				</li>
			{/each}
		</ul>
		<div>
			<Button onclick={start} data-testid="quiz-replay">{m.quiz_replay()}</Button>
		</div>
	{:else if currentQuestion && currentState}
		<header class="flex flex-col gap-2">
			<span class="text-sm text-muted-foreground" data-testid="quiz-question-counter">
				{m.quiz_question_of()}
				{session.currentIndex + 1} / {session.questions.length}
			</span>
			<div class="flex gap-1" aria-hidden="true">
				{#each session.questions as question, index (question.id)}
					<span
						class={[
							'h-1.5 flex-1 rounded-full',
							index === session.currentIndex ? 'bg-primary' : 'bg-secondary'
						]}
					></span>
				{/each}
			</div>
		</header>

		<NotationNudge visible={notationNudgeVisible} />

		<div class="flex justify-end">
			<ReportFlag {reportContext} prominent testId="quiz-report-flag" />
		</div>

		<QuestionCard
			question={currentQuestion}
			questionState={currentState}
			{noteNaming}
			{hideStaff}
			{globalKeyboardNoteNames}
			{keyboardNoteNamesOverride}
			{hintOpen}
			onHintOpenChange={handleHintOpen}
			onAnswer={answer}
		/>

		<div class="flex flex-col gap-2" data-testid="question-navigation">
			<p class={['text-sm font-medium', gateTone]} data-testid="gate-hint">
				{gateHint()}
			</p>
			<div class="flex flex-wrap items-center justify-between gap-2">
				<Button
					variant="outline"
					size="sm"
					disabled={session.currentIndex === 0}
					onclick={previous}
					data-testid="quiz-previous"
				>
					{m.quiz_previous()}
				</Button>
				<Button size="sm" disabled={!canAdvance} onclick={next} data-testid="quiz-next">
					{isLastQuestion ? m.quiz_finish() : m.quiz_next()}
				</Button>
			</div>
		</div>
	{/if}
</div>
