<script lang="ts">
	import AnswerButton from './AnswerButton.svelte';
	import type { ComponentProps } from 'svelte';
	import NoteSelector from './NoteSelector.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import V2NumberInput from './V2NumberInput.svelte';
	import V2PromptFigure from './V2PromptFigure.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		canAdvanceV2Quiz,
		contentCatalog,
		createV2QuizSession,
		getCurrentV2Question,
		getEffectiveRepresentations,
		getV2QuestionState,
		getV2QuizSessionResults,
		getV2QuizSessionScore,
		goToNextV2Question,
		goToPreviousV2Question,
		isNoteName,
		isNotationNudgeVisible,
		normalizeRepresentation,
		submitV2QuizAnswer,
		useV2Hint,
		v2PilotCatalog,
		type NoteName,
		type V2ContentCatalog,
		type V2Question,
		type V2QuizSession,
		type V2Topic
	} from '#lib/domain/index.ts';
	import { chordTypeLabel, v2OptionText, v2QuestionText } from '#lib/i18n/labels.ts';
	import {
		messageTextFrom,
		v2ChoiceOptions,
		v2Qualities,
		v2QuestionKind,
		v2QuestionParameters
	} from '#lib/i18n/v2-labels.ts';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { ChordType, NoteNaming } from '#lib/domain/index.ts';

	type NoteAnswerValue = { name: NoteName; accidental?: number };
	type ChordDraft = { root: NoteAnswerValue | null; quality: string | undefined };
	type AnswerButtonToneValue = ComponentProps<typeof AnswerButton>['tone'];

	let {
		topic,
		catalog = v2PilotCatalog
	}: {
		topic: V2Topic;
		catalog?: V2ContentCatalog;
	} = $props();

	let session = $state<V2QuizSession | null>(null);
	let hintOpen = $state(false);
	const hideStaff = $derived(userDataStore.data?.settings.hideStaff === true);
	const globalKeyboardNoteNames = $derived(userDataStore.data?.settings.keyboardNoteNames ?? true);
	const notationNudgeVisible = $derived.by(() => {
		const data = userDataStore.data;
		const question = currentQuestion;
		if (!data || !question) return false;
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
			contentCatalog,
			data,
			'staff',
			topic.activity.legacyActivityIds?.[0] ?? topic.activity.id
		);
	});

	const noteNaming = $derived<NoteNaming>(
		userDataStore.data?.settings.noteNaming ?? (getLocale() === 'fr' ? 'solfege' : 'letters')
	);
	const currentQuestion = $derived(session ? getCurrentV2Question(session) : undefined);
	const currentState = $derived(session ? getV2QuestionState(session) : undefined);
	const evaluation = $derived(currentState?.evaluation);
	const kind = $derived(currentQuestion ? v2QuestionKind(currentQuestion) : 'choice');
	const parameters = $derived(currentQuestion ? v2QuestionParameters(currentQuestion) : {});
	const options = $derived(currentQuestion ? v2ChoiceOptions(currentQuestion) : []);
	const qualities = $derived(
		currentQuestion && v2Qualities(currentQuestion).length > 0
			? v2Qualities(currentQuestion)
			: ['major', 'minor', 'diminished', 'augmented']
	);
	const isCorrect = $derived(evaluation?.correct === true);
	const isIncorrect = $derived(evaluation?.correct === false);
	const canAdvance = $derived(session ? canAdvanceV2Quiz(session) : false);
	const isLastQuestion = $derived(
		session ? session.currentIndex >= session.questions.length - 1 : false
	);
	const score = $derived(session ? getV2QuizSessionScore(session) : null);
	const results = $derived(session && session.completed ? getV2QuizSessionResults(session) : []);

	const selectedNote = $derived.by((): NoteAnswerValue | null => {
		const answer = currentState?.answer;
		if (!answer || typeof answer !== 'object' || Array.isArray(answer)) return null;
		const record = answer as Record<string, unknown>;
		if (typeof record.name !== 'string' || !isNoteName(record.name)) return null;
		return {
			name: record.name,
			...(typeof record.accidental === 'number' ? { accidental: record.accidental } : {})
		};
	});
	const selectedChoice = $derived(
		typeof currentState?.answer === 'string' ? currentState.answer : null
	);
	const chordDraft = $derived.by((): ChordDraft => {
		const answer = currentState?.answer;
		if (!answer || typeof answer !== 'object' || Array.isArray(answer)) {
			return { root: null, quality: undefined };
		}
		const record = answer as Record<string, unknown>;
		const rootRaw = record.root;
		let root: NoteAnswerValue | null = null;
		if (rootRaw && typeof rootRaw === 'object' && !Array.isArray(rootRaw)) {
			const rootRecord = rootRaw as Record<string, unknown>;
			if (typeof rootRecord.name === 'string' && isNoteName(rootRecord.name)) {
				root = {
					name: rootRecord.name,
					...(typeof rootRecord.accidental === 'number'
						? { accidental: rootRecord.accidental }
						: {})
				};
			}
		}
		return {
			root,
			quality: typeof record.quality === 'string' ? record.quality : undefined
		};
	});
	const numberInitial = $derived(
		typeof currentState?.answer === 'number' ? currentState.answer : null
	);

	function randomSeed(): number {
		if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
			const buffer = new Uint32Array(1);
			crypto.getRandomValues(buffer);
			return buffer[0] ?? 0;
		}
		return Math.floor(Math.random() * 0xffffffff);
	}

	function start() {
		session = createV2QuizSession(topic.activity, { seed: randomSeed() });
		hintOpen = false;
	}

	function partVerdict(id: string): boolean | undefined {
		if (!evaluation || evaluation.status === 'unanswered') return undefined;
		return evaluation.parts.find((part) => part.id === id)?.correct;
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
			await userDataStore.recordV2QuizSession(catalog, nextSession);
		}
	}

	function previous() {
		if (!session) return;
		session = goToPreviousV2Question(session);
		hintOpen = false;
	}

	function choiceLabel(option: { id: string; text: string; messageKey?: string }): string {
		return (
			v2OptionText(option, {
				question: currentQuestion,
				noteNaming
			}) ||
			messageTextFrom(m, option.messageKey) ||
			option.text
		);
	}

	function choiceTone(optionId: string): AnswerButtonToneValue {
		if (selectedChoice !== optionId) return 'default';
		if (isCorrect) return 'correct';
		if (isIncorrect) return 'incorrect';
		return 'selected';
	}

	function qualityTone(quality: string): AnswerButtonToneValue {
		if (chordDraft.quality !== quality) return 'default';
		const verdict = partVerdict('quality');
		if (verdict === true) return 'correct';
		if (verdict === false) return 'incorrect';
		return 'selected';
	}

	function hintText(question: V2Question): string {
		const hint = question.hint;
		if (!hint) return '';
		return messageTextFrom(m, hint.messageKey) ?? hint.text ?? '';
	}

	function questionPrompt(question: V2Question): string {
		return v2QuestionText(question);
	}

	function gateHint(): string {
		if (isCorrect) {
			return isLastQuestion ? m.v2_quiz_gate_finish() : m.v2_quiz_gate_next();
		}
		if (isIncorrect) return m.v2_quiz_gate_retry();
		if (kind === 'number' || kind === 'note-set') return m.v2_quiz_gate_validate();
		return m.v2_quiz_gate_choose();
	}
