<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import ChordRepresentation from '#lib/components/ChordRepresentation.svelte';
	import IntervalExplorer from '#lib/components/IntervalExplorer.svelte';
	import LayerBadge from '#lib/components/LayerBadge.svelte';
	import NoteRepresentation from '#lib/components/NoteRepresentation.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import SoundLab from '#lib/components/SoundLab.svelte';
	import TraditionBadge from '#lib/components/TraditionBadge.svelte';
	import TutorialOscillator from '#lib/components/TutorialOscillator.svelte';
	import V2Tutorial from '#lib/components/tutorial/V2Tutorial.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		contentCatalog,
		contentCatalogV2,
		createDefaultUserData,
		defaultNoteNaming,
		getActivity,
		getAdjacentTutorialStep,
		getEffectiveRepresentations,
		getProgress,
		getTopic,
		getTopicPath,
		getTutorialCurrentStep,
		getV2RepresentationCollection,
		getV2TutorialTopic,
		isNotationNudgeVisible,
		isStepUnlocked,
		isTutorialStepComplete,
		noteFromId,
		parseChordSymbol
	} from '#lib/domain/index.ts';
	import {
		activityDescription,
		activityKindLabel,
		activityTitle,
		optionText,
		progressStatusLabel,
		questionOptions,
		questionText,
		textBlockContent,
		topicTitle,
		v2ActivityTitle,
		v2RepresentationCollectionTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	const v2Topic = $derived(getV2TutorialTopic(contentCatalogV2, page.params.activityId ?? ''));
	const v2Collection = $derived(
		v2Topic
			? undefined
			: getV2RepresentationCollection(contentCatalogV2, page.params.activityId ?? '')
	);
	const activity = $derived(getActivity(contentCatalog, page.params.activityId ?? ''));
	const tutorial = $derived(activity?.kind === 'tutorial' ? activity : undefined);
	const topic = $derived(activity ? getTopic(contentCatalog, activity.topicId) : undefined);
	const path = $derived(topic ? getTopicPath(contentCatalog, topic.id) : []);

	let currentStepId = $state<string | null>(null);
	let initialized = $state(false);
	let selectedAnswers = $state<Record<string, string>>({});
	let feedback = $state<'idle' | 'fail' | 'passed' | 'skipped'>('idle');

	const hideStaff = $derived(userDataStore.data?.settings.hideStaff === true);
	const noteNaming = $derived(
		userDataStore.data?.settings.noteNaming ?? defaultNoteNaming(getLocale())
	);
	const globalKeyboardNoteNames = $derived(userDataStore.data?.settings.keyboardNoteNames ?? true);
	const keyboardNoteNamesOverride = $derived(tutorial?.keyboardNoteNames ?? null);
	const effectiveRepresentations = $derived(
		tutorial
			? getEffectiveRepresentations(tutorial.representations, {
					hideStaff,
					requiresNotation: tutorial.requiresNotation
				})
			: []
	);
	const notationNudgeVisible = $derived(
		tutorial && userDataStore.data && effectiveRepresentations.includes('staff')
			? isNotationNudgeVisible(contentCatalog, userDataStore.data, 'staff', tutorial.id)
			: false
	);

	const currentStep = $derived(
		tutorial
			? (tutorial.steps.find((step) => step.id === currentStepId) ?? tutorial.steps[0])
			: undefined
	);
	const currentStepIndex = $derived(
		tutorial && currentStep ? tutorial.steps.findIndex((step) => step.id === currentStep.id) : -1
	);
	const currentStepProgress = $derived(
		activity && userDataStore.data && currentStep
			? getProgress(userDataStore.data, activity.id)?.tutorialSteps?.[currentStep.id]
			: undefined
	);
	const status = $derived(
		activity && userDataStore.data
			? (getProgress(userDataStore.data, activity.id)?.status ?? 'not-started')
			: 'not-started'
	);
	const hasPrevious = $derived(currentStepIndex > 0);
	const nextStep = $derived(
		tutorial && currentStep ? getAdjacentTutorialStep(tutorial, currentStep.id, 'next') : undefined
	);
	const hasNext = $derived(nextStep !== undefined);
	const nextUnlocked = $derived(
		tutorial && nextStep
			? isStepUnlocked(tutorial, userDataStore.data ?? createDefaultUserData(), nextStep.id)
			: false
	);
	const showPassed = $derived(feedback === 'passed' || currentStepProgress?.passed === true);
	const showSkipped = $derived(feedback === 'skipped' || currentStepProgress?.skipped === true);
	const showFail = $derived(feedback === 'fail');
	const canCheckAnswers = $derived(
		currentStep?.miniQuiz !== undefined &&
			currentStep.miniQuiz.questions.every((question) => selectedAnswers[question.id] !== undefined)
	);

	onMount(() => {
		let cancelled = false;
		void (async () => {
			await userDataStore.init();
			if (cancelled) return;
			const loaded = getActivity(contentCatalog, page.params.activityId ?? '');
			if (loaded?.kind === 'tutorial') {
				const data = userDataStore.data ?? createDefaultUserData();
				const step = getTutorialCurrentStep(loaded, data) ?? loaded.steps[0];
				if (step) {
					currentStepId = step.id;
					await userDataStore.recordTutorialStep(loaded.id, step.id);
				}
			}
			initialized = true;
		})();
		return () => {
			cancelled = true;
		};
	});

	async function go(direction: 'previous' | 'next') {
		if (!tutorial || !currentStep) return;
		const target = getAdjacentTutorialStep(tutorial, currentStep.id, direction);
		if (!target) return;
		if (
			direction === 'next' &&
			!isStepUnlocked(tutorial, userDataStore.data ?? createDefaultUserData(), target.id)
		) {
			return;
		}
		currentStepId = target.id;
		selectedAnswers = {};
		feedback = 'idle';
		await userDataStore.recordTutorialStep(tutorial.id, target.id);
	}

	function selectAnswer(questionId: string, optionId: string) {
		selectedAnswers = { ...selectedAnswers, [questionId]: optionId };
		if (feedback === 'fail') feedback = 'idle';
	}

	async function checkMiniQuiz() {
		if (!tutorial || !currentStep?.miniQuiz) return;
		const passed = await userDataStore.submitMiniQuizAnswers(
			tutorial.id,
			currentStep.id,
			selectedAnswers
		);
		if (!passed) {
			feedback = 'fail';
			return;
		}
		feedback = 'passed';
		await go('next');
	}

	async function skipMiniQuiz() {
		if (!tutorial || !currentStep?.miniQuiz) return;
		await userDataStore.skipMiniQuiz(tutorial.id, currentStep.id);
		feedback = 'skipped';
		await go('next');
	}

	function noteFromIdList(noteId: string) {
		const note = noteFromId(noteId);
		return note ? [note] : [];
	}

	function isStepComplete(stepId: string): boolean {
		if (!activity || !userDataStore.data) return false;
		return isTutorialStepComplete(
			getProgress(userDataStore.data, activity.id)?.tutorialSteps?.[stepId]
		);
	}
</script>

<svelte:head>
	<title>
		{v2Topic
			? `${v2ActivityTitle(v2Topic.activity)} · ${m.app_title()}`
			: v2Collection
				? `${v2RepresentationCollectionTitle(v2Collection)} · ${m.app_title()}`
				: tutorial
					? `${activityTitle(tutorial)} · ${m.app_title()}`
					: m.activity_not_found()}
	</title>
</svelte:head>

{#if v2Topic}
	<V2Tutorial topic={v2Topic} />
{:else if v2Collection}
	<V2Tutorial collection={v2Collection} />
{:else if !tutorial || !topic}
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
			<span class="px-1 py-0.5 font-medium text-foreground">{activityTitle(tutorial)}</span>
		</nav>

		<header class="flex flex-col gap-2">
			<div class="flex flex-wrap items-center gap-2">
				<span
					class="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold tracking-wide text-secondary-foreground uppercase"
				>
					{activityKindLabel(tutorial.kind)}
				</span>
				<LayerBadge layer={tutorial.layer} />
				{#if tutorial.tradition}
					<TraditionBadge tradition={tutorial.tradition} />
				{/if}
				<span
					class="inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
					data-testid="tutorial-status"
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
			<h1 class="text-3xl font-semibold tracking-tight">{activityTitle(tutorial)}</h1>
			<p class="max-w-3xl text-base leading-relaxed text-muted-foreground">
				{activityDescription(tutorial)}
			</p>
			{#if tutorial.requiresNotation}
				<span
					class="w-fit rounded-full border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
					data-testid="notation-required-badge"
				>
					{m.notation_required_badge()}
				</span>
			{/if}
			<NotationNudge visible={notationNudgeVisible} />
		</header>

		{#if !initialized || !currentStep}
			<Card.Root>
				<Card.Content class="pt-6 text-sm text-muted-foreground">{m.loading()}</Card.Content>
			</Card.Root>
		{:else}
			<Card.Root>
				<Card.Header class="gap-3">
					<div
						class="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground"
					>
						<span data-testid="tutorial-step-counter">
							{m.tutorial_step_of()}
							{currentStepIndex + 1} / {tutorial.steps.length}
						</span>
						{#if status === 'done'}
							<span
								class="font-medium text-emerald-600 dark:text-emerald-400"
								data-testid="tutorial-completed"
							>
								{m.tutorial_completed()}
							</span>
						{/if}
					</div>
					<div class="flex gap-1.5" aria-hidden="true">
						{#each tutorial.steps as step, index (step.id)}
							<span
								class={[
									'h-1.5 flex-1 rounded-full',
									isStepComplete(step.id)
										? 'bg-emerald-500'
										: index <= currentStepIndex
											? 'bg-primary'
											: 'bg-secondary'
								]}
							></span>
						{/each}
					</div>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					<div
						class="flex flex-col gap-4"
						data-testid="tutorial-current-step"
						data-step-id={currentStep.id}
					>
						{#each currentStep.blocks as block, index (`${currentStep.id}-${index}`)}
							{#if block.kind === 'text'}
								<p class="max-w-3xl text-base leading-relaxed">{textBlockContent(block)}</p>
							{:else if block.kind === 'oscillator'}
								<TutorialOscillator
									frequency={block.frequency}
									minFrequency={block.minFrequency}
									maxFrequency={block.maxFrequency}
								/>
							{:else if block.kind === 'note'}
								<div class="flex flex-col gap-3" data-testid="synchronized-representations">
									{#each effectiveRepresentations as representation (representation)}
										<section
											class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
											data-representation={representation}
											data-testid={`synchronized-representation-${representation}`}
										>
											<NoteRepresentation
												{representation}
												notes={noteFromIdList(block.noteId)}
												highlightId={block.noteId}
												showNoteNames={representation !== 'staff'}
												{noteNaming}
												{globalKeyboardNoteNames}
												{keyboardNoteNamesOverride}
											/>
										</section>
									{/each}
								</div>
							{:else if block.kind === 'chord'}
								{#if parseChordSymbol(block.symbol ?? 'C')}
									<div class="flex flex-col gap-3" data-testid="synchronized-representations">
										{#each effectiveRepresentations as representation (representation)}
											<section
												class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
												data-representation={representation}
												data-testid={`synchronized-representation-${representation}`}
											>
												<ChordRepresentation
													{representation}
													chord={parseChordSymbol(block.symbol ?? 'C')!}
												/>
											</section>
										{/each}
									</div>
								{/if}
							{:else if block.kind === 'sound-lab'}
								<SoundLab
									mode={block.mode}
									frequencyA={block.frequencyA}
									frequencyB={block.frequencyB}
									representations={effectiveRepresentations}
								/>
							{:else if block.kind === 'interval'}
								<IntervalExplorer
									mode={block.mode ?? 'identify'}
									representations={tutorial.representations}
									requiresNotation={tutorial.requiresNotation}
									{hideStaff}
									activeRepresentations={effectiveRepresentations}
									initialNatureId={block.natureId}
									initialRootNoteId={block.rootNoteId}
									{noteNaming}
									{globalKeyboardNoteNames}
									{keyboardNoteNamesOverride}
								/>
							{/if}
						{/each}
					</div>

					{#if currentStep.miniQuiz}
						<div
							class="flex flex-col gap-4 rounded-lg border bg-muted/40 p-4"
							data-testid="mini-quiz"
						>
							<div class="flex flex-col gap-1">
								<h2 class="text-base font-semibold">{m.mini_quiz_title()}</h2>
								<p class="text-sm text-muted-foreground">{m.mini_quiz_description()}</p>
							</div>

							{#if showPassed}
								<p
									class="text-sm font-medium text-emerald-600 dark:text-emerald-400"
									data-testid="mini-quiz-feedback"
								>
									{m.mini_quiz_pass_feedback()}
								</p>
							{:else if showSkipped}
								<p
									class="text-sm font-medium text-amber-600 dark:text-amber-400"
									data-testid="mini-quiz-feedback"
								>
									{m.mini_quiz_skipped_feedback()}
								</p>
							{:else}
								<ol class="flex flex-col gap-3">
									{#each currentStep.miniQuiz.questions as question, questionIndex (question.id)}
										<li
											class="flex flex-col gap-2"
											data-testid={`mini-quiz-question-${question.id}`}
										>
											<p class="text-sm font-medium">
												{questionIndex + 1}. {questionText(question)}
											</p>
											<div class="flex flex-col gap-1.5" role="group">
												{#each questionOptions(question) as option (option.id)}
													<button
														type="button"
														class={[
															'rounded-md border px-3 py-2 text-left text-sm transition-colors',
															selectedAnswers[question.id] === option.id
																? 'border-primary bg-primary/10 font-medium'
																: 'bg-card hover:bg-accent'
														]}
														aria-pressed={selectedAnswers[question.id] === option.id}
														data-testid={`mini-quiz-option-${question.id}-${option.id}`}
														onclick={() => selectAnswer(question.id, option.id)}
													>
														{optionText(question, option, { noteNaming })}
													</button>
												{/each}
											</div>
										</li>
									{/each}
								</ol>
								{#if showFail}
									<p class="text-sm font-medium text-destructive" data-testid="mini-quiz-feedback">
										{m.mini_quiz_fail_feedback()}
									</p>
								{/if}
								<div class="flex flex-wrap items-center gap-2">
									<Button
										disabled={!canCheckAnswers}
										onclick={checkMiniQuiz}
										data-testid="mini-quiz-check"
									>
										{m.mini_quiz_check()}
									</Button>
									<Button variant="outline" onclick={skipMiniQuiz} data-testid="mini-quiz-skip">
										{m.mini_quiz_skip()}
									</Button>
								</div>
							{/if}
						</div>
					{/if}
				</Card.Content>
				<Card.Footer class="flex flex-wrap items-center justify-between gap-3">
					<Button
						variant="outline"
						disabled={!hasPrevious}
						onclick={() => go('previous')}
						data-testid="tutorial-previous"
					>
						← {m.tutorial_previous()}
					</Button>
					<div class="flex flex-wrap items-center gap-2">
						{#if hasNext && !nextUnlocked}
							<span class="text-xs text-muted-foreground" data-testid="mini-quiz-gating">
								{m.mini_quiz_locked_next()}
							</span>
						{/if}
						<Button
							disabled={!hasNext || !nextUnlocked}
							onclick={() => go('next')}
							data-testid="tutorial-next"
						>
							{m.tutorial_next()} →
						</Button>
					</div>
				</Card.Footer>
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
{/if}
