<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { page } from '$app/state';
	import AnswerButton from './AnswerButton.svelte';
	import QuestionCard from './QuestionCard.svelte';
	import QuizResultRecap from './QuizResultRecap.svelte';
	import { QuizSessionController } from './quiz-session-controller.svelte.ts';
	import FavoriteToggle from '#lib/components/catalog/FavoriteToggle.svelte';
	import ReportFlag from '#lib/components/ReportFlag.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import * as NativeSelect from '#lib/components/ui/native-select/index.ts';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import {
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
		getMixedQuizQuestions,
		getQuestionRepresentations,
		getQuizSessionResults,
		getQuizSessionScore,
		getSectionQuizQuestions,
		getRepresentationCollectionQuizQuestions,
		isNotationNudgeVisible,
		isMixedQuizAvailable,
		isSectionQuizAvailable,
		listQuestionTypes,
		QuizSessionDrawError,
		randomSeed,
		resolveNoteNaming,
		topicCustomQuizConfig,
		MIXED_QUIZ_DEFAULT_COUNT,
		SECTION_QUIZ_DEFAULT_COUNT,
		type ContentCatalog,
		type NoteNaming,
		type QuizDifficultyOption,
		type QuizSettings,
		type QuizSession,
		type RepresentationCollection,
		type Section,
		type Topic
	} from '#lib/domain/index.ts';
	import { customQuizErrorMessage } from '#lib/i18n/custom-quiz-labels.ts';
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

	let initialized = $state(false);
	let poolError = $state<string | null>(null);
	let lengthTouched = $state(false);
	let difficultyTouched = $state(false);
	let questionTypesTouched = $state(false);
	let selectedQuestionTypes = $state<string[]>([]);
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
	const topicQuestionTypes = $derived(
		isTopicMode && topic ? listQuestionTypes(topic.activity.pool.questions) : []
	);
	const allQuestionTypeKeys = $derived(topicQuestionTypes.map((type) => type.key));
	const effectiveQuestionTypes = $derived(
		questionTypesTouched ? selectedQuestionTypes : allQuestionTypeKeys
	);
	const isQuestionTypeFiltered = $derived(
		effectiveQuestionTypes.length > 0 && effectiveQuestionTypes.length < allQuestionTypeKeys.length
	);
	const isCustomSettings = $derived(
		isTopicMode && (lengthTouched || difficultyTouched || isQuestionTypeFiltered)
	);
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
			difficulty: effectiveDifficulty,
			...(isQuestionTypeFiltered ? { questionTypes: effectiveQuestionTypes } : {})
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

	const controller = new QuizSessionController({
		setActive: (nextSession) => userDataStore.setActiveQuizSession(nextSession),
		clearActive: () => userDataStore.clearActiveQuizSession(),
		clearOnComplete: true,
		onComplete: async (nextSession) => {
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
	});
	const session = $derived(controller.session);
	const hintOpen = $derived(controller.hintOpen);
	const currentQuestion = $derived(controller.currentQuestion);
	const currentState = $derived(controller.currentState);
	const canAdvance = $derived(controller.canAdvance);
	const isLastQuestion = $derived(controller.isLastQuestion);
	const gateHint = $derived(controller.gateHint());
	const gateTone = $derived(controller.gateTone());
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
					controller.restore(active);
					if (mode === 'topic' && active.scope === 'custom') {
						lengthTouched = true;
						difficultyTouched = true;
						settingsLength = active.settings?.length ?? defaultSettings.length;
						settingsDifficulty = active.settings?.difficulty ?? defaultSettings.difficulty;
						const restoredTypes = active.customConfig?.questionTypes;
						if (restoredTypes && restoredTypes.length > 0) {
							selectedQuestionTypes = [...restoredTypes];
							questionTypesTouched = true;
						} else {
							selectedQuestionTypes = [...allQuestionTypeKeys];
							questionTypesTouched = false;
						}
					}
				}
			}
			initialized = true;
		})();
		return () => {
			cancelled = true;
		};
	});

	function setCustomMode(enabled: boolean) {
		if (enabled) {
			settingsLength = defaultSettings.length;
			settingsDifficulty = defaultSettings.difficulty;
			lengthTouched = true;
			difficultyTouched = true;
		} else {
			lengthTouched = false;
			difficultyTouched = false;
			questionTypesTouched = false;
			selectedQuestionTypes = [...allQuestionTypeKeys];
		}
	}

	function isQuestionTypeSelected(key: string): boolean {
		return effectiveQuestionTypes.includes(key);
	}

	function toggleQuestionType(key: string) {
		const all = allQuestionTypeKeys;
		const current = questionTypesTouched ? selectedQuestionTypes : all;
		let next: string[];
		if (current.includes(key)) {
			if (current.length <= 1) return;
			next = current.filter((candidate) => candidate !== key);
		} else {
			next = [...current, key];
		}
		const ordered = all.filter((candidate) => next.includes(candidate));
		selectedQuestionTypes = ordered;
		questionTypesTouched = ordered.length < all.length;
	}

	function restartQuiz() {
		poolError = null;
		customStarError = null;
		controller.clear();
	}

	async function start() {
		await userDataStore.init();
		const currentData = userDataStore.data ?? createDefaultUserData('en');
		const seed = randomSeed();
		const now = new Date().toISOString();
		const difficulty = effectiveDifficulty;
		poolError = null;
		customStarError = null;
		let nextSession: QuizSession | null = null;
		try {
			if (mode === 'mixed') {
				nextSession = createMixedQuizSession(contentCatalog, currentData, {
					seed,
					count: requestedLength,
					difficulty,
					now
				});
			} else if (mode === 'section' && section) {
				nextSession = createSectionQuizSession(contentCatalog, section.id, currentData, {
					seed,
					count: requestedLength,
					difficulty,
					now
				});
			} else if (mode === 'collection' && collection) {
				nextSession = createRepresentationCollectionQuizSession(
					catalog,
					collection.id,
					currentData,
					{
						seed,
						count: requestedLength,
						difficulty,
						now
					}
				);
			} else if (topic) {
				nextSession = isCustomSettings
					? createTopicCustomQuizSession(topic, currentData, {
							seed,
							length: requestedLength,
							difficulty,
							...(isQuestionTypeFiltered ? { questionTypes: effectiveQuestionTypes } : {}),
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
				controller.session = null;
				return;
			}
			throw error;
		}
		if (nextSession) controller.start(nextSession);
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
				customStarError = customQuizErrorMessage(error);
				return;
			}
			throw error;
		} finally {
			dataRevision += 1;
		}
	}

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
					{#if isTopicMode}
						<label class="flex items-center justify-between gap-3 text-sm font-medium">
							<span>{m.quiz_custom_mode_label()}</span>
							<Switch
								checked={isCustomSettings}
								onCheckedChange={setCustomMode}
								aria-label={m.quiz_custom_mode_label()}
								data-testid="quiz-custom-mode-switch"
							/>
						</label>
					{/if}
					{#if isTopicMode && topicQuestionTypes.length > 1}
						<div class="flex flex-col gap-1.5">
							<span class="text-sm font-medium">{m.quiz_settings_question_types()}</span>
							<p class="text-xs text-muted-foreground">
								{m.quiz_settings_question_types_description()}
							</p>
							<div
								class="flex flex-wrap gap-1.5"
								role="group"
								aria-label={m.quiz_settings_question_types()}
							>
								{#each topicQuestionTypes as type (type.key)}
									<AnswerButton
										tone={isQuestionTypeSelected(type.key) ? 'selected' : 'default'}
										aria-pressed={isQuestionTypeSelected(type.key)}
										disabled={isQuestionTypeSelected(type.key) &&
											effectiveQuestionTypes.length === 1}
										class="h-auto min-h-10 py-2 text-left leading-snug whitespace-normal"
										data-testid={`quiz-question-type-${type.key}`}
										onclick={() => toggleQuestionType(type.key)}
									>
										{questionTypeLabel(type.question)}
									</AnswerButton>
								{/each}
							</div>
						</div>
					{/if}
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
		<QuizResultRecap
			{results}
			{score}
			{noteNaming}
			showHintPenalty
			replayLabel={m.quiz_replay()}
			replayTestId="quiz-replay"
			onReplay={() => void start()}
		/>
	{:else if currentQuestion && currentState}
		<header class="flex flex-col gap-2">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<span class="text-sm text-muted-foreground" data-testid="quiz-question-counter">
					{m.quiz_question_of()}
					{session.currentIndex + 1} / {session.questions.length}
				</span>
				<Button variant="outline" size="sm" onclick={restartQuiz} data-testid="quiz-restart">
					{m.quiz_restart()}
				</Button>
			</div>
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
			onHintOpenChange={(open: boolean) => controller.handleHintOpen(open)}
			onAnswer={(value) => controller.answer(value)}
		/>

		<div class="flex flex-col gap-2" data-testid="question-navigation">
			<p class={['text-sm font-medium', gateTone]} data-testid="gate-hint">
				{gateHint}
			</p>
			<div class="flex flex-wrap items-center justify-between gap-2">
				<Button
					variant="outline"
					size="sm"
					disabled={session.currentIndex === 0}
					onclick={() => controller.previous()}
					data-testid="quiz-previous"
				>
					{m.quiz_previous()}
				</Button>
				<Button
					size="sm"
					disabled={!canAdvance}
					onclick={() => void controller.next()}
					data-testid="quiz-next"
				>
					{isLastQuestion ? m.quiz_finish() : m.quiz_next()}
				</Button>
			</div>
		</div>
	{/if}
</div>
