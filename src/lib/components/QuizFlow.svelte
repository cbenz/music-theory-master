<script lang="ts">
	import { onMount } from 'svelte';
	import QuestionCard from './QuestionCard.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		canAdvanceQuiz,
		contentCatalog,
		createDefaultUserData,
		createMixedQuizSession,
		createRepresentationCollectionQuizSession,
		createSectionQuizSession,
		createTopicQuizSession,
		getCurrentQuestion,
		getQuestionRepresentations,
		getQuestionState,
		getQuizSessionResults,
		getQuizSessionScore,
		goToNextQuestion,
		goToPreviousQuestion,
		isQuestionPinned,
		isNotationNudgeVisible,
		isMixedQuizAvailable,
		isSectionQuizAvailable,
		resolveNoteNaming,
		submitQuizAnswer,
		useHint,
		_MIXED_QUIZ_DEFAULT_COUNT,
		_SECTION_QUIZ_DEFAULT_COUNT,
		type NoteNaming,
		type Section,
		type ContentCatalog,
		type Question,
		type QuizSession,
		type RepresentationCollection,
		type Topic
	} from '#lib/domain/index.ts';
	import {
		questionText,
		representationCollectionTitle,
		sectionTitle,
		topicTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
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

	const data = $derived(userDataStore.data ?? createDefaultUserData('en'));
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
	const quizIntro = $derived(
		mode === 'mixed'
			? m.quiz_mixed_intro()
			: mode === 'section'
				? m.section_quiz_description()
				: mode === 'collection'
					? m.collection_quiz_intro()
					: m.quiz_intro()
	);
	const sectionAvailable = $derived(
		mode === 'section' && section ? isSectionQuizAvailable(contentCatalog, section.id) : true
	);
	const currentQuestion = $derived(session ? getCurrentQuestion(session) : undefined);
	const currentPinned = $derived(
		currentQuestion && userDataStore.data
			? isQuestionPinned(userDataStore.data, currentQuestion.id)
			: false
	);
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

	onMount(() => {
		void userDataStore.init();
	});

	function randomSeed(): number {
		if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
			const buffer = new Uint32Array(1);
			crypto.getRandomValues(buffer);
			return buffer[0] ?? 0;
		}
		return Math.floor(Math.random() * 0xffffffff);
	}

	async function start() {
		await userDataStore.init();
		const currentData = userDataStore.data ?? createDefaultUserData('en');
		const seed = randomSeed();
		const now = new Date().toISOString();
		if (mode === 'mixed') {
			session = createMixedQuizSession(contentCatalog, currentData, {
				seed,
				count: _MIXED_QUIZ_DEFAULT_COUNT,
				now
			});
		} else if (mode === 'section' && section) {
			session = createSectionQuizSession(contentCatalog, section.id, currentData, {
				seed,
				count: _SECTION_QUIZ_DEFAULT_COUNT,
				now
			});
		} else if (mode === 'collection' && collection) {
			session = createRepresentationCollectionQuizSession(catalog, collection.id, currentData, {
				seed,
				now
			});
		} else if (topic) {
			session = createTopicQuizSession(topic, currentData, { seed, now });
		}
		hintOpen = false;
	}

	function answer(value: unknown) {
		if (!session || !currentQuestion) return;
		if (session.states[currentQuestion.id]?.evaluation.correct === true) return;
		session = submitQuizAnswer(session, value);
	}

	function handleHintOpen(open: boolean) {
		hintOpen = open;
		if (open && session) {
			session = useHint(session);
		}
	}

	async function next() {
		if (!session) return;
		const nextSession = goToNextQuestion(session);
		session = nextSession;
		hintOpen = false;
		if (nextSession.completed) {
			if (mode === 'mixed') {
				await userDataStore.recordMixedQuizSession(nextSession);
			} else if (mode === 'section') {
				await userDataStore.recordQuizSession(contentCatalog, nextSession);
			} else if (mode === 'collection') {
				await userDataStore.recordRepresentationCollectionQuizSession(nextSession);
			} else {
				await userDataStore.recordQuizSession(catalog, nextSession);
			}
		}
	}

	async function togglePin() {
		if (!currentQuestion) return;
		if (currentPinned) {
			await userDataStore.unpinQuestion(currentQuestion.id);
		} else {
			await userDataStore.pinQuestion(currentQuestion);
		}
	}

	function previous() {
		if (!session) return;
		session = goToPreviousQuestion(session);
		hintOpen = false;
	}

	function questionPrompt(question: Question): string {
		return questionText(question);
	}

	function gateHint(): string {
		if (!currentState) return '';
		const isCorrect = currentState.evaluation.correct === true;
		const isIncorrect = currentState.evaluation.correct === false;
		const kind = currentQuestion ? currentQuestion.expectedAnswer.type : 'choice';
		if (isCorrect) {
			return isLastQuestion ? m.quiz_gate_finish() : m.quiz_gate_next();
		}
		if (isIncorrect) return m.quiz_gate_retry();
		if (kind === 'number' || kind === 'note-set') return m.quiz_gate_validate();
		return m.quiz_gate_choose();
	}

	const gateTone = $derived.by(() => {
		const evaluation = currentState?.evaluation;
		if (evaluation?.correct === true) {
			return 'text-emerald-700 dark:text-emerald-300';
		}
		if (evaluation?.correct === false) {
			return 'text-red-700 dark:text-red-300';
		}
		return 'text-muted-foreground';
	});
</script>

<div class="mx-auto flex w-full max-w-2xl flex-col gap-5" data-testid="quiz-flow">
	{#if !session}
		<header class="flex flex-col gap-2">
			<p class="text-sm font-medium tracking-wide text-muted-foreground uppercase">
				{mode === 'section' ? m.section_quiz_title() : m.activity_kind_quiz()}
			</p>
			<h1 class="text-3xl font-semibold tracking-tight">
				{quizHeading}
			</h1>
			<p class="text-base leading-relaxed text-muted-foreground">
				{quizIntro}
			</p>
		</header>
		{#if (mode === 'mixed' && !mixedAvailable) || (mode === 'section' && !sectionAvailable)}
			<p
				class="text-sm text-muted-foreground"
				data-testid={mode === 'mixed' ? 'mixed-quiz-empty' : 'section-quiz-empty'}
			>
				{mode === 'mixed' ? m.quiz_mixed_empty() : m.section_quiz_empty()}
			</p>
		{:else}
			<div>
				<Button size="lg" onclick={start} data-testid="quiz-start">
					{m.quiz_start()}
				</Button>
			</div>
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
				<li
					class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-sm"
					data-testid="result-item"
				>
					<span class="min-w-0 flex-1">{questionPrompt(result.question)}</span>
					<span class="flex items-center gap-2">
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
								result.correct
									? 'text-emerald-700 dark:text-emerald-300'
									: 'text-red-700 dark:text-red-300'
							]}
							data-testid="result-question-score"
						>
							{result.score} / {result.maxScore}
						</span>
					</span>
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
			<Button
				variant="ghost"
				size="sm"
				class="text-muted-foreground"
				onclick={togglePin}
				data-testid="quiz-pin"
			>
				{currentPinned ? m.pinned_pinned() : m.pinned_pin()}
			</Button>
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