</script>

<div class="mx-auto flex w-full max-w-2xl flex-col gap-5" data-testid="v2-quiz-flow">
	{#if !session}
		<header class="flex flex-col gap-2">
			<p class="text-sm font-medium tracking-wide text-muted-foreground uppercase">
				{m.activity_kind_quiz()}
			</p>
			<h1 class="text-3xl font-semibold tracking-tight">{topic.title}</h1>
			<p class="text-base leading-relaxed text-muted-foreground">
				{m.v2_quiz_intro()}
			</p>
		</header>
		<div>
			<Button size="lg" onclick={start} data-testid="v2-quiz-start">
				{m.v2_quiz_start()}
			</Button>
		</div>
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

		<div
			class="rounded-xl border bg-card p-5 shadow-sm"
			data-testid="v2-question-card"
			data-question-id={currentQuestion.id}
		>
			<div class="flex items-start justify-between gap-3">
				<div class="min-w-0 flex-1">
					<div class="flex items-start gap-2">
						<h2
							class="text-xl leading-snug font-semibold tracking-tight"
							data-testid="v2-quiz-prompt"
						>
							{questionPrompt(currentQuestion)}
						</h2>
						{#if currentQuestion.hint}
							<Popover.Root bind:open={hintOpen} onOpenChange={handleHintOpen}>
								<Popover.Trigger
									class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border bg-card text-xs font-bold text-muted-foreground shadow-sm hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
									aria-label={m.v2_quiz_hint()}
									data-testid="v2-quiz-hint"
								>
									?
								</Popover.Trigger>
								<Popover.Content
									side="bottom"
									align="start"
									sideOffset={8}
									class="z-50 w-72 max-w-[calc(100vw-1.5rem)] p-3 text-sm leading-relaxed"
									data-testid="v2-quiz-hint-popover"
								>
									<p>{hintText(currentQuestion)}</p>
								</Popover.Content>
							</Popover.Root>
						{/if}
					</div>
					{#if currentState.hintUsed}
						<span
							class="mt-2 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-950/60 dark:text-amber-100"
							data-testid="v2-hint-penalty"
						>
							{m.v2_quiz_hint_used()}
						</span>
					{/if}
				</div>
			</div>
			<div class="mt-4">
				<V2PromptFigure
					question={currentQuestion}
					{noteNaming}
					{hideStaff}
					{globalKeyboardNoteNames}
					keyboardNoteNamesOverride={topic.activity.keyboardNoteNames ?? null}
				/>
			</div>
		</div>

		<div class="rounded-xl border bg-card p-5 shadow-sm" data-testid="v2-response-card">
			<h3 class="mb-3 text-sm font-semibold">{m.v2_quiz_your_answer()}</h3>
			{#key currentQuestion.id}
				{#if kind === 'note'}
					<NoteSelector
						selected={selectedNote}
						allowAccidentals={parameters.allowAccidentals === true}
						allowNatural={parameters.allowNatural !== false}
						accidentalDisplay={parameters.accidentalDisplay === 'full' ? 'full' : 'symbols'}
						{noteNaming}
						noteVerdict={partVerdict('note-name')}
						accidentalVerdict={partVerdict('accidental')}
						disabled={isCorrect}
						testIdPrefix="note"
						onSelect={(value) => answer(value)}
					/>
				{:else if kind === 'chord'}
					<div class="flex flex-col gap-4">
						<div class="flex flex-col gap-1.5">
							<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
								{m.v2_quiz_root()}
							</span>
							<NoteSelector
								selected={chordDraft.root}
								allowAccidentals={parameters.allowAccidentals === true}
								allowNatural={parameters.allowNatural !== false}
								accidentalDisplay={parameters.accidentalDisplay === 'full' ? 'full' : 'symbols'}
								{noteNaming}
								noteVerdict={partVerdict('root-note')}
								accidentalVerdict={partVerdict('root-accidental')}
								disabled={isCorrect}
								testIdPrefix="chord-root"
								onSelect={(root: { name: NoteName; accidental?: number }) =>
									answer({ root, quality: chordDraft.quality })}
							/>
						</div>
						<div class="flex flex-col gap-1.5">
							<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
								{m.v2_quiz_quality()}
							</span>
							<div class="flex flex-wrap gap-1.5" role="group" aria-label={m.v2_quiz_quality()}>
								{#each qualities as quality (quality)}
									<AnswerButton
										tone={qualityTone(quality)}
										aria-pressed={chordDraft.quality === quality}
										disabled={isCorrect}
										data-testid={`quality-${quality}`}
										onclick={() => answer({ root: chordDraft.root, quality })}
									>
										{chordTypeLabel(quality as ChordType)}
									</AnswerButton>
								{/each}
							</div>
						</div>
					</div>
				{:else if kind === 'number'}
					<V2NumberInput
						initial={numberInitial}
						min={parameters.min}
						max={parameters.max}
						disabled={isCorrect}
						tone={isCorrect ? 'correct' : isIncorrect ? 'incorrect' : 'default'}
						onSubmit={(value) => answer(value)}
					/>
				{:else}
					<div class="flex flex-wrap gap-1.5" role="group" aria-label={m.v2_quiz_your_answer()}>
						{#each options as option (option.id)}
							<AnswerButton
								tone={choiceTone(option.id)}
								aria-pressed={selectedChoice === option.id}
								disabled={isCorrect}
								data-testid={`v2-choice-${option.id}`}
								onclick={() => answer(option.id)}
							>
								{choiceLabel(option)}
							</AnswerButton>
						{/each}
					</div>
				{/if}
			{/key}
			{#if isCorrect || isIncorrect}
				<p
					class={[
						'mt-3 text-sm font-medium',
						isCorrect ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'
					]}
					data-testid="v2-quiz-feedback"
					data-correct={isCorrect ? 'true' : 'false'}
				>
					{isCorrect ? m.v2_quiz_feedback_correct() : m.v2_quiz_feedback_incorrect()}
				</p>
			{/if}
		</div>

		<div class="flex flex-col gap-2" data-testid="v2-question-navigation">
			<p
				class={[
					'text-sm font-medium',
					isCorrect
						? 'text-emerald-700 dark:text-emerald-300'
						: isIncorrect
							? 'text-red-700 dark:text-red-300'
							: 'text-muted-foreground'
				]}
				data-testid="v2-gate-hint"
			>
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
