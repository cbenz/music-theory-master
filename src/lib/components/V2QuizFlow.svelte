<script lang="ts">
	import { onMount } from 'svelte';
	import V2QuestionCard from './V2QuestionCard.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		canAdvanceV2Quiz,
		contentCatalogV2,
		createDefaultUserData,
		createV2MixedQuizSession,
		createV2RepresentationCollectionQuizSession,
		createV2SectionQuizSession,
		createV2TopicQuizSession,
		getCurrentV2Question,
		getEffectiveRepresentations,
		getV2QuestionState,
		getV2QuizSessionResults,
		getV2QuizSessionScore,
		goToNextV2Question,
		goToPreviousV2Question,
		isQuestionPinned,
		isNotationNudgeVisible,
		isV2MixedQuizAvailable,
		isV2SectionQuizAvailable,
		normalizeRepresentation,
		submitV2QuizAnswer,
		useV2Hint,
		V2_MIXED_QUIZ_DEFAULT_COUNT,
		V2_SECTION_QUIZ_DEFAULT_COUNT,
		type NoteNaming,
		type Section,
		type V2ContentCatalog,
		type V2Question,
		type V2QuizSession,
		type V2RepresentationCollection,
		type V2Topic
	} from '#lib/domain/index.ts';
	import {
		v2QuestionText,
		v2RepresentationCollectionTitle,
		v2SectionTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import { getLocale } from '#lib/paraglide/runtime.js';

	let {
		topic,
		collection,
		section,
		catalog = contentCatalogV2,
		mode = 'topic'
	}: {
		topic?: V2Topic;
		collection?: V2RepresentationCollection;
		section?: Section;
		catalog?: V2ContentCatalog;
		mode?: 'topic' | 'mixed' | 'section' | 'collection';
	} = $props();

	let session = $state<V2QuizSession | null>(null);
	let hintOpen = $state(false);

	const data = $derived(userDataStore.data ?? createDefaultUserData('en'));
	const hideStaff = $derived(userDataStore.data?.settings.hideStaff === true);
	const globalKeyboardNoteNames = $derived(userDataStore.data?.settings.keyboardNoteNames ?? true);
	const keyboardNoteNamesOverride = $derived(topic?.activity.keyboardNoteNames ?? null);
	const noteNaming = $derived<NoteNaming>(
		userDataStore.data?.settings.noteNaming ?? (getLocale() === 'fr' ? 'solfege' : 'letters')
	);
	const mixedAvailable = $derived(
		mode === 'mixed' ? isV2MixedQuizAvailable(contentCatalogV2, data) : true
	);
	const collectionTitle = $derived(collection ? v2RepresentationCollectionTitle(collection) : '');
	const quizHeading = $derived(
		mode === 'mixed'
			? m.v2_quiz_mixed_title()
			: mode === 'section'
				? section
					? v2SectionTitle(section)
					: ''
				: mode === 'collection'
					? collectionTitle
					: (topic?.title ?? '')
	);
	const quizIntro = $derived(
		mode === 'mixed'
			? m.v2_quiz_mixed_intro()
			: mode === 'section'
				? m.v2_section_quiz_description()
				: mode === 'collection'
					? m.v2_collection_quiz_intro()
					: m.v2_quiz_intro()
	);
	const sectionAvailable = $derived(
		mode === 'section' && section ? isV2SectionQuizAvailable(contentCatalogV2, section.id) : true
	);
	const currentQuestion = $derived(session ? getCurrentV2Question(session) : undefined);
	const currentPinned = $derived(
		currentQuestion && userDataStore.data
			? isQuestionPinned(userDataStore.data, currentQuestion.id)
			: false
	);
	const currentState = $derived(session ? getV2QuestionState(session) : undefined);
	const canAdvance = $derived(session ? canAdvanceV2Quiz(session) : false);
	const isLastQuestion = $derived(
		session ? session.currentIndex >= session.questions.length - 1 : false
	);
	const score = $derived(session ? getV2QuizSessionScore(session) : null);
	const results = $derived(session && session.completed ? getV2QuizSessionResults(session) : []);
	const notationNudgeVisible = $derived.by(() => {
		const currentData = userDataStore.data;
		const question = currentQuestion;
		if (!currentData || !question) return false;
		const requiresNotation =
			question.representations.length > 0 &&
			question.representations.every(
				(representation) => normalizeRepresentation(representation) === 'staff'
			);
		const showsStaff = getEffectiveRepresentations(question.representations, {
			hideStaff,
			requiresNotation
		}).includes('staff');
		if (!showsStaff) return false;
		return isNotationNudgeVisible(
			currentData,
			'staff',
			mode === 'section'
				? (section?.quiz?.id ?? 'v2-section-quiz')
				: (topic?.activity.id ?? 'v2-mixed-quiz')
		);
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
			session = createV2MixedQuizSession(contentCatalogV2, currentData, {
				seed,
				count: V2_MIXED_QUIZ_DEFAULT_COUNT,
				now
			});
		} else if (mode === 'section' && section) {
			session = createV2SectionQuizSession(contentCatalogV2, section.id, currentData, {
				seed,
				count: V2_SECTION_QUIZ_DEFAULT_COUNT,
				now
			});
		} else if (mode === 'collection' && collection) {
			session = createV2RepresentationCollectionQuizSession(catalog, collection.id, currentData, {
				seed,
				now
			});
		} else if (topic) {
			session = createV2TopicQuizSession(topic, currentData, { seed, now });
		}
		hintOpen = false;
	}

	function answer(value: unknown) {
		if (!session || !currentQuestion) return;
		if (session.states[currentQuestion.id]?.evaluation.correct === true) return;
		session = submitV2QuizAnswer(session, value);
	}

	function handleHintOpen(open: boolean) {
		hintOpen = open;
		if (open && session) {
			session = useV2Hint(session);
		}
	}

	async function next() {
		if (!session) return;
		const nextSession = goToNextV2Question(session);
		session = nextSession;
		hintOpen = false;
		if (nextSession.completed) {
			if (mode === 'mixed') {
				await userDataStore.recordV2MixedQuizSession(contentCatalogV2, nextSession);
			} else if (mode === 'section') {
				await userDataStore.recordV2QuizSession(contentCatalogV2, nextSession);
			} else if (mode === 'collection') {
				await userDataStore.recordV2RepresentationCollectionQuizSession(catalog, nextSession);
			} else {
				await userDataStore.recordV2QuizSession(catalog, nextSession);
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
		session = goToPreviousV2Question(session);
		hintOpen = false;
	}

	function questionPrompt(question: V2Question): string {
		return v2QuestionText(question);
	}

	function gateHint(): string {
		if (!currentState) return '';
		const isCorrect = currentState.evaluation.correct === true;
		const isIncorrect = currentState.evaluation.correct === false;
		const kind = currentQuestion ? currentQuestion.expectedAnswer.type : 'choice';
		if (isCorrect) {
			return isLastQuestion ? m.v2_quiz_gate_finish() : m.v2_quiz_gate_next();
		}
		if (isIncorrect) return m.v2_quiz_gate_retry();
		if (kind === 'number' || kind === 'note-set') return m.v2_quiz_gate_validate();
		return m.v2_quiz_gate_choose();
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

<div class="mx-auto flex w-full max-w-2xl flex-col gap-5" data-testid="v2-quiz-flow">
	{#if !session}
		<header class="flex flex-col gap-2">
			<p class="text-sm font-medium tracking-wide text-muted-foreground uppercase">
				{mode === 'section' ? m.v2_section_quiz_title() : m.activity_kind_quiz()}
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
				data-testid={mode === 'mixed' ? 'v2-mixed-quiz-empty' : 'v2-section-quiz-empty'}
			>
				{mode === 'mixed' ? m.v2_quiz_mixed_empty() : m.v2_section_quiz_empty()}
			</p>
		{:else}
			<div>
				<Button size="lg" onclick={start} data-testid="v2-quiz-start">
					{m.v2_quiz_start()}
				</Button>
			</div>
		{/if}
	{:else if session.completed && score}
		<header class="flex flex-col gap-2">
			<h1 class="text-3xl font-semibold tracking-tight">{m.v2_quiz_result_title()}</h1>
			<div class="flex items-baseline gap-2">
				<span class="text-sm font-medium text-muted-foreground">
					{m.v2_quiz_result_score()}
				</span>
				<output
					class="text-4xl font-semibold tracking-tight tabular-nums"
					data-testid="v2-quiz-result-score"
				>
					{score.score} / {score.maxScore}
				</output>
			</div>
			<p class="text-sm text-muted-foreground" data-testid="v2-quiz-result-correct">
				{m.v2_quiz_result_correct({ correct: score.correct, total: score.total })}
			</p>
		</header>
		<ul class="flex flex-col gap-2">
			{#each results as result (result.questionId)}
				<li
					class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-sm"
					data-testid="v2-result-item"
				>
					<span class="min-w-0 flex-1">{questionPrompt(result.question)}</span>
					<span class="flex items-center gap-2">
						{#if result.hintUsed}
							<span
								class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-950/60 dark:text-amber-100"
								data-testid="v2-result-hint-penalty"
							>
								{m.v2_quiz_hint_penalty_badge()}
							</span>
						{/if}
						<span
							class={[
								'font-mono font-semibold tabular-nums',
								result.correct
									? 'text-emerald-700 dark:text-emerald-300'
									: 'text-red-700 dark:text-red-300'
							]}
							data-testid="v2-result-question-score"
						>
							{result.score} / {result.maxScore}
						</span>
					</span>
				</li>
			{/each}
		</ul>
		<div>
			<Button onclick={start} data-testid="v2-quiz-replay">{m.v2_quiz_replay()}</Button>
		</div>
	{:else if currentQuestion && currentState}
		<header class="flex flex-col gap-2">
			<span class="text-sm text-muted-foreground" data-testid="v2-quiz-question-counter">
				{m.v2_quiz_question_of()}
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
				data-testid="v2-quiz-pin"
			>
				{currentPinned ? m.pinned_pinned() : m.pinned_pin()}
			</Button>
		</div>

		<V2QuestionCard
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

		<div class="flex flex-col gap-2" data-testid="v2-question-navigation">
			<p class={['text-sm font-medium', gateTone]} data-testid="v2-gate-hint">
				{gateHint()}
			</p>
			<div class="flex flex-wrap items-center justify-between gap-2">
				<Button
					variant="outline"
					size="sm"
					disabled={session.currentIndex === 0}
					onclick={previous}
					data-testid="v2-quiz-previous"
				>
					{m.v2_quiz_previous()}
				</Button>
				<Button size="sm" disabled={!canAdvance} onclick={next} data-testid="v2-quiz-next">
					{isLastQuestion ? m.v2_quiz_finish() : m.v2_quiz_next()}
				</Button>
			</div>
		</div>
	{/if}
</div>
