<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { ArrowLeft, ChevronRight, Trophy } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ReportFlag from '#lib/components/ReportFlag.svelte';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.ts';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import { Progress } from '#lib/components/ui/progress/index.ts';
	import CheckpointCard from '#lib/components/tutorial/CheckpointCard.svelte';
	import ChordRepresentation from '#lib/components/ChordRepresentation.svelte';
	import EnvelopeExplorer from '#lib/components/EnvelopeExplorer.svelte';
	import HearingRange from '#lib/components/HearingRange.svelte';
	import IntervalExplorer from '#lib/components/IntervalExplorer.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import NotePlayground from '#lib/components/tutorial/NotePlayground.svelte';
	import FrequencyNoteSlider from '#lib/components/notes/FrequencyNoteSlider.svelte';
	import PitchClassSlider from '#lib/components/notes/PitchClassSlider.svelte';
	import OctaveMatchSliders from '#lib/components/notes/OctaveMatchSliders.svelte';
	import KeyboardPlayground from '#lib/components/notes/KeyboardPlayground.svelte';
	import PianoRollPlayground from '#lib/components/notes/PianoRollPlayground.svelte';
	import MovableStaffNote from '#lib/components/notes/MovableStaffNote.svelte';
	import NoteFrequencyButtons from '#lib/components/notes/NoteFrequencyButtons.svelte';
	import NoteLengthSlider from '#lib/components/notes/NoteLengthSlider.svelte';
	import VolumeNuances from '#lib/components/notes/VolumeNuances.svelte';
	import RhythmDuration from '#lib/components/rhythm/RhythmDuration.svelte';
	import RhythmMeasure from '#lib/components/rhythm/RhythmMeasure.svelte';
	import RhythmMetronome from '#lib/components/rhythm/RhythmMetronome.svelte';
	import RhythmPattern from '#lib/components/rhythm/RhythmPattern.svelte';
	import RhythmTappingQuiz from '#lib/components/rhythm/RhythmTappingQuiz.svelte';
	import SynchronizedNoteRepresentations from '#lib/components/SynchronizedNoteRepresentations.svelte';
	import SoundLab from '#lib/components/SoundLab.svelte';
	import SoundProperties from '#lib/components/SoundProperties.svelte';
	import StringExperiment from '#lib/components/StringExperiment.svelte';
	import TutorialOscillator from '#lib/components/TutorialOscillator.svelte';
	import {
		contentCatalog,
		createReportContext,
		getEffectiveRepresentations,
		getNextSectionTutorialAfterTopic,
		getMiniQuizAnswers,
		getRepresentationCollectionProgress,
		getRepresentationCollectionResumeStep,
		getRepresentationCollections,
		getStepCheckpointQuestion,
		getTopic,
		getTutorialProgress,
		getTutorialResumeStep,
		getManipulationGateRequirement,
		isAnswerCorrect,
		isNotationNudgeVisible,
		isStepCheckpointRevealed,
		isStepGated,
		isTutorialStepComplete,
		normalizeRepresentation,
		noteFromId,
		parseChordSymbol,
		resolveNoteNaming,
		type MixedActivity,
		type NoteInfo,
		type NoteNaming,
		type RepresentationSpec,
		type SpelledNote,
		type CompleteStepOptions,
		type RepresentationCollection,
		type Topic
	} from '#lib/domain/index.ts';
	import {
		noteDisplayName,
		activityDescription,
		activityTitle,
		questionAnswerLabel,
		representationCollectionTitle,
		statementText,
		topicTitle,
		textBlockContent
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import { reportingContextStore } from '#lib/state/reporting-context.svelte.ts';

	let {
		topic,
		collection
	}: {
		topic?: Topic;
		collection?: RepresentationCollection;
	} = $props();

	let currentStepId = $state<string | null>(null);
	let initialized = $state(false);
	let finished = $state(false);
	let playedNotes = $state<string[]>([]);
	let interactions = $state<string[]>([]);
	let octaveMatch = $state<boolean | undefined>(undefined);
	let semitoneDistance = $state<number | undefined>(undefined);
	let selectedNoteId = $state<string | null>(null);
	let skipDialogOpen = $state(false);
	let nextHelpOpen = $state(false);
	let helpOpen = $state(false);

	const steps = $derived(
		collection
			? collection.lessons.map((lesson) => lesson.step)
			: (topic?.activity.tutorial.steps ?? [])
	);
	const currentLesson = $derived(
		collection && currentStepId
			? collection.lessons.find((lesson) => lesson.stepId === currentStepId)
			: undefined
	);
	const sourceTopic = $derived(
		collection && currentLesson ? getTopic(contentCatalog, currentLesson.topicId) : topic
	);
	const activity = $derived<MixedActivity | undefined>(
		collection ? sourceTopic?.activity : topic?.activity
	);
	const heading = $derived(
		collection ? representationCollectionTitle(collection) : activity ? activityTitle(activity) : ''
	);
	const description = $derived(
		collection ? m.collection_description() : activity ? activityDescription(activity) : ''
	);

	const scopeId = $derived(collection?.id ?? topic?.id ?? 'tutorial');
	const data = $derived(userDataStore.data);
	const progress = $derived(
		data && topic && !collection ? getTutorialProgress(data, topic.id) : undefined
	);
	const currentIndex = $derived(
		currentStepId ? steps.findIndex((step) => step.id === currentStepId) : -1
	);
	const currentStep = $derived(currentIndex >= 0 ? steps[currentIndex] : undefined);
	const stepState = $derived(
		currentStep && data
			? collection
				? currentLesson
					? getTutorialProgress(data, currentLesson.topicId)?.steps[currentStep.id]
					: undefined
				: progress?.steps[currentStep.id]
			: undefined
	);
	const stepPassed = $derived(stepState?.passed === true);
	const stepSkipped = $derived(stepState?.skipped === true);
	const stepComplete = $derived(isTutorialStepComplete(stepState));
	const checkpointQuestion = $derived(
		currentStep ? getStepCheckpointQuestion(currentStep) : undefined
	);
	const gateRequirement = $derived(
		currentStep
			? getManipulationGateRequirement(currentStep, {
					playedNotes,
					interactions,
					octaveMatch,
					semitoneDistance
				})
			: null
	);
	const gateMet = $derived(gateRequirement?.met === true);
	const answers = $derived.by((): Record<string, unknown> =>
		data && currentStep && !stepSkipped ? getMiniQuizAnswers(data, scopeId, currentStep.id) : {}
	);
	const checkpointAnswer = $derived(
		checkpointQuestion ? answers[checkpointQuestion.id] : undefined
	);
	const checkpointPassed = $derived(
		checkpointQuestion && checkpointAnswer !== undefined
			? isAnswerCorrect(checkpointQuestion, checkpointAnswer)
			: false
	);
	const checkpointRevealed = $derived(
		currentStep
			? isStepCheckpointRevealed(currentStep, playedNotes, stepState, interactions)
			: false
	);
	const ready = $derived(
		!currentStep
			? false
			: stepPassed || (!stepSkipped && gateMet && (!checkpointQuestion || checkpointPassed))
	);
	const hasPrevious = $derived(currentIndex > 0);
	const isLastStep = $derived(currentIndex === steps.length - 1);
	const naming: NoteNaming = $derived(resolveNoteNaming(data, getLocale()));
	const globalKeyboardNoteNames = $derived(data?.settings.keyboardNoteNames ?? true);
	const keyboardNoteNamesOverride = $derived(activity?.keyboardNoteNames ?? null);
	const hideStaff = $derived(data?.settings.hideStaff === true);
	const stepRepresentations = $derived(
		getEffectiveRepresentations(currentStep?.representations ?? ['keyboard'], {
			hideStaff,
			requiresNotation: activity?.requiresNotation ?? false
		})
	);
	const stepRepresentationSpec = $derived.by((): RepresentationSpec => {
		const options = currentStep?.representations ?? ['keyboard'];
		const fallback = options[0] ?? 'keyboard';
		return { default: fallback, allowed: [...options] };
	});
	const notationNudgeVisible = $derived(
		data && activity && stepRepresentations.includes('staff')
			? isNotationNudgeVisible(data, 'staff', activity.id)
			: false
	);

	const nextSectionTopic = $derived(
		finished && data && topic
			? getNextSectionTutorialAfterTopic(contentCatalog, data, topic.id)
			: undefined
	);

	const instructionText = $derived.by(() => {
		if (!currentStep) return '';
		if (stepComplete) {
			return stepSkipped ? m.tutorial_action_hint_skipped() : m.pilot_instruction_done();
		}
		if (!currentStep.checkpoint?.action) {
			return statementText(currentStep.instruction);
		}
		if (gateMet) return m.pilot_instruction_done();
		if (playedNotes.length === 0 && interactions.length === 0) {
			return statementText(currentStep.instruction);
		}
		const requirement = gateRequirement;
		if (requirement && !requirement.met) {
			if (requirement.kind === 'missing-note') {
				const note = noteFromId(requirement.noteId);
				return m.pilot_instruction_missing_required({
					note: note ? noteDisplayName(note, naming) : requirement.noteId
				});
			}
			if (requirement.kind === 'more-interactions') return m.pilot_instruction_interact();
			if (requirement.kind === 'more-distinct-notes') {
				const count = currentStep.checkpoint?.action?.minDistinctNotes ?? 2;
				return m.pilot_instruction_more_distinct_notes({ count });
			}
			if (requirement.kind === 'more-pitch-classes') return m.pilot_instruction_pitch_classes();
			if (requirement.kind === 'octave-match') return m.pilot_instruction_octave_match();
			if (requirement.kind === 'more-octaves') return m.pilot_instruction_more_octaves();
			if (requirement.kind === 'more-semitone-distance') {
				return m.pilot_instruction_more_distance();
			}
		}
		return m.pilot_instruction_more();
	});

	const actionHint = $derived.by(() => {
		if (!currentStep || finished) return '';
		if (stepSkipped) return m.tutorial_action_hint_skipped();
		if (stepPassed) return m.tutorial_action_hint_complete();
		if (!gateMet) return '';
		if (checkpointQuestion && !checkpointPassed) {
			return m.tutorial_action_hint_mini_quiz();
		}
		return m.tutorial_action_hint_ready();
	});

	const showSkip = $derived(
		!finished && currentStep !== undefined && isStepGated(currentStep) && !stepPassed
	);

	const representationCollections = $derived(getRepresentationCollections(contentCatalog));
	const helpRepresentation = $derived.by(() => {
		if (collection) return collection.representation;
		const lessonRepresentation = currentStep?.representationLessons?.[0]?.representation;
		if (lessonRepresentation) return normalizeRepresentation(lessonRepresentation);
		return stepRepresentations.find((representation) =>
			representationCollections.some((item) => item.representation === representation)
		);
	});
	const helpCollection = $derived(
		helpRepresentation
			? representationCollections.find((item) => item.representation === helpRepresentation)
			: undefined
	);
	const helpLink = $derived.by(() => {
		if (helpCollection) {
			return resolve('/topics/[topicId]/tutorial', { topicId: helpCollection.topicId });
		}
		if (topic) return resolve('/topics/[topicId]', { topicId: topic.id });
		return resolve('/');
	});
	const helpVisible = $derived.by(() => {
		if (finished || !currentStep) return false;
		if (helpCollection) {
			const progress = data
				? getRepresentationCollectionProgress(contentCatalog, data, helpCollection.id)
				: undefined;
			return progress?.done !== true;
		}
		return helpRepresentation !== undefined;
	});
	const helpTitle = $derived.by(() => {
		if (helpRepresentation === 'piano-roll') return m.tutorial_help_title_piano_roll();
		if (helpRepresentation === 'staff') return m.tutorial_help_title_staff();
		return m.tutorial_help_title();
	});
	const helpBody = $derived.by(() => {
		if (helpRepresentation === 'piano-roll') return m.tutorial_help_body_piano_roll();
		if (helpRepresentation === 'staff') return m.tutorial_help_body_staff();
		return m.tutorial_help_body();
	});

	const reportOwner = Symbol('tutorial-report');
	const reportContext = $derived.by(() => {
		const stepLabel = currentStep ? statementText(currentStep.title) || currentStep.id : undefined;
		return createReportContext({
			url: page.url.href,
			locale: getLocale(),
			topic: sourceTopic ? topicTitle(sourceTopic) : undefined,
			activity: heading || undefined,
			step: stepLabel,
			selectedAnswer:
				checkpointQuestion && checkpointAnswer !== undefined
					? questionAnswerLabel(checkpointQuestion, checkpointAnswer, { noteNaming: naming }) ||
						undefined
					: undefined
		});
	});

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

	$effect(() => {
		const targetTopic = topic;
		const targetCollection = collection;
		let cancelled = false;
		finished = false;
		initialized = false;
		currentStepId = null;
		playedNotes = [];
		interactions = [];
		octaveMatch = undefined;
		semitoneDistance = undefined;
		selectedNoteId = null;
		nextHelpOpen = false;
		helpOpen = false;
		void untrack(async () => {
			await userDataStore.init();
			if (cancelled) return;
			const loaded = userDataStore.data;
			const resume = targetCollection
				? loaded
					? getRepresentationCollectionResumeStep(contentCatalog, loaded, targetCollection.id)?.step
					: steps[0]
				: loaded && targetTopic
					? getTutorialResumeStep(targetTopic, loaded)
					: steps[0];
			if (!resume) {
				finished = true;
				initialized = true;
				return;
			}
			selectStep(resume.id);
			await visitStep(resume.id);
			if (cancelled) return;
			initialized = true;
		});
		return () => {
			cancelled = true;
		};
	});

	function selectStep(stepId: string) {
		currentStepId = stepId;
		playedNotes = [];
		interactions = [];
		octaveMatch = undefined;
		semitoneDistance = undefined;
		selectedNoteId = null;
		nextHelpOpen = false;
		helpOpen = false;
	}

	function handleNoteSelect(note: NoteInfo) {
		selectedNoteId = note.id;
		if (!playedNotes.includes(note.id)) {
			playedNotes = [...playedNotes, note.id];
		}
	}

	function handleInteraction(key: string) {
		if (!interactions.includes(key)) {
			interactions = [...interactions, key];
		}
	}

	function handleNotePlayed(noteId: string) {
		if (!playedNotes.includes(noteId)) {
			playedNotes = [...playedNotes, noteId];
		}
	}

	function handleKeyboardNotePlayed(noteId: string) {
		selectedNoteId = noteId;
		handleNotePlayed(noteId);
	}

	function handleOctaveMatchSelect(note: SpelledNote, reference: SpelledNote) {
		selectedNoteId = note.id;
		playedNotes = [reference.id, note.id];
		octaveMatch = note.pitchClass === reference.pitchClass && note.midi - reference.midi === 12;
	}

	function handleStaffNoteChange(note: SpelledNote, distance: number) {
		selectedNoteId = note.id;
		semitoneDistance = distance;
		if (!playedNotes.includes(note.id)) {
			playedNotes = [...playedNotes, note.id];
		}
	}

	function handleAnswer(questionId: string, answer: unknown) {
		if (!currentStep || stepComplete) return;
		void userDataStore.setMiniQuizAnswer(scopeId, currentStep.id, questionId, answer);
	}

	async function visitStep(stepId: string) {
		if (collection) {
			await userDataStore.visitRepresentationCollectionStep(collection.id, stepId);
		} else if (topic) {
			await userDataStore.visitTutorialStep(topic.id, stepId);
		}
	}

	async function completeStep(stepId: string, options: CompleteStepOptions) {
		if (collection) {
			await userDataStore.completeRepresentationCollectionStep(collection.id, stepId, options);
		} else if (topic) {
			await userDataStore.completeTutorialStep(topic.id, stepId, options);
		}
	}

	async function skipStep(stepId: string) {
		if (collection) {
			await userDataStore.skipRepresentationCollectionStep(collection.id, stepId);
		} else if (topic) {
			await userDataStore.skipTutorialStep(topic.id, stepId);
		}
	}

	function goPrevious() {
		if (!currentStep || !hasPrevious) return;
		const previous = steps[currentIndex - 1];
		if (previous) selectStep(previous.id);
	}

	async function goNext() {
		if (!currentStep || stepSkipped) return;
		if (stepPassed) {
			if (isLastStep) {
				finished = true;
				return;
			}
			const next = steps[currentIndex + 1];
			if (next) {
				selectStep(next.id);
				void visitStep(next.id);
			}
			return;
		}
		if (!ready) return;
		await completeStep(currentStep.id, {
			playedNotes,
			interactions,
			octaveMatch,
			semitoneDistance,
			answer: checkpointAnswer
		});
		if (isLastStep) {
			finished = true;
			return;
		}
		const next = steps[currentIndex + 1];
		if (next) {
			selectStep(next.id);
			await visitStep(next.id);
		}
	}

	async function confirmSkip() {
		if (!currentStep) return;
		skipDialogOpen = false;
		await skipStep(currentStep.id);
		if (isLastStep) {
			finished = true;
			return;
		}
		const next = steps[currentIndex + 1];
		if (next) {
			selectStep(next.id);
			await visitStep(next.id);
		}
	}
</script>

<svelte:head>
	<title>{heading} · {m.app_title()}</title>
</svelte:head>

<div
	class="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-5 pb-16"
	data-testid="tutorial"
	data-collection-id={collection?.id ?? undefined}
>
	{#if !initialized}
		<Card.Root>
			<Card.Content class="pt-6 text-sm text-muted-foreground">{m.loading()}</Card.Content>
		</Card.Root>
	{:else if finished}
		<div
			class="relative mx-auto max-w-xl overflow-hidden rounded-2xl border bg-card p-8 text-center shadow-sm"
			data-testid="success-screen"
		>
			<div
				class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-700"
				aria-hidden="true"
				data-testid="success-trophy"
			>
				<Trophy class="h-8 w-8" strokeWidth={1.8} aria-hidden="true" />
			</div>
			<h1 class="text-2xl font-semibold tracking-tight">{m.tutorial_success_title()}</h1>
			<p class="mt-2 text-sm text-muted-foreground">{m.tutorial_success_body()}</p>
			<div class="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
				<a
					href={collection
						? resolve('/topics/[topicId]', { topicId: collection.topicId })
						: resolve('/topics/[topicId]', { topicId: topic?.id ?? '' })}
					class={buttonVariants({ variant: 'outline' }) + ' no-underline'}
					data-testid="back-to-topic"
				>
					{collection ? m.back_to_topics() : m.tutorial_success_back()}
				</a>
				{#if nextSectionTopic}
					<a
						href={resolve('/topics/[topicId]/tutorial', { topicId: nextSectionTopic.id })}
						class={buttonVariants({ variant: 'default' }) + ' no-underline'}
						data-testid="next-section-tutorial"
					>
						{m.section_tutorial_next()}
					</a>
				{/if}
			</div>
		</div>
	{:else if currentStep}
		<header class="flex flex-col gap-3 border-b pb-5">
			<nav
				aria-label={m.nav_breadcrumb()}
				class="flex flex-wrap items-center gap-1 text-xs text-muted-foreground"
				data-testid="lesson-breadcrumb"
			>
				<a
					href={resolve('/')}
					class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
				>
					{m.nav_topics()}
				</a>
				<ChevronRight class="h-3.5 w-3.5" aria-hidden="true" />
				{#if collection}
					<span class="px-1 py-0.5 font-medium text-foreground">{heading}</span>
				{:else if topic}
					<a
						href={resolve('/topics/[topicId]', { topicId: topic.id })}
						class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
					>
						{topicTitle(topic)}
					</a>
					<ChevronRight class="h-3.5 w-3.5" aria-hidden="true" />
					<span class="px-1 py-0.5 font-medium text-foreground">{heading}</span>
				{/if}
			</nav>
			<div class="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
				<div class="min-w-0">
					<h1 class="min-w-0 text-2xl font-semibold tracking-tight sm:text-3xl">
						{heading}
					</h1>
					<p class="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
						{description}
					</p>
				</div>
				<div class="flex min-w-0 items-center gap-3 sm:w-72">
					<span
						class="shrink-0 text-xs font-medium tracking-wide whitespace-nowrap text-muted-foreground uppercase"
						data-testid="tutorial-step-counter"
					>
						{m.tutorial_step_of()}
						{currentIndex + 1} / {steps.length}
					</span>
					<Progress
						value={currentIndex + 1}
						max={steps.length}
						class="h-2 min-w-0 flex-1"
						aria-label={m.tutorial_progress_label()}
					/>
				</div>
			</div>
		</header>

		<div
			class="min-w-0 space-y-2"
			data-testid="tutorial-current-step"
			data-step-id={currentStep.id}
		>
			{#if statementText(currentStep.title)}
				<h2 class="text-lg font-semibold tracking-tight">{statementText(currentStep.title)}</h2>
			{/if}
			{#if statementText(currentStep.body)}
				<p class="text-sm leading-relaxed text-muted-foreground sm:text-base">
					{statementText(currentStep.body)}
				</p>
			{/if}
		</div>

		<NotationNudge visible={notationNudgeVisible} />

		<div class="flex justify-end">
			<ReportFlag {reportContext} prominent testId="tutorial-report-flag" />
		</div>

		<div
			class="min-w-0 rounded-2xl border bg-card p-4 shadow-sm"
			data-testid="representation-block"
		>
			<div class="mb-3 flex items-start justify-between gap-3">
				<p
					class={[
						'min-w-0 text-sm leading-snug',
						gateMet || stepComplete ? 'font-medium text-emerald-700' : 'text-foreground'
					]}
					data-testid="manipulation-instruction"
				>
					{instructionText}
				</p>
				{#if helpVisible}
					<Popover.Root bind:open={helpOpen}>
						<Popover.Trigger
							class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border bg-card text-sm font-semibold text-muted-foreground shadow-sm hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							aria-label={m.tutorial_help_label()}
							data-testid="help-button"
						>
							?
						</Popover.Trigger>
						<Popover.Content
							side="bottom"
							align="end"
							class="w-72 max-w-[calc(100vw-1rem)] p-4"
							data-testid="help-surface"
						>
							<div class="flex flex-col gap-2 text-sm leading-relaxed">
								<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
									{m.tutorial_help_label()}
								</p>
								<h3 class="text-base font-semibold">{helpTitle}</h3>
								<p>{helpBody}</p>
								{#if helpRepresentation === 'keyboard'}
									<p class="text-xs text-muted-foreground">{m.tutorial_help_frequency()}</p>
								{/if}
								<a
									href={helpLink}
									class={buttonVariants({ variant: 'outline', size: 'sm' }) +
										' mt-1 w-full no-underline'}
									data-testid="open-representation-topic"
								>
									{helpCollection ? m.tutorial_help_open_lesson() : m.tutorial_help_open_topic()}
								</a>
							</div>
						</Popover.Content>
					</Popover.Root>
				{/if}
			</div>

			{#each currentStep.blocks as block, index (`${currentStep.id}-${index}`)}
				<div
					class="min-w-0"
					data-testid="step-block"
					data-block-kind={block.kind}
					data-block-index={index}
				>
					{#if block.kind === 'note-playground'}
						<NotePlayground
							noteIds={block.notes}
							octave={block.octave ?? 4}
							representations={stepRepresentations}
							{naming}
							{globalKeyboardNoteNames}
							{keyboardNoteNamesOverride}
							allowKeyboardNoteNamesToggle
							selectedId={selectedNoteId}
							onselect={handleNoteSelect}
						/>
					{:else if block.kind === 'keyboard-playground'}
						<KeyboardPlayground
							startOctave={block.startOctave ?? 4}
							octaves={block.octaves ?? 2}
							showNoteNames={block.showNoteNames === true}
							selectedId={selectedNoteId}
							onplay={handleKeyboardNotePlayed}
						/>
					{:else if block.kind === 'piano-roll-playground'}
						<PianoRollPlayground
							startOctave={block.startOctave ?? 4}
							octaves={block.octaves ?? 2}
							showNoteNames={block.showNoteNames === true}
							selectedId={selectedNoteId}
							onplay={handleKeyboardNotePlayed}
						/>
					{:else if block.kind === 'movable-staff-note'}
						<MovableStaffNote
							initialNoteId={block.initialNoteId}
							onchange={handleStaffNoteChange}
						/>
					{:else if block.kind === 'pitch-class-slider'}
						<PitchClassSlider
							notes={block.notes}
							initialNoteId={block.initialNoteId}
							{naming}
							onplay={handleNotePlayed}
						/>
					{:else if block.kind === 'octave-match-sliders' || block.kind === 'octave-match-slider'}
						<OctaveMatchSliders
							notes={block.notes}
							selectableNotes={block.selectableNotes}
							referenceNoteId={block.referenceNoteId}
							initialNoteId={block.initialNoteId}
							onselect={handleOctaveMatchSelect}
						/>
					{:else if block.kind === 'rhythm-duration'}
						<RhythmDuration
							values={block.values}
							tempo={block.tempo}
							oninteract={() => handleInteraction(`block-${index}`)}
						/>
					{:else if block.kind === 'rhythm-metronome'}
						<RhythmMetronome
							tempo={block.tempo}
							minTempo={block.minTempo}
							maxTempo={block.maxTempo}
							beats={block.beats}
							oninteract={() => handleInteraction(`block-${index}`)}
						/>
					{:else if block.kind === 'rhythm-measure'}
						<RhythmMeasure
							timeSignature={block.timeSignature}
							tempo={block.tempo}
							values={block.values}
							allowedValues={block.allowedValues}
							oninteract={() => handleInteraction(`block-${index}`)}
						/>
					{:else if block.kind === 'rhythm-pattern'}
						<RhythmPattern
							values={block.values}
							tempo={block.tempo}
							notation={block.notation}
							editable={block.editable}
							palette={block.palette}
							showTempo={block.showTempo}
							oninteract={() => handleInteraction(`block-${index}`)}
						/>
					{:else if block.kind === 'rhythm-tapping'}
						<RhythmTappingQuiz
							tempo={block.tempo}
							tolerance={block.tolerance}
							attempts={block.attempts}
							metronome={block.metronome}
							mode="tutorial"
							testId="tutorial-rhythm-tapping"
							oninteract={() => handleInteraction(`block-${index}`)}
						/>
					{:else if block.kind === 'frequency-note-slider'}
						<FrequencyNoteSlider
							minFrequency={block.minFrequency}
							maxFrequency={block.maxFrequency}
							initialFrequency={block.initialFrequency}
							snapped={block.snapped}
							{naming}
						/>
					{:else if block.kind === 'note-frequency-buttons'}
						<NoteFrequencyButtons
							notes={block.notes}
							initialNoteId={block.initialNoteId}
							showHz={block.showHz}
							{naming}
						/>
					{:else if block.kind === 'note-length-slider'}
						<NoteLengthSlider
							minSeconds={block.minSeconds}
							maxSeconds={block.maxSeconds}
							initialSeconds={block.initialSeconds}
						/>
					{:else if block.kind === 'volume-nuances'}
						<VolumeNuances
							initialAmplitude={block.initialAmplitude}
							noteId={block.noteId}
							{naming}
						/>
					{:else if block.kind === 'text'}
						<p class="text-sm leading-relaxed">{textBlockContent(block)}</p>
					{:else if block.kind === 'oscillator'}
						<TutorialOscillator
							frequency={block.frequency}
							minFrequency={block.minFrequency}
							maxFrequency={block.maxFrequency}
						/>
					{:else if block.kind === 'note' && noteFromId(block.noteId)}
						<SynchronizedNoteRepresentations
							representations={stepRepresentations}
							notes={noteFromId(block.noteId) ? [noteFromId(block.noteId)!] : []}
							highlightId={selectedNoteId ?? block.noteId}
							selectable
							showNoteNames={!stepRepresentations.includes('staff')}
							noteNaming={naming}
							{globalKeyboardNoteNames}
							{keyboardNoteNamesOverride}
							allowKeyboardNoteNamesToggle
							onNoteSelect={handleNoteSelect}
						/>
					{:else if block.kind === 'chord' && parseChordSymbol(block.symbol ?? 'C')}
						<div class="flex flex-col gap-3" data-testid="synchronized-representations">
							{#each stepRepresentations as representation (representation)}
								<section
									class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
									data-representation={representation}
								>
									<ChordRepresentation
										{representation}
										chord={parseChordSymbol(block.symbol ?? 'C')!}
									/>
								</section>
							{/each}
						</div>
					{:else if block.kind === 'sound-lab'}
						<SoundLab
							mode={block.mode}
							frequencyA={block.frequencyA}
							frequencyB={block.frequencyB}
							preset={block.preset}
							views={block.views}
							oscillators={block.oscillators}
							representations={stepRepresentations}
							editable={false}
						/>
					{:else if block.kind === 'sound-properties'}
						<SoundProperties
							frequency={block.frequency}
							amplitude={block.amplitude}
							waveform={block.waveform}
							showControls={block.showControls !== false}
						/>
					{:else if block.kind === 'hearing-range'}
						<HearingRange frequency={block.frequency} />
					{:else if block.kind === 'string-experiment'}
						<StringExperiment
							fundamental={block.fundamental}
							stoppedFraction={block.stoppedFraction}
						/>
					{:else if block.kind === 'envelope'}
						<EnvelopeExplorer
							attack={block.attack}
							decay={block.decay}
							sustain={block.sustain}
							release={block.release}
							preset={block.preset}
							frequency={block.frequency}
							showControls={block.showControls !== false}
							allowPresets={block.showControls !== false}
							loop={block.loop === true}
						/>
					{:else if block.kind === 'interval'}
						<IntervalExplorer
							mode={block.mode ?? 'identify'}
							representations={stepRepresentationSpec}
							requiresNotation={activity?.requiresNotation ?? false}
							{hideStaff}
							activeRepresentations={stepRepresentations}
							initialNatureId={block.natureId}
							initialRootNoteId={block.rootNoteId}
							noteNaming={naming}
						/>
					{/if}
				</div>
			{/each}
		</div>

		{#if currentStep.tutorialLink}
			<a
				href={resolve('/topics/[topicId]/tutorial', { topicId: currentStep.tutorialLink.topicId })}
				class={buttonVariants({ variant: 'outline' }) + ' w-fit no-underline'}
				data-testid="tutorial-link"
				data-link-topic-id={currentStep.tutorialLink.topicId}
			>
				{statementText(currentStep.tutorialLink)}
			</a>
		{/if}

		{#if checkpointQuestion}
			<CheckpointCard
				question={checkpointQuestion}
				noteNaming={naming}
				{hideStaff}
				{globalKeyboardNoteNames}
				{keyboardNoteNamesOverride}
				answer={stepSkipped ? undefined : checkpointAnswer}
				revealed={checkpointRevealed}
				locked={stepComplete}
				passed={stepPassed}
				skipped={stepSkipped}
				onanswer={(answer) => handleAnswer(checkpointQuestion.id, answer)}
			/>
		{/if}

		<div class="space-y-2 border-t pt-4" data-testid="action-bar">
			{#if actionHint}
				<p
					class={[
						'ml-auto max-w-xl text-right text-xs',
						ready && !stepComplete
							? 'font-medium text-emerald-700'
							: stepComplete
								? 'text-muted-foreground'
								: 'text-amber-700'
					]}
					data-testid="gate-hint"
				>
					{actionHint}
				</p>
			{/if}
			<div class="flex flex-wrap items-center justify-between gap-3">
				<Button
					variant="outline"
					disabled={!hasPrevious}
					onclick={goPrevious}
					data-testid="tutorial-previous"
				>
					<ArrowLeft class="h-4 w-4" aria-hidden="true" />
					{m.tutorial_previous()}
				</Button>
				<div class="flex min-w-0 flex-wrap items-center justify-end gap-2">
					{#if showSkip}
						<Button
							variant="ghost"
							class="text-muted-foreground"
							onclick={() => (skipDialogOpen = true)}
							data-testid="skip-button"
						>
							{m.tutorial_skip()}
						</Button>
					{/if}
					{#if ready}
						<Button onclick={goNext} data-testid="tutorial-next">
							{m.tutorial_next()}
						</Button>
					{:else}
						<Popover.Root bind:open={nextHelpOpen}>
							<Popover.Trigger>
								{#snippet child({ props })}
									<span
										{...props}
										role="button"
										tabindex="0"
										aria-describedby="next-disabled-reason"
										aria-label={m.tutorial_next_disabled_reason()}
										class="relative inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
										data-testid="next-disabled-wrapper"
									>
										<Button disabled data-testid="tutorial-next">{m.tutorial_next()}</Button>
									</span>
								{/snippet}
							</Popover.Trigger>
							<Popover.Content
								id="next-disabled-reason"
								side="top"
								align="end"
								class="w-64 p-3 text-xs leading-relaxed"
								data-testid="next-disabled-popover"
							>
								{m.tutorial_next_disabled_reason()}
							</Popover.Content>
						</Popover.Root>
					{/if}
				</div>
			</div>
		</div>

		<AlertDialog.Root bind:open={skipDialogOpen}>
			<AlertDialog.Content data-testid="skip-dialog">
				<AlertDialog.Header>
					<AlertDialog.Title>
						{m.tutorial_skip_dialog_title({ step: currentIndex + 1 })}
					</AlertDialog.Title>
					<AlertDialog.Description>
						{m.tutorial_skip_dialog_description()}
					</AlertDialog.Description>
				</AlertDialog.Header>
				<AlertDialog.Footer>
					<AlertDialog.Cancel data-testid="cancel-skip">
						{m.tutorial_skip_cancel()}
					</AlertDialog.Cancel>
					<AlertDialog.Action
						class={buttonVariants({ variant: 'secondary' })}
						onclick={confirmSkip}
						data-testid="confirm-skip"
					>
						{m.tutorial_skip_confirm()}
					</AlertDialog.Action>
				</AlertDialog.Footer>
			</AlertDialog.Content>
		</AlertDialog.Root>
	{/if}
</div>
