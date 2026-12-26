<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { page } from '$app/state';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import QuestionCard from '#lib/components/QuestionCard.svelte';
	import ReportFlag from '#lib/components/ReportFlag.svelte';
	import { answerFeedbackTextClass } from '#lib/components/answer-button-tone.ts';
	import FavoriteToggle from '#lib/components/catalog/FavoriteToggle.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import * as NativeSelect from '#lib/components/ui/native-select/index.ts';
	import {
		CANONICAL_REPRESENTATIONS,
		CHORD_ROOTS,
		CHORD_TYPE_IDS,
		DURATION_MODIFIERS,
		INTERVAL_NATURES,
		NOTE_NAMES,
		CustomQuizValidationError,
		PERCEPTIONS,
		PRODUCTIONS,
		QUESTION_FORMATS,
		RHYTHM_NOTE_VALUES,
		canAdvanceQuiz,
		createDefaultUserData,
		createCustomQuizSession,
		createReportContext,
		customQuizConfigEquals,
		customQuizIdFor,
		defaultCustomQuizConfig,
		getActiveQuizSession,
		getCurrentQuestion,
		getQuestionState,
		getQuizSessionResults,
		getQuizSessionScore,
		getStarredCustomQuiz,
		goToNextQuestion,
		intervalNatureId,
		goToPreviousQuestion,
		isCustomQuizStarred,
		randomSeed,
		resolveNoteNaming,
		submitQuizAnswer,
		useHint,
		validateCustomQuizConfig,
		type CustomQuizConfig,
		type CustomQuizValidationIssue,
		type GeneratorKind,
		type GeneratorSpec,
		type Question,
		type QuizDifficultyOption,
		type QuizSession,
		type UserData
	} from '#lib/domain/index.ts';
	import {
		chordInversionLabel,
		chordTypeLabel,
		formatScoreOn10,
		intervalNatureLabel,
		messageTextWith,
		perceptionLabel,
		productionLabel,
		questionAnswerLabel,
		questionFormatLabel,
		questionText,
		questionTypeLabel,
		rhythmValueLabel
	} from '#lib/i18n/labels.ts';
	import {
		customQuizAccidentalLabel,
		customQuizClassificationSummary,
		customQuizDifficultyLabel,
		customQuizGeneratorSummary,
		customQuizModifierLabel,
		customQuizQualityLabel,
		customQuizRepresentationsSummary,
		customQuizTitle
	} from '#lib/i18n/custom-quiz-labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import { reportingContextStore } from '#lib/state/reporting-context.svelte.ts';
	import { formatDateTime } from '#lib/utils.ts';

	let { data }: { data?: UserData } = $props();

	const resolvedData = $derived(data ?? userDataStore.data ?? createDefaultUserData('en'));
	const hideStaff = $derived(resolvedData.settings.hideStaff === true);
	const globalKeyboardNoteNames = $derived(resolvedData.settings.keyboardNoteNames ?? true);
	const noteNaming = $derived(resolveNoteNaming(userDataStore.data ?? resolvedData, getLocale()));

	let initialized = $state(false);
	let view = $state<'builder' | 'preparation' | 'session'>('builder');
	let config = $state<CustomQuizConfig>(cloneConfig(defaultCustomQuizConfig()));
	let editingStarredId = $state<string | null>(null);
	let editingOriginal = $state<CustomQuizConfig | null>(null);
	let selectedStarredId = $state<string | null>(null);
	let session = $state<QuizSession | null>(null);
	let hintOpen = $state(false);
	let validationIssues = $state<CustomQuizValidationIssue[]>([]);

	const generatorKinds: GeneratorKind[] = ['note', 'interval', 'chord', 'duration', 'frequency'];
	const qualityOptions = ['perfect', 'major', 'minor', 'augmented', 'diminished'] as const;
	const accidentalOptions = [0, 1, -1, 2, -2] as const;
	const octaveOptions = [2, 3, 4, 5, 6] as const;
	const intervalNumberOptions = [1, 2, 3, 4, 5, 6, 7, 8] as const;
	const inversionOptions = [0, 1, 2, 3] as const;
	const intervalRootOptions = NOTE_NAMES.map((name) => `${name}4`);
	const intervalNatureOptions = INTERVAL_NATURES.map((nature) => ({
		nature,
		id: intervalNatureId(nature)
	}));
	const displayedConfig = $derived(
		view === 'session' && session?.customConfig ? session.customConfig : config
	);
	const starredActive = $derived(isCustomQuizStarred(resolvedData, displayedConfig));
	const selectedStarredQuiz = $derived(
		selectedStarredId ? getStarredCustomQuiz(resolvedData, selectedStarredId) : undefined
	);
	const currentQuestion = $derived(session ? getCurrentQuestion(session) : undefined);
	const currentState = $derived(session ? getQuestionState(session) : undefined);
	const canAdvance = $derived(session ? canAdvanceQuiz(session) : false);
	const score = $derived(session ? getQuizSessionScore(session) : null);
	const results = $derived(session && session.completed ? getQuizSessionResults(session) : []);
	const isLastQuestion = $derived(
		session ? session.currentIndex >= session.questions.length - 1 : false
	);

	const reportOwner = Symbol('custom-quiz-report');
	const reportContext = $derived.by(() =>
		createReportContext({
			url: page.url.href,
			locale: getLocale(),
			topic: view === 'builder' ? m.custom_quiz_builder_title() : customQuizTitle(displayedConfig),
			activity: view === 'preparation' ? m.custom_quiz_preparation_title() : m.activity_kind_quiz(),
			question: currentQuestion ? questionText(currentQuestion) : undefined,
			selectedAnswer:
				currentQuestion && currentState && currentState.answer !== undefined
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

	function cloneConfig(value: CustomQuizConfig): CustomQuizConfig {
		return JSON.parse(JSON.stringify(value)) as CustomQuizConfig;
	}

	onMount(() => {
		let cancelled = false;
		void (async () => {
			await userDataStore.init();
			if (cancelled) return;
			const stored = userDataStore.data ?? resolvedData;
			const requestedId = pageQuizId();
			const active = getActiveQuizSession(stored);
			const activeCustom =
				active &&
				active.scope === 'custom' &&
				active.customConfig &&
				!active.customConfig.sourceTopicId &&
				!active.completed
					? active
					: null;

			if (requestedId && getStarredCustomQuiz(stored, requestedId)) {
				const favorite = getStarredCustomQuiz(stored, requestedId);
				if (favorite) {
					if (activeCustom && activeCustom.customQuizId === requestedId) {
						session = activeCustom;
						config = cloneConfig(activeCustom.customConfig ?? favorite.config);
						view = 'session';
					} else {
						selectedStarredId = requestedId;
						config = cloneConfig(favorite.config);
						view = 'preparation';
					}
				}
			} else if (activeCustom && activeCustom.customConfig) {
				session = activeCustom;
				config = cloneConfig(activeCustom.customConfig);
				view = 'session';
			}
			initialized = true;
		})();
		return () => {
			cancelled = true;
		};
	});

	function pageQuizId(): string | null {
		try {
			return page.url.searchParams.get('quiz');
		} catch {
			return null;
		}
	}

	async function setConfig(next: CustomQuizConfig) {
		const previous = config;
		config = next;
		validationIssues = [];
		if (customQuizConfigEquals(next, previous)) return;
		const previousId = customQuizIdFor(previous);
		if (isCustomQuizStarred(resolvedData, previous)) {
			await userDataStore.modifyStarredCustomQuiz(previousId, next);
			if (editingStarredId === previousId) {
				editingStarredId = null;
				editingOriginal = null;
			}
		}
	}

	function updateConfig(mutator: (draft: CustomQuizConfig) => void) {
		const next = cloneConfig(config);
		mutator(next);
		void setConfig(next);
	}

	function toggleGenerator(kind: GeneratorKind) {
		updateConfig((draft) => {
			const existing = draft.generators.find((generator) => generator.kind === kind);
			if (existing) {
				draft.generators = draft.generators.filter((generator) => generator.kind !== kind);
			} else {
				draft.generators = [...draft.generators, { kind }];
			}
		});
	}

	function generatorOf(kind: GeneratorKind): GeneratorSpec | undefined {
		return config.generators.find((generator) => generator.kind === kind);
	}

	function updateGeneratorConstraints(
		kind: GeneratorKind,
		updater: (constraints: Record<string, unknown>) => Record<string, unknown>
	) {
		updateConfig((draft) => {
			draft.generators = draft.generators.map((generator) => {
				if (generator.kind !== kind) return generator;
				const current = generator.constraints
					? { ...(generator.constraints as Record<string, unknown>) }
					: {};
				const constraints = updater(current);
				const cleaned = Object.fromEntries(
					Object.entries(constraints).filter(([, value]) => value !== undefined)
				);
				return Object.keys(cleaned).length > 0 ? { kind, constraints: cleaned } : { kind };
			});
		});
	}

	function constraintValues(
		kind: GeneratorKind,
		field: string,
		fallback: unknown[] = []
	): unknown[] {
		const constraints = generatorOf(kind)?.constraints as Record<string, unknown> | undefined;
		const value = constraints?.[field];
		return Array.isArray(value) ? value : fallback;
	}

	function isConstraintSelected(
		kind: GeneratorKind,
		field: string,
		value: unknown,
		fallback: unknown[] = []
	): boolean {
		return constraintValues(kind, field, fallback).some((entry) => entry === value);
	}

	function toggleListConstraint(
		kind: GeneratorKind,
		field: string,
		value: unknown,
		currentValues: unknown[],
		emptyAsUndefined: boolean
	) {
		updateGeneratorConstraints(kind, (constraints) => {
			const values = currentValues.some((entry) => entry === value)
				? currentValues.filter((entry) => entry !== value)
				: [...currentValues, value];
			if (values.length === 0 && emptyAsUndefined) {
				delete constraints[field];
			} else {
				constraints[field] = values;
			}
			return constraints;
		});
	}

	function frequencyBound(bound: 'minHz' | 'maxHz'): string {
		const constraints = generatorOf('frequency')?.constraints as
			Record<string, unknown> | undefined;
		const value = constraints?.[bound];
		return typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
	}

	function setFrequencyBound(bound: 'minHz' | 'maxHz', raw: string) {
		updateGeneratorConstraints('frequency', (constraints) => {
			if (raw.trim() === '') {
				delete constraints[bound];
			} else {
				constraints[bound] = Number(raw);
			}
			return constraints;
		});
	}

	function constraintText(kind: GeneratorKind, field: string): string {
		return constraintValues(kind, field).join(', ');
	}

	function setStringListConstraint(kind: GeneratorKind, field: string, raw: string) {
		const values = raw
			.split(',')
			.map((value) => value.trim())
			.filter((value) => value.length > 0);
		updateGeneratorConstraints(kind, (constraints) => {
			if (values.length === 0) delete constraints[field];
			else constraints[field] = values;
			return constraints;
		});
	}

	function setNumberListConstraint(kind: GeneratorKind, field: string, raw: string) {
		const values = raw
			.split(',')
			.map((value) => Number(value.trim()))
			.filter((value) => Number.isFinite(value));
		updateGeneratorConstraints(kind, (constraints) => {
			if (values.length === 0) delete constraints[field];
			else constraints[field] = values;
			return constraints;
		});
	}

	function setFrequencyNumber(bound: 'stepHz', raw: string) {
		updateGeneratorConstraints('frequency', (constraints) => {
			if (raw.trim() === '') delete constraints[bound];
			else constraints[bound] = Number(raw);
			return constraints;
		});
	}

	function frequencyNumber(field: 'stepHz'): string {
		const constraints = generatorOf('frequency')?.constraints as
			Record<string, unknown> | undefined;
		const value = constraints?.[field];
		return typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
	}

	function isAxisSelected(axis: 'perception' | 'production' | 'format', value: string): boolean {
		return (config.classification?.[axis] as string[] | undefined)?.includes(value) ?? false;
	}

	function toggleClassification(axis: 'perception' | 'production' | 'format', value: string) {
		updateConfig((draft) => {
			const classification = { ...(draft.classification ?? {}) };
			const current = (classification[axis] as string[] | undefined) ?? [];
			const nextValues = current.includes(value)
				? current.filter((entry) => entry !== value)
				: [...current, value];
			if (nextValues.length > 0) {
				(classification as Record<string, string[]>)[axis] = nextValues;
			} else {
				delete (classification as Record<string, string[]>)[axis];
			}
			if (Object.keys(classification).length > 0) {
				draft.classification = classification;
			} else {
				delete draft.classification;
			}
		});
	}

	function toggleRepresentation(representation: CustomQuizConfig['representations'][number]) {
		updateConfig((draft) => {
			const current = draft.representations;
			draft.representations = current.includes(representation)
				? current.filter((entry) => entry !== representation)
				: [...current, representation];
		});
	}

	function isRepresentationSelected(
		representation: CustomQuizConfig['representations'][number]
	): boolean {
		return config.representations.includes(representation);
	}

	function errorText(issue: CustomQuizValidationIssue): string {
		switch (issue.code) {
			case 'invalid-custom-length':
				return m.custom_quiz_error_length();
			case 'invalid-custom-representations':
				return m.custom_quiz_error_representation();
			case 'insufficient-custom-pool':
				return m.quiz_pool_insufficient({
					requested: issue.requested ?? config.length,
					available: issue.available ?? 0
				});
			case 'empty-constraint-list':
			case 'empty-generator-subset':
			case 'invalid-custom-generators':
			case 'invalid-generator-kind':
			case 'invalid-generator-constraints':
			case 'invalid-note-letter':
			case 'invalid-accidental':
			case 'invalid-octave':
			case 'invalid-interval-root':
			case 'invalid-interval-nature':
			case 'invalid-interval-quality':
			case 'invalid-interval-number':
			case 'invalid-chord-root':
			case 'invalid-chord-type':
			case 'invalid-chord-inversion':
			case 'invalid-rhythm-value':
			case 'invalid-duration-modifier':
			case 'invalid-tempo':
			case 'invalid-frequency-note':
			case 'invalid-frequency-range':
			case 'invalid-frequency-step':
				return m.custom_quiz_error_generator();
			case 'incompatible-custom-quiz':
			case 'incoherent-classification':
			case 'incompatible-answer-control-representation':
			case 'invalid-representation-combination':
			case 'invalid-custom-classification':
				return m.custom_quiz_error_incompatible();
			default:
				return m.custom_quiz_error_generic();
		}
	}

	const validationMessages = $derived([
		...new Set(validationIssues.map((issue) => errorText(issue)))
	]);

	const difficultyOptions: QuizDifficultyOption[] = ['all', 'easy', 'medium', 'hard'];

	function validateAndReport(candidate: CustomQuizConfig): CustomQuizValidationIssue[] {
		const issues = validateCustomQuizConfig(candidate);
		validationIssues = issues;
		return issues;
	}

	async function startSession(targetConfig: CustomQuizConfig) {
		if (validateAndReport(targetConfig).length > 0) return;
		try {
			const currentData = userDataStore.data ?? resolvedData;
			const nextSession = createCustomQuizSession(targetConfig, currentData, {
				seed: randomSeed(),
				now: new Date().toISOString()
			});
			session = nextSession;
			config = cloneConfig(nextSession.customConfig ?? targetConfig);
			view = 'session';
			hintOpen = false;
			await userDataStore.setActiveQuizSession(nextSession);
		} catch (error) {
			if (error instanceof CustomQuizValidationError) {
				validationIssues = error.issues;
				return;
			}
			throw error;
		}
	}

	async function handleStarToggle() {
		const targetConfig =
			view === 'session' && session?.customConfig ? session.customConfig : config;
		if (isCustomQuizStarred(resolvedData, targetConfig)) {
			const id = customQuizIdFor(targetConfig);
			await userDataStore.unstarCustomQuiz(id);
			if (editingStarredId === id) {
				editingStarredId = null;
				editingOriginal = null;
			}
			if (view === 'preparation') {
				selectedStarredId = null;
				view = 'builder';
			}
			return;
		}
		if (validateAndReport(targetConfig).length > 0) return;
		try {
			await userDataStore.starCustomQuiz(targetConfig);
		} catch (error) {
			if (error instanceof CustomQuizValidationError) {
				validationIssues = error.issues;
				return;
			}
			throw error;
		}
	}

	function editSelected() {
		if (!selectedStarredQuiz) return;
		config = cloneConfig(selectedStarredQuiz.config);
		editingStarredId = selectedStarredQuiz.id;
		editingOriginal = cloneConfig(selectedStarredQuiz.config);
		selectedStarredId = null;
		validationIssues = [];
		view = 'builder';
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

	function previous() {
		if (!session) return;
		const nextSession = goToPreviousQuestion(session);
		session = nextSession;
		hintOpen = false;
		void userDataStore.setActiveQuizSession(nextSession);
	}

	async function next() {
		if (!session) return;
		const nextSession = goToNextQuestion(session);
		session = nextSession;
		hintOpen = false;
		if (nextSession.completed) {
			await userDataStore.recordCustomQuizSession(nextSession);
			await userDataStore.clearActiveQuizSession();
		} else {
			await userDataStore.setActiveQuizSession(nextSession);
		}
	}

	function gateHint(): string {
		if (!currentState) return '';
		const first = currentState.firstEvaluation;
		const isCorrect = first?.correct === true;
		const isIncorrect = first?.correct === false;
		const kind = currentQuestion ? currentQuestion.expectedAnswer.type : 'choice';
		if (isCorrect) return isLastQuestion ? m.quiz_gate_finish() : m.quiz_gate_next();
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

	function backAfterResult() {
		if (!session) return;
		const sessionConfig = session.customConfig;
		if (sessionConfig && isCustomQuizStarred(resolvedData, sessionConfig)) {
			selectedStarredId = customQuizIdFor(sessionConfig);
			view = 'preparation';
		} else {
			view = 'builder';
		}
		session = null;
		hintOpen = false;
	}

	async function replay() {
		if (!session) return;
		const targetConfig = session.customConfig ?? config;
		session = null;
		await startSession(targetConfig);
	}
</script>

{#if !initialized}
	<Card.Root data-testid="custom-quiz-loading">
		<Card.Content class="pt-6 text-sm text-muted-foreground">{m.loading()}</Card.Content>
	</Card.Root>
{:else}
	<div class="mx-auto flex w-full max-w-2xl flex-col gap-5" data-testid="custom-quiz">
		<header class="flex items-start justify-between gap-3">
			<div class="flex min-w-0 flex-col gap-1">
				<p class="text-sm font-medium tracking-wide text-muted-foreground uppercase">
					{m.nav_custom_quiz()}
				</p>
				<h1 class="text-3xl font-semibold tracking-tight" data-testid="custom-quiz-heading">
					{#if view === 'builder'}
						{m.custom_quiz_builder_title()}
					{:else if view === 'preparation' && selectedStarredQuiz}
						{customQuizTitle(selectedStarredQuiz.config)}
					{:else}
						{customQuizTitle(displayedConfig)}
					{/if}
				</h1>
			</div>
			<FavoriteToggle
				active={starredActive}
				label={starredActive ? m.custom_quiz_unstar() : m.custom_quiz_star()}
				testId="custom-quiz-star"
				onToggle={() => void handleStarToggle()}
				class="mt-1"
			/>
		</header>

		{#if validationMessages.length > 0}
			<div
				class="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
				role="alert"
				data-testid="custom-quiz-validation-errors"
			>
				<p class="font-semibold">{m.custom_quiz_validation_title()}</p>
				<ul class="mt-1 list-disc space-y-1 pl-5">
					{#each validationMessages as message, index (index)}
						<li data-testid="custom-quiz-error">{message}</li>
					{/each}
				</ul>
			</div>
		{/if}

		{#if view === 'builder'}
			<p class="text-sm leading-relaxed text-muted-foreground">
				{m.custom_quiz_builder_description()}
			</p>
			<Card.Root data-testid="custom-quiz-builder">
				<Card.Content class="flex flex-col gap-5 pt-6">
					<label class="flex flex-col gap-1.5 text-sm font-medium">
						{m.custom_quiz_title_label()}
						<Input
							type="text"
							value={config.title ?? ''}
							placeholder={m.custom_quiz_title_placeholder()}
							oninput={(event: Event & { currentTarget: HTMLInputElement }) => {
								const title = event.currentTarget.value;
								updateConfig((draft) => {
									if (title.trim() === '') delete draft.title;
									else draft.title = title;
								});
							}}
							data-testid="custom-quiz-title"
						/>
					</label>

					<section class="flex flex-col gap-2">
						<h2 class="text-base font-semibold">{m.custom_quiz_section_generators()}</h2>
						<div class="flex flex-wrap gap-2" role="group">
							{#each generatorKinds as kind (kind)}
								<Button
									variant={generatorOf(kind) ? 'default' : 'outline'}
									size="sm"
									aria-pressed={Boolean(generatorOf(kind))}
									onclick={() => toggleGenerator(kind)}
									data-testid={`custom-quiz-generator-${kind}`}
								>
									{messageTextWith(`question_object_${kind}`) ?? kind}
								</Button>
							{/each}
						</div>

						{#if generatorOf('note')}
							<div class="flex flex-col gap-1.5 rounded-lg border p-3 text-sm">
								<span class="font-medium">{m.custom_quiz_constraint_note_accidentals()}</span>
								<div class="flex flex-wrap gap-2">
									{#each accidentalOptions as accidental (accidental)}
										<Button
											variant={isConstraintSelected('note', 'accidentals', accidental, [0])
												? 'default'
												: 'outline'}
											size="sm"
											aria-pressed={isConstraintSelected('note', 'accidentals', accidental, [0])}
											onclick={() =>
												toggleListConstraint(
													'note',
													'accidentals',
													accidental,
													constraintValues('note', 'accidentals', [0]),
													false
												)}
											data-testid={`custom-quiz-note-accidental-${accidental}`}
										>
											{customQuizAccidentalLabel(accidental)}
										</Button>
									{/each}
								</div>
								<span class="font-medium">{m.custom_quiz_constraint_note_letters()}</span>
								<span class="text-xs text-muted-foreground">
									{m.custom_quiz_all_unless_selected()}
								</span>
								<div class="flex flex-wrap gap-2">
									{#each NOTE_NAMES as letter (letter)}
										<Button
											variant={isConstraintSelected('note', 'letters', letter)
												? 'default'
												: 'outline'}
											size="sm"
											aria-pressed={isConstraintSelected('note', 'letters', letter)}
											onclick={() =>
												toggleListConstraint(
													'note',
													'letters',
													letter,
													constraintValues('note', 'letters'),
													true
												)}
											data-testid={`custom-quiz-note-letter-${letter}`}
										>
											{letter}
										</Button>
									{/each}
								</div>
								<span class="font-medium">{m.custom_quiz_constraint_note_octaves()}</span>
								<span class="text-xs text-muted-foreground">
									{m.custom_quiz_all_unless_selected()}
								</span>
								<div class="flex flex-wrap gap-2">
									{#each octaveOptions as octave (octave)}
										<Button
											variant={isConstraintSelected('note', 'octaves', octave)
												? 'default'
												: 'outline'}
											size="sm"
											aria-pressed={isConstraintSelected('note', 'octaves', octave)}
											onclick={() =>
												toggleListConstraint(
													'note',
													'octaves',
													octave,
													constraintValues('note', 'octaves'),
													true
												)}
											data-testid={`custom-quiz-note-octave-${octave}`}
										>
											{octave}
										</Button>
									{/each}
								</div>
							</div>
						{/if}

						{#if generatorOf('interval')}
							<div class="flex flex-col gap-1.5 rounded-lg border p-3 text-sm">
								<span class="font-medium">{m.custom_quiz_constraint_interval_qualities()}</span>
								<span class="text-xs text-muted-foreground">
									{m.custom_quiz_all_unless_selected()}
								</span>
								<div class="flex flex-wrap gap-2">
									{#each qualityOptions as quality (quality)}
										<Button
											variant={isConstraintSelected('interval', 'qualities', quality)
												? 'default'
												: 'outline'}
											size="sm"
											aria-pressed={isConstraintSelected('interval', 'qualities', quality)}
											onclick={() =>
												toggleListConstraint(
													'interval',
													'qualities',
													quality,
													constraintValues('interval', 'qualities'),
													true
												)}
											data-testid={`custom-quiz-interval-quality-${quality}`}
										>
											{customQuizQualityLabel(quality)}
										</Button>
									{/each}
								</div>
								<span class="font-medium">{m.custom_quiz_constraint_interval_roots()}</span>
								<span class="text-xs text-muted-foreground">
									{m.custom_quiz_all_unless_selected()}
								</span>
								<div class="flex flex-wrap gap-2">
									{#each intervalRootOptions as root (root)}
										<Button
											variant={isConstraintSelected('interval', 'roots', root)
												? 'default'
												: 'outline'}
											size="sm"
											aria-pressed={isConstraintSelected('interval', 'roots', root)}
											onclick={() =>
												toggleListConstraint(
													'interval',
													'roots',
													root,
													constraintValues('interval', 'roots'),
													true
												)}
											data-testid={`custom-quiz-interval-root-${root}`}
										>
											{root}
										</Button>
									{/each}
								</div>
								<span class="font-medium">{m.custom_quiz_constraint_interval_natures()}</span>
								<span class="text-xs text-muted-foreground">
									{m.custom_quiz_all_unless_selected()}
								</span>
								<div class="flex flex-wrap gap-2">
									{#each intervalNatureOptions as option (option.id)}
										<Button
											variant={isConstraintSelected('interval', 'natures', option.id)
												? 'default'
												: 'outline'}
											size="sm"
											aria-pressed={isConstraintSelected('interval', 'natures', option.id)}
											onclick={() =>
												toggleListConstraint(
													'interval',
													'natures',
													option.id,
													constraintValues('interval', 'natures'),
													true
												)}
											data-testid={`custom-quiz-interval-nature-${option.id}`}
										>
											{intervalNatureLabel(option.nature)}
										</Button>
									{/each}
								</div>
								<span class="font-medium">{m.custom_quiz_constraint_interval_numbers()}</span>
								<span class="text-xs text-muted-foreground">
									{m.custom_quiz_all_unless_selected()}
								</span>
								<div class="flex flex-wrap gap-2">
									{#each intervalNumberOptions as number (number)}
										<Button
											variant={isConstraintSelected('interval', 'numbers', number)
												? 'default'
												: 'outline'}
											size="sm"
											aria-pressed={isConstraintSelected('interval', 'numbers', number)}
											onclick={() =>
												toggleListConstraint(
													'interval',
													'numbers',
													number,
													constraintValues('interval', 'numbers'),
													true
												)}
											data-testid={`custom-quiz-interval-number-${number}`}
										>
											{number}
										</Button>
									{/each}
								</div>
							</div>
						{/if}

						{#if generatorOf('chord')}
							<div class="flex flex-col gap-1.5 rounded-lg border p-3 text-sm">
								<span class="font-medium">{m.custom_quiz_constraint_chord_roots()}</span>
								<span class="text-xs text-muted-foreground">
									{m.custom_quiz_all_unless_selected()}
								</span>
								<div class="flex flex-wrap gap-2">
									{#each CHORD_ROOTS as root (root)}
										<Button
											variant={isConstraintSelected('chord', 'roots', root) ? 'default' : 'outline'}
											size="sm"
											aria-pressed={isConstraintSelected('chord', 'roots', root)}
											onclick={() =>
												toggleListConstraint(
													'chord',
													'roots',
													root,
													constraintValues('chord', 'roots'),
													true
												)}
											data-testid={`custom-quiz-chord-root-${root}`}
										>
											{root}
										</Button>
									{/each}
								</div>
								<span class="font-medium">{m.custom_quiz_constraint_chord_types()}</span>
								<span class="text-xs text-muted-foreground">
									{m.custom_quiz_all_unless_selected()}
								</span>
								<div class="flex flex-wrap gap-2">
									{#each CHORD_TYPE_IDS as type (type)}
										<Button
											variant={isConstraintSelected('chord', 'types', type) ? 'default' : 'outline'}
											size="sm"
											aria-pressed={isConstraintSelected('chord', 'types', type)}
											onclick={() =>
												toggleListConstraint(
													'chord',
													'types',
													type,
													constraintValues('chord', 'types'),
													true
												)}
											data-testid={`custom-quiz-chord-type-${type}`}
										>
											{chordTypeLabel(type)}
										</Button>
									{/each}
								</div>
								<span class="font-medium">{m.custom_quiz_constraint_chord_inversions()}</span>
								<span class="text-xs text-muted-foreground">
									{m.custom_quiz_all_unless_selected()}
								</span>
								<div class="flex flex-wrap gap-2">
									{#each inversionOptions as inversion (inversion)}
										<Button
											variant={isConstraintSelected('chord', 'inversions', inversion)
												? 'default'
												: 'outline'}
											size="sm"
											aria-pressed={isConstraintSelected('chord', 'inversions', inversion)}
											onclick={() =>
												toggleListConstraint(
													'chord',
													'inversions',
													inversion,
													constraintValues('chord', 'inversions'),
													true
												)}
											data-testid={`custom-quiz-chord-inversion-${inversion}`}
										>
											{chordInversionLabel(inversion)}
										</Button>
									{/each}
								</div>
								<span class="font-medium">{m.custom_quiz_constraint_chord_octaves()}</span>
								<span class="text-xs text-muted-foreground">
									{m.custom_quiz_all_unless_selected()}
								</span>
								<div class="flex flex-wrap gap-2">
									{#each octaveOptions as octave (octave)}
										<Button
											variant={isConstraintSelected('chord', 'octaves', octave)
												? 'default'
												: 'outline'}
											size="sm"
											aria-pressed={isConstraintSelected('chord', 'octaves', octave)}
											onclick={() =>
												toggleListConstraint(
													'chord',
													'octaves',
													octave,
													constraintValues('chord', 'octaves'),
													true
												)}
											data-testid={`custom-quiz-chord-octave-${octave}`}
										>
											{octave}
										</Button>
									{/each}
								</div>
							</div>
						{/if}

						{#if generatorOf('duration')}
							<div class="flex flex-col gap-1.5 rounded-lg border p-3 text-sm">
								<span class="font-medium">{m.custom_quiz_constraint_duration_values()}</span>
								<span class="text-xs text-muted-foreground">
									{m.custom_quiz_all_unless_selected()}
								</span>
								<div class="flex flex-wrap gap-2">
									{#each RHYTHM_NOTE_VALUES as value (value)}
										<Button
											variant={isConstraintSelected('duration', 'values', value)
												? 'default'
												: 'outline'}
											size="sm"
											aria-pressed={isConstraintSelected('duration', 'values', value)}
											onclick={() =>
												toggleListConstraint(
													'duration',
													'values',
													value,
													constraintValues('duration', 'values'),
													true
												)}
											data-testid={`custom-quiz-duration-value-${value}`}
										>
											{rhythmValueLabel({ value })}
										</Button>
									{/each}
								</div>
								<span class="font-medium">
									<span class="font-medium">{m.custom_quiz_constraint_duration_modifiers()}</span>
									<span class="text-xs text-muted-foreground">
										{m.custom_quiz_all_unless_selected()}
									</span>
									<div class="flex flex-wrap gap-2">
										{#each DURATION_MODIFIERS as modifier (modifier)}
											<Button
												variant={isConstraintSelected('duration', 'modifiers', modifier)
													? 'default'
													: 'outline'}
												size="sm"
												aria-pressed={isConstraintSelected('duration', 'modifiers', modifier)}
												onclick={() =>
													toggleListConstraint(
														'duration',
														'modifiers',
														modifier,
														constraintValues('duration', 'modifiers'),
														true
													)}
												data-testid={`custom-quiz-duration-modifier-${modifier}`}
											>
												{customQuizModifierLabel(modifier)}
											</Button>
										{/each}
									</div>
									<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
										{m.custom_quiz_constraint_duration_tempos()}
										<Input
											type="text"
											value={constraintText('duration', 'tempos')}
											placeholder={m.custom_quiz_constraint_list_placeholder()}
											oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
												setNumberListConstraint('duration', 'tempos', event.currentTarget.value)}
											data-testid="custom-quiz-duration-tempos"
										/>
									</label>
								</span>
							</div>
						{/if}

						{#if generatorOf('frequency')}
							<div class="flex flex-col gap-1.5 rounded-lg border p-3 text-sm">
								<span class="font-medium">{m.custom_quiz_constraint_frequency_range()}</span>
								<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
									{m.custom_quiz_constraint_min_hz()}
									<Input
										type="number"
										min="1"
										value={frequencyBound('minHz')}
										oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
											setFrequencyBound('minHz', event.currentTarget.value)}
										data-testid="custom-quiz-frequency-min"
									/>
								</label>
								<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
									{m.custom_quiz_constraint_max_hz()}
									<Input
										type="number"
										min="1"
										value={frequencyBound('maxHz')}
										oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
											setFrequencyBound('maxHz', event.currentTarget.value)}
										data-testid="custom-quiz-frequency-max"
									/>
								</label>
								<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
									{m.custom_quiz_constraint_frequency_step()}
									<Input
										type="number"
										min="1"
										value={frequencyNumber('stepHz')}
										oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
											setFrequencyNumber('stepHz', event.currentTarget.value)}
										data-testid="custom-quiz-frequency-step"
									/>
								</label>
								<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
									{m.custom_quiz_constraint_frequency_notes()}
									<Input
										type="text"
										value={constraintText('frequency', 'noteIds')}
										placeholder={m.custom_quiz_constraint_list_placeholder()}
										oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
											setStringListConstraint('frequency', 'noteIds', event.currentTarget.value)}
										data-testid="custom-quiz-frequency-notes"
									/>
								</label>
							</div>
						{/if}
					</section>

					<section class="flex flex-col gap-2">
						<h2 class="text-base font-semibold">{m.custom_quiz_section_classification()}</h2>
						<span class="text-xs text-muted-foreground">
							{m.custom_quiz_all_unless_selected()}
						</span>
						<div class="flex flex-col gap-2">
							<div class="flex flex-wrap items-center gap-2">
								<span class="w-20 text-xs font-medium text-muted-foreground">
									{m.custom_quiz_axis_perception()}
								</span>
								{#each PERCEPTIONS as perception (perception)}
									<Button
										variant={isAxisSelected('perception', perception) ? 'default' : 'outline'}
										size="sm"
										aria-pressed={isAxisSelected('perception', perception)}
										onclick={() => toggleClassification('perception', perception)}
										data-testid={`custom-quiz-perception-${perception}`}
									>
										{perceptionLabel(perception)}
									</Button>
								{/each}
							</div>
							<div class="flex flex-wrap items-center gap-2">
								<span class="w-20 text-xs font-medium text-muted-foreground">
									{m.custom_quiz_axis_production()}
								</span>
								{#each PRODUCTIONS as production (production)}
									<Button
										variant={isAxisSelected('production', production) ? 'default' : 'outline'}
										size="sm"
										aria-pressed={isAxisSelected('production', production)}
										onclick={() => toggleClassification('production', production)}
										data-testid={`custom-quiz-production-${production}`}
									>
										{productionLabel(production)}
									</Button>
								{/each}
							</div>
							<div class="flex flex-wrap items-center gap-2">
								<span class="w-20 text-xs font-medium text-muted-foreground">
									{m.custom_quiz_axis_format()}
								</span>
								{#each QUESTION_FORMATS as format (format)}
									<Button
										variant={isAxisSelected('format', format) ? 'default' : 'outline'}
										size="sm"
										aria-pressed={isAxisSelected('format', format)}
										onclick={() => toggleClassification('format', format)}
										data-testid={`custom-quiz-format-${format}`}
									>
										{questionFormatLabel(format)}
									</Button>
								{/each}
							</div>
						</div>
					</section>

					<section class="flex flex-col gap-2">
						<h2 class="text-base font-semibold">{m.custom_quiz_section_representations()}</h2>
						<div class="flex flex-wrap gap-2">
							{#each CANONICAL_REPRESENTATIONS as representation (representation)}
								<Button
									variant={isRepresentationSelected(representation) ? 'default' : 'outline'}
									size="sm"
									aria-pressed={isRepresentationSelected(representation)}
									onclick={() => toggleRepresentation(representation)}
									data-testid={`custom-quiz-representation-${representation}`}
								>
									{messageTextWith(`representation_${representation.replaceAll('-', '_')}`) ??
										representation}
								</Button>
							{/each}
						</div>
					</section>

					<section class="flex flex-col gap-2">
						<h2 class="text-base font-semibold">{m.custom_quiz_section_settings()}</h2>
						<div class="grid gap-4 sm:grid-cols-2">
							<label class="flex flex-col gap-1.5 text-sm font-medium">
								{m.quiz_settings_length()}
								<Input
									type="number"
									min="1"
									value={config.length}
									oninput={(event: Event & { currentTarget: HTMLInputElement }) => {
										const length = Number(event.currentTarget.value);
										updateConfig((draft) => {
											draft.length = length;
										});
									}}
									data-testid="custom-quiz-length"
								/>
							</label>
							<label class="flex flex-col gap-1.5 text-sm font-medium">
								{m.quiz_settings_difficulty()}
								<NativeSelect.Root
									value={config.difficulty}
									onchange={(event: Event & { currentTarget: HTMLSelectElement }) => {
										const difficulty = event.currentTarget.value as QuizDifficultyOption;
										updateConfig((draft) => {
											draft.difficulty = difficulty;
										});
									}}
									data-testid="custom-quiz-difficulty"
								>
									{#each difficultyOptions as option (option)}
										<option value={option}>{customQuizDifficultyLabel(option)}</option>
									{/each}
								</NativeSelect.Root>
							</label>
						</div>
					</section>
				</Card.Content>
				<Card.Footer class="flex flex-wrap items-center gap-2">
					<Button
						size="lg"
						onclick={() => void startSession(config)}
						data-testid="custom-quiz-start"
					>
						{m.custom_quiz_start()}
					</Button>
				</Card.Footer>
			</Card.Root>
		{:else if view === 'preparation' && selectedStarredQuiz}
			<p class="text-sm leading-relaxed text-muted-foreground">
				{m.custom_quiz_not_validating()}
			</p>
			<Card.Root data-testid="custom-quiz-preparation">
				<Card.Header class="gap-1">
					<Card.Title>{m.custom_quiz_preparation_title()}</Card.Title>
					<Card.Description>{customQuizTitle(selectedStarredQuiz.config)}</Card.Description>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
						<dt class="text-muted-foreground">{m.custom_quiz_summary_generators()}</dt>
						<dd data-testid="custom-quiz-summary-generators">
							{customQuizGeneratorSummary(selectedStarredQuiz.config)}
						</dd>
						<dt class="text-muted-foreground">{m.custom_quiz_summary_classification()}</dt>
						<dd data-testid="custom-quiz-summary-classification">
							{customQuizClassificationSummary(selectedStarredQuiz.config)}
						</dd>
						<dt class="text-muted-foreground">{m.custom_quiz_summary_representations()}</dt>
						<dd data-testid="custom-quiz-summary-representations">
							{customQuizRepresentationsSummary(selectedStarredQuiz.config)}
						</dd>
						<dt class="text-muted-foreground">{m.custom_quiz_summary_length()}</dt>
						<dd data-testid="custom-quiz-summary-length">{selectedStarredQuiz.config.length}</dd>
						<dt class="text-muted-foreground">{m.custom_quiz_summary_difficulty()}</dt>
						<dd data-testid="custom-quiz-summary-difficulty">
							{customQuizDifficultyLabel(selectedStarredQuiz.config.difficulty)}
						</dd>
					</dl>
				</Card.Content>
				<Card.Footer class="flex flex-wrap items-center gap-2">
					<Button
						size="lg"
						onclick={() => void startSession(selectedStarredQuiz.config)}
						data-testid="custom-quiz-launch"
					>
						{m.custom_quiz_launch()}
					</Button>
					<Button variant="outline" size="lg" onclick={editSelected} data-testid="custom-quiz-edit">
						{m.custom_quiz_edit_parameters()}
					</Button>
				</Card.Footer>
			</Card.Root>
			<Card.Root data-testid="custom-quiz-stats">
				<Card.Header class="gap-1">
					<Card.Title>{m.custom_quiz_stats_title()}</Card.Title>
				</Card.Header>
				<Card.Content>
					<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
						<dt class="text-muted-foreground">{m.custom_quiz_stat_attempts()}</dt>
						<dd class="tabular-nums" data-testid="custom-quiz-stat-attempts">
							{selectedStarredQuiz.stats.attempts}
						</dd>
						<dt class="text-muted-foreground">{m.custom_quiz_stat_best_score()}</dt>
						<dd class="tabular-nums" data-testid="custom-quiz-stat-best-score">
							{selectedStarredQuiz.stats.bestScore !== undefined
								? m.score_on_10({ score: formatScoreOn10(selectedStarredQuiz.stats.bestScore) })
								: m.best_score_none()}
						</dd>
						<dt class="text-muted-foreground">{m.custom_quiz_stat_last_session()}</dt>
						<dd data-testid="custom-quiz-stat-last-session">
							{selectedStarredQuiz.stats.lastSessionAt
								? formatDateTime(selectedStarredQuiz.stats.lastSessionAt, getLocale())
								: m.quiz_stat_never()}
						</dd>
					</dl>
				</Card.Content>
			</Card.Root>
		{:else if view === 'session' && session}
			<p
				class="text-sm leading-relaxed text-muted-foreground"
				data-testid="custom-quiz-isolation-notice"
			>
				{m.custom_quiz_not_validating()}
			</p>
			{#if session.completed && score}
				<header class="flex flex-col gap-2">
					<h1 class="text-3xl font-semibold tracking-tight">{m.quiz_result_title()}</h1>
					<div class="flex items-baseline gap-2">
						<span class="text-sm font-medium text-muted-foreground">
							{m.quiz_result_score()}
						</span>
						<output
							class="text-4xl font-semibold tracking-tight tabular-nums"
							data-testid="custom-quiz-result-score"
						>
							{score.score} / {score.maxScore}
						</output>
					</div>
					<p class="text-sm text-muted-foreground" data-testid="custom-quiz-result-correct">
						{m.quiz_result_correct({ correct: score.correct, total: score.total })}
					</p>
				</header>
				<ul class="flex flex-col gap-2">
					{#each results as result (result.questionId)}
						<li>
							<details
								class="rounded-lg border bg-card px-3 py-2 text-sm"
								data-testid="custom-result-item"
							>
								<summary
									class="flex cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-1"
									data-testid="custom-result-summary"
								>
									<span class="min-w-0 flex-1">{questionText(result.question)}</span>
									<span class="flex items-center gap-2">
										<span class="text-xs text-muted-foreground">
											{questionTypeLabel(result.question)}
										</span>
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
										<dd class="inline" data-testid="custom-result-selected">
											{questionAnswerLabel(result.question, result.selectedAnswer, {
												noteNaming
											}) || '—'}
										</dd>
									</div>
									<div>
										<dt class="inline font-medium text-muted-foreground">
											{m.quiz_recap_expected()}:
										</dt>
										<dd class="inline" data-testid="custom-result-expected">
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
				<div class="flex flex-wrap gap-2">
					<Button onclick={() => void replay()} data-testid="custom-quiz-replay">
						{m.custom_quiz_replay()}
					</Button>
					<Button variant="outline" onclick={backAfterResult} data-testid="custom-quiz-back">
						{displayedConfig &&
						isCustomQuizStarred(resolvedData, session.customConfig ?? displayedConfig)
							? m.custom_quiz_back_to_preparation()
							: m.custom_quiz_back_to_builder()}
					</Button>
				</div>
			{:else if currentQuestion && currentState}
				<header class="flex flex-col gap-2">
					<span class="text-sm text-muted-foreground" data-testid="custom-quiz-question-counter">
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

				<div class="flex justify-end">
					<ReportFlag {reportContext} prominent testId="custom-quiz-report-flag" />
				</div>

				<QuestionCard
					question={currentQuestion}
					questionState={currentState}
					{noteNaming}
					{hideStaff}
					{globalKeyboardNoteNames}
					keyboardNoteNamesOverride={null}
					{hintOpen}
					onHintOpenChange={handleHintOpen}
					onAnswer={answer}
				/>

				<div class="flex flex-col gap-2" data-testid="custom-question-navigation">
					<p class={['text-sm font-medium', gateTone]} data-testid="custom-gate-hint">
						{gateHint()}
					</p>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<Button
							variant="outline"
							size="sm"
							disabled={session.currentIndex === 0}
							onclick={previous}
							data-testid="custom-quiz-previous"
						>
							{m.quiz_previous()}
						</Button>
						<Button
							size="sm"
							disabled={!canAdvance}
							onclick={() => void next()}
							data-testid="custom-quiz-next"
						>
							{isLastQuestion ? m.quiz_finish() : m.quiz_next()}
						</Button>
					</div>
				</div>
			{/if}
		{:else}
			<Card.Root data-testid="custom-quiz-missing">
				<Card.Content class="pt-6 text-sm text-muted-foreground">
					{m.quiz_mixed_empty()}
				</Card.Content>
			</Card.Root>
		{/if}
	</div>
{/if}
