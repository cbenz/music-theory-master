<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.ts';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import { Progress } from '#lib/components/ui/progress/index.ts';
	import MiniQuizCard from '#lib/components/tutorial/MiniQuizCard.svelte';
	import ChordRepresentation from '#lib/components/ChordRepresentation.svelte';
	import EnvelopeExplorer from '#lib/components/EnvelopeExplorer.svelte';
	import HearingRange from '#lib/components/HearingRange.svelte';
	import IntervalExplorer from '#lib/components/IntervalExplorer.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import NotePlayground from '#lib/components/tutorial/NotePlayground.svelte';
	import FrequencyNoteSlider from '#lib/components/notes/FrequencyNoteSlider.svelte';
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
		contentCatalogV2,
		evaluateV2MiniQuiz,
		getEffectiveRepresentations,
		getNextV2SectionTutorial,
		getV2RepresentationCollectionResumeStep,
		getV2Section,
		getV2Topic,
		getV2TutorialProgress,
		getV2TutorialResumeStep,
		isNotationNudgeVisible,
		isV2ManipulationGateMet,
		isV2MiniQuizRevealed,
		isV2TutorialStepComplete,
		noteFromId,
		parseChordSymbol,
		type MixedActivity,
		type NoteInfo,
		type NoteNaming,
		type RepresentationSpec,
		type V2CompleteStepOptions,
		type V2RepresentationCollection,
		type V2Topic
	} from '#lib/domain/index.ts';
	import {
		noteDisplayName,
		v2ActivityDescription,
		v2ActivityTitle,
		v2RepresentationCollectionTitle,
		v2StatementText,
		v2TopicTitle,
		textBlockContent
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	let {
		topic,
		collection
	}: {
		topic?: V2Topic;
		collection?: V2RepresentationCollection;
	} = $props();

	let currentStepId = $state<string | null>(null);
	let initialized = $state(false);
	let finished = $state(false);
	let playedNotes = $state<string[]>([]);
	let interactions = $state<string[]>([]);
	let selectedNoteId = $state<string | null>(null);
	let miniQuizAnswers = $state<Record<string, Record<string, string>>>({});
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
		collection && currentLesson ? getV2Topic(contentCatalogV2, currentLesson.topicId) : topic
	);
	const activity = $derived<MixedActivity | undefined>(
		collection ? sourceTopic?.activity : topic?.activity
	);
	const heading = $derived(
		collection
			? v2RepresentationCollectionTitle(collection)
			: activity
				? v2ActivityTitle(activity)
				: ''
	);
	const description = $derived(
		collection ? m.v2_collection_description() : activity ? v2ActivityDescription(activity) : ''
	);

	const storageKey = $derived(`mtm:v2-mini-quiz:${collection?.id ?? topic?.id ?? 'tutorial'}`);

	function readStoredAnswers(): Record<string, Record<string, string>> {
		if (typeof sessionStorage === 'undefined') return {};
		try {
			const raw = sessionStorage.getItem(storageKey);
			if (!raw) return {};
			const parsed = JSON.parse(raw) as unknown;
			return parsed && typeof parsed === 'object'
				? (parsed as Record<string, Record<string, string>>)
				: {};
		} catch {
			return {};
		}
	}

	function storeAnswers(value: Record<string, Record<string, string>>) {
		if (typeof sessionStorage === 'undefined') return;
		try {
			sessionStorage.setItem(storageKey, JSON.stringify(value));
		} catch {
			// Session storage is an optional convenience for locked mini-quiz review.
		}
	}

	const data = $derived(userDataStore.data);
	const progress = $derived(
		data && topic && !collection ? getV2TutorialProgress(data, topic.id) : undefined
	);
	const currentIndex = $derived(
		currentStepId ? steps.findIndex((step) => step.id === currentStepId) : -1
	);
	const currentStep = $derived(currentIndex >= 0 ? steps[currentIndex] : undefined);
	const stepState = $derived(
		currentStep && data
			? collection
				? currentLesson
					? getV2TutorialProgress(data, currentLesson.topicId)?.steps[currentStep.id]
					: undefined
				: progress?.steps[currentStep.id]
			: undefined
	);
	const stepComplete = $derived(isV2TutorialStepComplete(stepState));
	const stepPassed = $derived(stepState?.passed === true);
	const stepSkipped = $derived(stepState?.skipped === true);
	const gateMet = $derived(
		currentStep ? isV2ManipulationGateMet(currentStep, playedNotes, interactions) : false
	);
	const answers = $derived(currentStep ? (miniQuizAnswers[currentStep.id] ?? {}) : {});
	const miniQuizEvaluation = $derived(
		activity && currentStep?.miniQuiz
			? evaluateV2MiniQuiz(activity, currentStep, answers)
			: undefined
	);
	const miniQuizRevealed = $derived(
		currentStep ? isV2MiniQuizRevealed(currentStep, playedNotes, stepState, interactions) : false
	);
	const ready = $derived(
		!currentStep
			? false
			: stepComplete || (gateMet && (!currentStep.miniQuiz || miniQuizEvaluation?.passed === true))
	);
	const hasPrevious = $derived(currentIndex > 0);
	const isLastStep = $derived(currentIndex === steps.length - 1);
	const naming: NoteNaming = $derived(data?.settings.noteNaming ?? 'letters');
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
			? isNotationNudgeVisible(
					contentCatalog,
					data,
					'staff',
					activity.legacyActivityIds?.[0] ?? activity.id
				)
			: false
	);

	const nextSectionTopic = $derived.by(() => {
		if (!finished || !data || !topic) return undefined;
		let sectionId = topic.parentId;
		const visited: string[] = [];
		while (sectionId && !visited.includes(sectionId)) {
			visited.push(sectionId);
			const section = getV2Section(contentCatalogV2, sectionId);
			if (!section) return undefined;
			if (!section.parentId) {
				const next = getNextV2SectionTutorial(contentCatalogV2, data, section.id);
				return next && next.id !== topic.id ? next : undefined;
			}
			sectionId = section.parentId;
		}
		return undefined;
	});

	const instructionText = $derived.by(() => {
		if (!currentStep) return '';
		if (stepComplete) {
			return stepSkipped ? m.tutorial_action_hint_skipped() : m.v2_pilot_instruction_done();
		}
		if (!currentStep.manipulationGate) {
			return v2StatementText(currentStep.instruction);
		}
		if (gateMet) return m.v2_pilot_instruction_done();
		if (playedNotes.length === 0 && interactions.length === 0) {
			return v2StatementText(currentStep.instruction);
		}
		const gate = currentStep.manipulationGate;
		const distinct = new Set(playedNotes);
		const missing = (gate.requiredNotes ?? []).find((noteId) => !distinct.has(noteId));
		if (missing) {
			const note = noteFromId(missing);
			return m.v2_pilot_instruction_missing_required({
				note: note ? noteDisplayName(note, naming) : missing
			});
		}
		if (gate.minDistinctNotes !== undefined && distinct.size < gate.minDistinctNotes) {
			return m.v2_pilot_instruction_more();
		}
		if (gate.minInteractions !== undefined && new Set(interactions).size < gate.minInteractions) {
			return m.v2_pilot_instruction_interact();
		}
		return m.v2_pilot_instruction_more();
	});

	const actionHint = $derived.by(() => {
		if (!currentStep || finished) return '';
		if (stepComplete) {
			return stepSkipped ? m.tutorial_action_hint_skipped() : m.tutorial_action_hint_complete();
		}
		if (!gateMet) return '';
		if (currentStep.miniQuiz && miniQuizEvaluation?.passed !== true) {
			return m.tutorial_action_hint_mini_quiz();
		}
		return m.tutorial_action_hint_ready();
	});

	const showSkip = $derived(
		!finished &&
			currentStep !== undefined &&
			!stepComplete &&
			(currentStep.manipulationGate !== undefined || currentStep.miniQuiz !== undefined)
	);

	onMount(() => {
		let cancelled = false;
		void (async () => {
			miniQuizAnswers = readStoredAnswers();
			await userDataStore.init();
			if (cancelled) return;
			const loaded = userDataStore.data;
			const resume = collection
				? loaded
					? getV2RepresentationCollectionResumeStep(contentCatalogV2, loaded, collection.id)?.step
					: steps[0]
				: loaded && topic
					? getV2TutorialResumeStep(topic, loaded)
					: steps[0];
			if (!resume) {
				finished = true;
				initialized = true;
				return;
			}
			selectStep(resume.id);
			await visitStep(resume.id);
			initialized = true;
		})();
		return () => {
			cancelled = true;
		};
	});

	function selectStep(stepId: string) {
		currentStepId = stepId;
		playedNotes = [];
		interactions = [];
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

	function handleAnswer(questionId: string, optionId: string) {
		if (!currentStep || stepComplete) return;
		const stepId = currentStep.id;
		miniQuizAnswers = {
			...miniQuizAnswers,
			[stepId]: { ...(miniQuizAnswers[stepId] ?? {}), [questionId]: optionId }
		};
		storeAnswers(miniQuizAnswers);
	}

	async function visitStep(stepId: string) {
		if (collection) {
			await userDataStore.visitV2RepresentationCollectionStep(collection.id, stepId);
		} else if (topic) {
			await userDataStore.visitV2TutorialStep(topic.id, stepId);
		}
	}

	async function completeStep(stepId: string, options: V2CompleteStepOptions) {
		if (collection) {
			await userDataStore.completeV2RepresentationCollectionStep(collection.id, stepId, options);
		} else if (topic) {
			await userDataStore.completeV2TutorialStep(topic.id, stepId, options);
		}
	}

	async function skipStep(stepId: string) {
		if (collection) {
			await userDataStore.skipV2RepresentationCollectionStep(collection.id, stepId);
		} else if (topic) {
			await userDataStore.skipV2TutorialStep(topic.id, stepId);
		}
	}

	function goPrevious() {
		if (!currentStep || !hasPrevious) return;
		const previous = steps[currentIndex - 1];
		if (previous) selectStep(previous.id);
	}

	async function goNext() {
		if (!currentStep) return;
		if (stepComplete) {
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
			answers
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
	data-testid="tutorial-v2"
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
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.8"
					stroke-linecap="round"
					stroke-linejoin="round"
					class="h-8 w-8"
				>
					<path d="M8 21h8" />
					<path d="M12 17v4" />
					<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
					<path d="M7 6H4v1a4 4 0 0 0 4 4" />
					<path d="M17 6h3v1a4 4 0 0 1-4 4" />
				</svg>
			</div>
			<h1 class="text-2xl font-semibold tracking-tight">{m.tutorial_success_title()}</h1>
			<p class="mt-2 text-sm text-muted-foreground">{m.tutorial_success_body()}</p>
			<div class="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
				<a
					href={collection
						? resolve('/')
						: resolve('/topics/[topicId]', { topicId: topic?.id ?? '' })}
					class={buttonVariants({ variant: 'outline' }) + ' no-underline'}
					data-testid="back-to-topic"
				>
					{collection ? m.back_to_topics() : m.tutorial_success_back()}
				</a>
				{#if nextSectionTopic}
					<a
						href={resolve('/tutorials/[activityId]', { activityId: nextSectionTopic.id })}
						class={buttonVariants({ variant: 'default' }) + ' no-underline'}
						data-testid="next-section-tutorial"
					>
						{m.v2_section_tutorial_next()}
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
				<span aria-hidden="true">›</span>
				{#if collection}
					<span class="px-1 py-0.5 font-medium text-foreground">{heading}</span>
				{:else if topic}
					<a
						href={resolve('/topics/[topicId]', { topicId: topic.id })}
						class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
					>
						{v2TopicTitle(topic)}
					</a>
					<span aria-hidden="true">›</span>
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
			{#if v2StatementText(currentStep.title)}
				<h2 class="text-lg font-semibold tracking-tight">{v2StatementText(currentStep.title)}</h2>
			{/if}
			{#if v2StatementText(currentStep.body)}
				<p class="text-sm leading-relaxed text-muted-foreground sm:text-base">
					{v2StatementText(currentStep.body)}
				</p>
			{/if}
		</div>

		<NotationNudge visible={notationNudgeVisible} />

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
							<h3 class="text-base font-semibold">{m.tutorial_help_title()}</h3>
							<p>{m.tutorial_help_body()}</p>
							<p class="text-xs text-muted-foreground">{m.tutorial_help_frequency()}</p>
							<a
								href={collection
									? resolve('/')
									: resolve('/topics/[topicId]', { topicId: topic?.id ?? '' })}
								class={buttonVariants({ variant: 'outline', size: 'sm' }) +
									' mt-1 w-full no-underline'}
								data-testid="open-representation-topic"
							>
								{m.tutorial_help_open_topic()}
							</a>
						</div>
					</Popover.Content>
				</Popover.Root>
			</div>

			{#each currentStep.blocks as block, index (`${currentStep.id}-${index}`)}
				{#if block.kind === 'note-playground'}
					<NotePlayground
						noteIds={block.notes}
						octave={block.octave ?? 4}
						representations={stepRepresentations}
						{naming}
						selectedId={selectedNoteId}
						onselect={handleNoteSelect}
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
					<VolumeNuances initialAmplitude={block.initialAmplitude} noteId={block.noteId} {naming} />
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
						interactive
						showNoteNames={!stepRepresentations.includes('staff')}
						noteNaming={naming}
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
			{/each}
		</div>

		{#if currentStep.miniQuiz && activity}
			<MiniQuizCard
				{activity}
				step={currentStep}
				noteNaming={naming}
				{answers}
				revealed={miniQuizRevealed}
				locked={stepComplete}
				passed={stepPassed}
				skipped={stepSkipped}
				onanswer={handleAnswer}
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
					← {m.tutorial_previous()}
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
					{#if ready || stepComplete}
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
										aria-describedby="v2-next-disabled-reason"
										aria-label={m.tutorial_next_disabled_reason()}
										class="relative inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
										data-testid="next-disabled-wrapper"
									>
										<Button disabled data-testid="tutorial-next">{m.tutorial_next()}</Button>
									</span>
								{/snippet}
							</Popover.Trigger>
							<Popover.Content
								id="v2-next-disabled-reason"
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
