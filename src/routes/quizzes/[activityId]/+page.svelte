<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import {
		playChordNotes,
		playFrequencyHz,
		playFrequencySequence,
		playNoteInfo
	} from '#lib/audio/note-player.ts';
	import { createPitchPlayer, getComparePitchPayload } from '#lib/audio/pitch-player.ts';
	import ChordRepresentation from '#lib/components/ChordRepresentation.svelte';
	import IntervalRepresentation from '#lib/components/IntervalRepresentation.svelte';
	import NoteRepresentation from '#lib/components/NoteRepresentation.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import RepresentationSwitch from '#lib/components/RepresentationSwitch.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		answerCurrentQuestion,
		chordNoteSetKey,
		contentCatalog,
		createQuizSession,
		getActivity,
		getCurrentQuizQuestion,
		getMissedQuizQuestions,
		getProgress,
		getQuizSessionScore,
		getTopic,
		getTopicPath,
		intervalNatureFromId,
		isNotationNudgeVisible,
		isQuestionPinned,
		resolveActivityRepresentation,
		type ChordNote,
		type CompareIntervalPayload,
		type ConstructChordPayload,
		type ConstructIntervalPayload,
		type ConstructNotePayload,
		type FixChordPayload,
		type IdentifyChordPayload,
		type IdentifyIntervalPayload,
		type IdentifyNotePayload,
		type NoteInfo,
		type Question,
		type QuizSession,
		type Representation,
		type SpelledNote
	} from '#lib/domain/index.ts';
	import {
		activityDescription,
		activityKindLabel,
		activityTitle,
		chordNoteLabel,
		intervalNatureLabel,
		layerLabel,
		noteLabel,
		optionText,
		progressStatusLabel,
		questionText,
		quizAnswerLabel,
		topicTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	const QUESTION_COUNT = 4;
	const ANSWER_OPTIONS = ['higher', 'lower', 'equal'] as const;
	const pitchPlayer = createPitchPlayer();

	const activity = $derived(getActivity(contentCatalog, page.params.activityId ?? ''));
	const quiz = $derived(activity?.kind === 'quiz' ? activity : undefined);
	const topic = $derived(activity ? getTopic(contentCatalog, activity.topicId) : undefined);
	const path = $derived(topic ? getTopicPath(contentCatalog, topic.id) : []);
	const progress = $derived(
		quiz && userDataStore.data ? getProgress(userDataStore.data, quiz.id) : undefined
	);
	const status = $derived(progress?.status ?? 'not-started');
	const hideStaff = $derived(userDataStore.data?.settings.hideStaff === true);

	let session = $state<QuizSession | null>(null);
	let showingFeedback = $state(false);
	let preferredRepresentation = $state<Representation | null>(null);
	let constructSelection = $state<string[]>([]);

	const currentRepresentation = $derived(
		quiz
			? resolveActivityRepresentation(quiz, {
					preferred: preferredRepresentation ?? undefined,
					hideStaff
				})
			: ('audio' as Representation)
	);
	const notationNudgeVisible = $derived(
		userDataStore.data
			? isNotationNudgeVisible(contentCatalog, userDataStore.data, currentRepresentation)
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
	const currentCompare = $derived(getComparePitchPayload(currentQuestion));
	const currentIdentify = $derived(identifyPayload(currentQuestion));
	const currentConstruct = $derived(constructPayload(currentQuestion));
	const currentIdentifyInterval = $derived(identifyIntervalPayload(currentQuestion));
	const currentConstructInterval = $derived(constructIntervalPayload(currentQuestion));
	const currentCompareInterval = $derived(compareIntervalPayload(currentQuestion));
	const currentIdentifyChord = $derived(identifyChordPayload(currentQuestion));
	const currentConstructChord = $derived(constructChordPayload(currentQuestion));
	const currentFixChord = $derived(fixChordPayload(currentQuestion));
	const currentConstructIntervalNotes = $derived.by((): SpelledNote[] => {
		const payload = currentConstructInterval;
		if (!payload) return [];
		const notes: SpelledNote[] = [];
		for (const note of [payload.root, ...payload.choices]) {
			if (!notes.some((existing) => existing.id === note.id)) notes.push(note);
		}
		return notes;
	});
	const currentConstructIntervalChoiceIds = $derived(
		new Set((currentConstructInterval?.choices ?? []).map((note) => note.id))
	);
	const selectedConstructNotes = $derived.by((): ChordNote[] => {
		const payload = currentConstructChord;
		if (!payload) return [];
		const byId = new Map(payload.choices.map((note) => [note.id, note]));
		return constructSelection
			.map((id) => byId.get(id))
			.filter((note): note is ChordNote => note !== undefined)
			.sort((left, right) => left.midi - right.midi);
	});

	onMount(() => {
		return () => pitchPlayer.dispose();
	});

	function identifyPayload(question: Question | undefined): IdentifyNotePayload | undefined {
		if (!question) return undefined;
		const payload = question.statement.payload as Partial<IdentifyNotePayload> | undefined;
		if (payload?.kind === 'identify-note' && payload.note && payload.options) {
			return payload as IdentifyNotePayload;
		}
		return undefined;
	}

	function constructPayload(question: Question | undefined): ConstructNotePayload | undefined {
		if (!question) return undefined;
		const payload = question.statement.payload as Partial<ConstructNotePayload> | undefined;
		if (payload?.kind === 'construct-note' && payload.target && payload.choices) {
			return payload as ConstructNotePayload;
		}
		return undefined;
	}

	function identifyIntervalPayload(
		question: Question | undefined
	): IdentifyIntervalPayload | undefined {
		if (!question) return undefined;
		const payload = question.statement.payload as Partial<IdentifyIntervalPayload> | undefined;
		if (
			payload?.kind === 'identify-interval' &&
			Array.isArray(payload.notes) &&
			payload.notes.length === 2 &&
			payload.options
		) {
			return payload as IdentifyIntervalPayload;
		}
		return undefined;
	}

	function constructIntervalPayload(
		question: Question | undefined
	): ConstructIntervalPayload | undefined {
		if (!question) return undefined;
		const payload = question.statement.payload as Partial<ConstructIntervalPayload> | undefined;
		if (
			payload?.kind === 'construct-interval' &&
			payload.root &&
			payload.target &&
			payload.natureId &&
			payload.choices
		) {
			return payload as ConstructIntervalPayload;
		}
		return undefined;
	}

	function compareIntervalPayload(
		question: Question | undefined
	): CompareIntervalPayload | undefined {
		if (!question) return undefined;
		const payload = question.statement.payload as Partial<CompareIntervalPayload> | undefined;
		if (
			payload?.kind === 'compare-interval' &&
			payload.first &&
			payload.second &&
			payload.options
		) {
			return payload as CompareIntervalPayload;
		}
		return undefined;
	}

	function identifyChordPayload(question: Question | undefined): IdentifyChordPayload | undefined {
		if (!question) return undefined;
		const payload = question.statement.payload as Partial<IdentifyChordPayload> | undefined;
		if (payload?.kind === 'identify-chord' && payload.chord && payload.options) {
			return payload as IdentifyChordPayload;
		}
		return undefined;
	}

	function constructChordPayload(
		question: Question | undefined
	): ConstructChordPayload | undefined {
		if (!question) return undefined;
		const payload = question.statement.payload as Partial<ConstructChordPayload> | undefined;
		if (payload?.kind === 'construct-chord' && payload.target && payload.choices) {
			return payload as ConstructChordPayload;
		}
		return undefined;
	}

	function fixChordPayload(question: Question | undefined): FixChordPayload | undefined {
		if (!question) return undefined;
		const payload = question.statement.payload as Partial<FixChordPayload> | undefined;
		if (
			payload?.kind === 'fix-chord' &&
			payload.target &&
			payload.presentedNotes &&
			payload.choices
		) {
			return payload as FixChordPayload;
		}
		return undefined;
	}

	function playQuestion(question: Question | undefined) {
		if (!question) return;
		const compare = getComparePitchPayload(question);
		if (compare) {
			pitchPlayer.playPayload(compare);
			return;
		}
		const identify = identifyPayload(question);
		if (identify) {
			playNoteInfo(identify.note);
			return;
		}
		const construct = constructPayload(question);
		if (construct) {
			playNoteInfo(construct.target);
			return;
		}
		const identifyInterval = identifyIntervalPayload(question);
		if (identifyInterval) {
			playFrequencySequence(identifyInterval.notes.map((note) => note.frequencyHz));
			return;
		}
		const constructInterval = constructIntervalPayload(question);
		if (constructInterval) {
			playFrequencySequence([
				constructInterval.root.frequencyHz,
				constructInterval.target.frequencyHz
			]);
			return;
		}
		const compareInterval = compareIntervalPayload(question);
		if (compareInterval) {
			playFrequencySequence([
				compareInterval.first.root.frequencyHz,
				compareInterval.first.second.frequencyHz,
				compareInterval.second.root.frequencyHz,
				compareInterval.second.second.frequencyHz
			]);
			return;
		}
		const identifyChord = identifyChordPayload(question);
		if (identifyChord) {
			playChordNotes(identifyChord.chord.inversionNotes);
			return;
		}
		const constructChord = constructChordPayload(question);
		if (constructChord) {
			playChordNotes(constructChord.target.inversionNotes);
			return;
		}
		const fixChord = fixChordPayload(question);
		if (fixChord) {
			playChordNotes(fixChord.presentedNotes);
		}
	}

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
		const next = createQuizSession(quiz, { seed: randomSeed(), count: QUESTION_COUNT });
		session = next;
		showingFeedback = false;
		constructSelection = [];
		playQuestion(next.questions[0]);
	}

	function isConstructSelected(noteId: string): boolean {
		return constructSelection.includes(noteId);
	}

	function toggleConstructNote(noteId: string) {
		constructSelection = constructSelection.includes(noteId)
			? constructSelection.filter((id) => id !== noteId)
			: [...constructSelection, noteId];
	}

	function submitConstruct() {
		const payload = currentConstructChord;
		const selectedNotes = selectedConstructNotes;
		if (!payload || selectedNotes.length !== payload.target.inversionNotes.length) return;
		void answer(chordNoteSetKey(selectedNotes));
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
		constructSelection = [];
		if (!session.completed) {
			playQuestion(session.questions[session.currentIndex]);
		}
	}

	function promptFor(question: Question): string {
		if (getComparePitchPayload(question)) return m.quiz_prompt_compare();
		const identify = identifyPayload(question);
		if (identify) return m.quiz_prompt_identify_note();
		const construct = constructPayload(question);
		if (construct) return m.quiz_prompt_construct_note({ note: noteLabel(construct.target) });
		const identifyInterval = identifyIntervalPayload(question);
		if (identifyInterval) return m.quiz_prompt_identify_interval();
		const constructInterval = constructIntervalPayload(question);
		if (constructInterval) {
			const nature = intervalNatureFromId(constructInterval.natureId);
			return m.quiz_prompt_construct_interval({
				nature: nature ? intervalNatureLabel(nature) : constructInterval.natureId,
				root: constructInterval.root.id
			});
		}
		if (compareIntervalPayload(question)) return m.quiz_prompt_compare_intervals();
		if (
			identifyChordPayload(question) ||
			constructChordPayload(question) ||
			fixChordPayload(question)
		) {
			return questionText(question);
		}
		return question.statement.text ?? '';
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
		{quiz ? `${activityTitle(quiz)} · ${m.app_title()}` : m.activity_not_found()}
	</title>
</svelte:head>

{#if !quiz || !topic}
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
				aria-label="Breadcrumb"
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
				<RepresentationSwitch
					spec={quiz.representations}
					value={currentRepresentation}
					requiresNotation={quiz.requiresNotation}
					{hideStaff}
					onchange={(next: Representation) => (preferredRepresentation = next)}
				/>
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
					</Card.Header>
					<Card.Content class="flex flex-col gap-4">
						<p class="text-base leading-relaxed" data-testid="quiz-prompt">
							{promptFor(answeredQuestion)}
						</p>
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
									{quizAnswerLabel(answeredQuestion.expectedAnswer.value)}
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
						<span class="text-sm text-muted-foreground" data-testid="quiz-question-counter">
							{m.quiz_question_of()}
							{questionNumber} / {session.questions.length}
						</span>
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
						<p class="text-base leading-relaxed" data-testid="quiz-prompt">
							{promptFor(currentQuestion)}
						</p>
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

						{#if currentCompare}
							<div class="flex flex-col gap-2">
								<div>
									<Button
										size="lg"
										variant="secondary"
										onclick={() => playQuestion(currentQuestion)}
										data-testid="quiz-play-pitches"
									>
										{m.quiz_play_pitches()}
									</Button>
								</div>
								<p class="text-xs text-muted-foreground">{m.quiz_play_hint()}</p>
							</div>
							<div class="grid gap-2 sm:grid-cols-3">
								{#each ANSWER_OPTIONS as option (option)}
									<Button
										variant="outline"
										size="lg"
										onclick={() => answer(option)}
										data-testid={`quiz-answer-${option}`}
									>
										{quizAnswerLabel(option)}
									</Button>
								{/each}
							</div>
						{:else if currentIdentify}
							<NoteRepresentation
								representation={currentRepresentation}
								notes={[currentIdentify.note]}
								highlightId={currentIdentify.note.id}
								showNoteNames={false}
								playNote={currentIdentify.note}
							/>
							<div class="grid grid-cols-4 gap-2 sm:grid-cols-7">
								{#each currentIdentify.options as option (option.id)}
									<Button
										variant="outline"
										size="lg"
										onclick={() => answer(option.id)}
										data-testid={`quiz-answer-${option.id}`}
									>
										{option.text}
									</Button>
								{/each}
							</div>
						{:else if currentConstruct}
							<NoteRepresentation
								representation={currentRepresentation}
								notes={currentConstruct.choices}
								interactive
								showNoteNames={currentRepresentation === 'keyboard'}
								playNote={currentConstruct.target}
								playLabel={m.quiz_play_target_note()}
								onNoteSelect={(note: NoteInfo) => answer(note.id)}
							/>
							<p class="text-xs text-muted-foreground">{m.quiz_construct_hint()}</p>
						{:else if currentIdentifyInterval}
							<div class="flex flex-col gap-3">
								<Button
									variant="secondary"
									size="lg"
									onclick={() => playQuestion(currentQuestion)}
									data-testid="quiz-play-interval"
								>
									{m.quiz_play_interval()}
								</Button>
								{#if currentRepresentation !== 'audio'}
									<IntervalRepresentation
										representation={currentRepresentation}
										notes={currentIdentifyInterval.notes}
										selectedIds={currentIdentifyInterval.notes.map((note: SpelledNote) => note.id)}
										showNoteNames={true}
									/>
								{/if}
							</div>
							<div class="grid gap-2 sm:grid-cols-2">
								{#each currentIdentifyInterval.options as option (option.id)}
									<Button
										variant="outline"
										size="lg"
										onclick={() => answer(option.id)}
										data-testid={`quiz-answer-${option.id}`}
									>
										{optionText(currentQuestion, option)}
									</Button>
								{/each}
							</div>
						{:else if currentConstructInterval}
							<p class="text-xs text-muted-foreground">
								{m.quiz_construct_interval_hint()}
							</p>
							<div>
								<Button
									variant="secondary"
									size="sm"
									onclick={() => playFrequencyHz(currentConstructInterval.root.frequencyHz)}
									data-testid="quiz-play-start-note"
								>
									{m.quiz_play_start_note()}
								</Button>
							</div>
							<IntervalRepresentation
								representation={currentRepresentation}
								notes={currentConstructIntervalNotes}
								selectedIds={[currentConstructInterval.root.id]}
								interactive
								showNoteNames={true}
								onNoteSelect={(note: SpelledNote) => {
									if (!currentConstructIntervalChoiceIds.has(note.id)) return;
									playFrequencyHz(note.frequencyHz);
									void answer(note.id);
								}}
							/>
						{:else if currentCompareInterval}
							<div class="flex flex-col gap-2">
								<Button
									variant="secondary"
									size="lg"
									onclick={() => playQuestion(currentQuestion)}
									data-testid="quiz-play-intervals"
								>
									{m.quiz_play_intervals()}
								</Button>
								<p class="text-xs text-muted-foreground">{m.quiz_play_intervals_hint()}</p>
								{#if currentRepresentation !== 'audio'}
									<div class="flex flex-col gap-2">
										<span class="text-sm font-medium">{m.quiz_interval_first()}</span>
										<IntervalRepresentation
											representation={currentRepresentation}
											notes={[
												currentCompareInterval.first.root,
												currentCompareInterval.first.second
											]}
											selectedIds={[
												currentCompareInterval.first.root.id,
												currentCompareInterval.first.second.id
											]}
											showNoteNames={true}
										/>
										<span class="text-sm font-medium">{m.quiz_interval_second()}</span>
										<IntervalRepresentation
											representation={currentRepresentation}
											notes={[
												currentCompareInterval.second.root,
												currentCompareInterval.second.second
											]}
											selectedIds={[
												currentCompareInterval.second.root.id,
												currentCompareInterval.second.second.id
											]}
											showNoteNames={true}
										/>
									</div>
								{/if}
							</div>
							<div class="grid gap-2 sm:grid-cols-3">
								{#each ['larger', 'smaller', 'equal'] as option (option)}
									<Button
										variant="outline"
										size="lg"
										onclick={() => answer(option)}
										data-testid={`quiz-answer-${option}`}
									>
										{quizAnswerLabel(option)}
									</Button>
								{/each}
							</div>
						{:else if currentIdentifyChord}
							<ChordRepresentation
								representation={currentRepresentation}
								chord={currentIdentifyChord.chord}
								playLabel={m.quiz_chord_play()}
							/>
							<div class="grid gap-2 sm:grid-cols-2">
								{#each currentIdentifyChord.options as option (option.id)}
									<Button
										variant="outline"
										size="lg"
										onclick={() => answer(option.id)}
										data-testid={`quiz-answer-${option.id}`}
									>
										{optionText(currentQuestion, option)}
									</Button>
								{/each}
							</div>
						{:else if currentConstructChord}
							<p class="text-xs text-muted-foreground">{m.quiz_chord_construct_hint()}</p>
							<div class="flex flex-wrap gap-2">
								{#each currentConstructChord.choices as choice (choice.id)}
									<button
										type="button"
										class={[
											'rounded-md border px-3 py-2 text-sm font-medium transition-colors',
											isConstructSelected(choice.id)
												? 'border-primary bg-primary text-primary-foreground'
												: 'bg-card text-foreground hover:bg-accent'
										]}
										aria-pressed={isConstructSelected(choice.id)}
										data-testid={`quiz-chord-note-${choice.id}`}
										onclick={() => toggleConstructNote(choice.id)}
									>
										{chordNoteLabel(choice)}
									</button>
								{/each}
							</div>
							{#if selectedConstructNotes.length > 0}
								<div class="flex flex-col gap-1">
									<span class="text-xs text-muted-foreground">
										{m.quiz_chord_selected_notes()}
									</span>
									<ChordRepresentation
										representation={currentRepresentation}
										notes={selectedConstructNotes}
										showPlayButton={false}
									/>
								</div>
							{/if}
							<div>
								<Button
									disabled={constructSelection.length !==
										currentConstructChord.target.inversionNotes.length}
									onclick={submitConstruct}
									data-testid="quiz-chord-construct-check"
								>
									{m.quiz_chord_construct_check()}
								</Button>
							</div>
						{:else if currentFixChord}
							<ChordRepresentation
								representation={currentRepresentation}
								notes={currentFixChord.presentedNotes}
								playLabel={m.quiz_chord_play()}
							/>
							<p class="text-xs text-muted-foreground">
								{m.quiz_chord_choose_replacement()}
							</p>
							<div class="grid gap-2 sm:grid-cols-4">
								{#each currentFixChord.choices as choice (choice.id)}
									<Button
										variant="outline"
										size="lg"
										onclick={() => answer(choice.id)}
										data-testid={`quiz-chord-fix-${choice.id}`}
									>
										{chordNoteLabel(choice)}
									</Button>
								{/each}
							</div>
						{/if}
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
				{#if progress && progress.recentSessions.length > 0}
					<ul class="flex flex-col gap-1.5 text-sm" data-testid="quiz-recent-sessions">
						{#each [...progress.recentSessions].reverse() as recent, index (index)}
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
