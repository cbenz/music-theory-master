<script lang="ts">
	import { Play } from '@lucide/svelte';
	import AnswerButton from './AnswerButton.svelte';
	import AuditoryComparisonPrompt from './AuditoryComparisonPrompt.svelte';
	import VisualComparisonPrompt from './VisualComparisonPrompt.svelte';
	import NoteConstructionPrompt from './NoteConstructionPrompt.svelte';
	import BuilderAnswer from './BuilderAnswer.svelte';
	import NoteDictationPrompt from './NoteDictationPrompt.svelte';
	import NoteDictationAnswer from './NoteDictationAnswer.svelte';
	import WrittenRhythmDictationPrompt from './WrittenRhythmDictationPrompt.svelte';
	import WrittenRhythmDictationAnswer from './WrittenRhythmDictationAnswer.svelte';
	import TappedRhythmDictationPrompt from './TappedRhythmDictationPrompt.svelte';
	import TappedRhythmDictationAnswer from './TappedRhythmDictationAnswer.svelte';
	import LongRhythmDictationPrompt from './LongRhythmDictationPrompt.svelte';
	import LongRhythmDictationAnswer from './LongRhythmDictationAnswer.svelte';
	import QuizFeedback from './QuizFeedback.svelte';
	import { resolveAnswerButtonTone, type AnswerButtonTone } from './answer-button-tone.ts';
	import { playNoteDictationSequence } from './note-dictation-playback.ts';
	import NoteSelector from './NoteSelector.svelte';
	import IntervalSelector from './IntervalSelector.svelte';
	import ChordSelector from './ChordSelector.svelte';
	import NumberInput from './NumberInput.svelte';
	import PromptFigure from './PromptFigure.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/card/index.ts';
	import HelpPopover from './HelpPopover.svelte';
	import {
		questionUsesAudioPrompt,
		isBuilderAnswerControl,
		isChordType,
		isNoteName,
		noteDictationExpectedBeats,
		noteDictationPitchesForPrompt,
		noteDictationSequenceFromAnswer,
		parseChordSelection,
		parseIntervalSelection,
		parseNoteSelection,
		parseSpelledNoteName,
		type ChordSelectorComponent,
		type ChordType,
		type IntervalQuality,
		type IntervalSelectorComponent,
		type NoteName,
		type NoteNaming,
		type NoteSelectorComponent,
		type ParsedChordSelection,
		type ParsedIntervalSelection,
		type Question,
		type QuizQuestionState,
		type RhythmTimbreId,
		spelledNoteFromId
	} from '#lib/domain/index.ts';
	import {
		hintText as formatHintText,
		optionText,
		questionAnswerLabel,
		questionText,
		questionTypeLabel
	} from '#lib/i18n/labels.ts';
	import {
		choiceOptions,
		qualities as questionQualities,
		questionKind,
		questionParameters
	} from '#lib/i18n/question-labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { DEFAULT_DICTATION_TIMBRE } from './rhythm/dictation-percussion.ts';

	type AnswerButtonToneValue = AnswerButtonTone;

	let {
		question,
		questionState,
		noteNaming,
		hideStaff = false,
		globalKeyboardNoteNames = true,
		keyboardNoteNamesOverride = null,
		hintOpen = false,
		disabled = false,
		testIdPrefix = 'quiz',
		mode = 'quiz',
		playNoteDictationNotes = true,
		framed = true,
		onHintOpenChange,
		onAnswer
	}: {
		question: Question;
		questionState: QuizQuestionState;
		noteNaming: NoteNaming;
		hideStaff?: boolean;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
		hintOpen?: boolean;
		disabled?: boolean;
		testIdPrefix?: string;
		/** Quiz answers can be passed after a wrong attempt; the tutorial mini-quiz asks to retry. */
		mode?: 'quiz' | 'mini-quiz';
		/** Play clicked and newly added note dictation notes aloud. */
		playNoteDictationNotes?: boolean;
		/** Render the card without its own border and padding when a parent card already frames it. */
		framed?: boolean;
		onHintOpenChange?: (open: boolean) => void;
		onAnswer: (answer: unknown) => void;
	} = $props();

	const evaluation = $derived(questionState.evaluation);
	const kind = $derived(questionKind(question));
	const control = $derived(question.answerControl ?? null);
	const builderControl = $derived(
		control !== null && isBuilderAnswerControl(control) ? control : null
	);
	const parameters = $derived(questionParameters(question));
	const options = $derived(choiceOptions(question));
	const chordQualities = $derived.by((): ChordType[] => {
		const selected = questionQualities(question);
		const base = selected.length > 0 ? selected : ['major', 'minor', 'diminished', 'augmented'];
		return base.filter((quality): quality is ChordType => isChordType(quality));
	});
	const intervalQualities = $derived.by((): IntervalQuality[] | undefined => {
		const selected = questionQualities(question);
		if (selected.length === 0) return undefined;
		const allowed: IntervalQuality[] = ['perfect', 'major', 'minor', 'augmented', 'diminished'];
		return selected.filter((quality): quality is IntervalQuality =>
			allowed.includes(quality as IntervalQuality)
		);
	});
	const rawComponents = $derived(
		Array.isArray(parameters.components)
			? parameters.components.filter((item): item is string => typeof item === 'string')
			: undefined
	);
	const noteComponents = $derived.by((): readonly NoteSelectorComponent[] | undefined => {
		if (!rawComponents) return undefined;
		const allowed = rawComponents.filter(
			(item): item is NoteSelectorComponent => item === 'letter' || item === 'accidental'
		);
		return allowed.length === rawComponents.length && allowed.length > 0 ? allowed : undefined;
	});
	const intervalComponents = $derived.by((): readonly IntervalSelectorComponent[] | undefined => {
		if (!rawComponents) return undefined;
		const allowed = rawComponents.filter(
			(item): item is IntervalSelectorComponent => item === 'number' || item === 'quality'
		);
		return allowed.length === rawComponents.length && allowed.length > 0 ? allowed : undefined;
	});
	const chordComponents = $derived.by((): readonly ChordSelectorComponent[] | undefined => {
		if (!rawComponents) return undefined;
		const allowed = rawComponents.filter(
			(item): item is ChordSelectorComponent => item === 'root' || item === 'quality'
		);
		return allowed.length === rawComponents.length && allowed.length > 0 ? allowed : undefined;
	});
	const isCorrect = $derived(evaluation.correct === true);
	const isIncorrect = $derived(evaluation.correct === false);
	const firstAttemptWrong = $derived(questionState.firstEvaluation?.correct === false);
	const typeLabel = $derived(questionTypeLabel(question));
	type ExpectedNote = { name: NoteName; accidental: number };

	function parseExpectedNote(value: unknown): ExpectedNote | null {
		if (typeof value === 'string') {
			const parsed = parseSpelledNoteName(value.trim());
			return parsed ? { name: parsed.letter, accidental: parsed.accidental } : null;
		}
		if (value && typeof value === 'object' && !Array.isArray(value)) {
			const record = value as Record<string, unknown>;
			if (typeof record.name === 'string' && isNoteName(record.name)) {
				const accidental =
					typeof record.accidental === 'number' && Number.isInteger(record.accidental)
						? record.accidental
						: 0;
				return { name: record.name, accidental };
			}
		}
		return null;
	}

	const expectedAnswerText = $derived(
		questionAnswerLabel(question, question.expectedAnswer.value, { noteNaming })
	);
	const expectedNote = $derived(
		kind === 'note' ? parseExpectedNote(question.expectedAnswer.value) : null
	);
	const expectedChord = $derived.by(() => {
		if (kind !== 'chord') return null;
		const value = question.expectedAnswer.value;
		if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
		const record = value as Record<string, unknown>;
		return {
			root: parseExpectedNote(record.root),
			quality: typeof record.quality === 'string' ? record.quality : null
		};
	});
	const expectedChoiceId = $derived(
		kind === 'choice' || kind === 'interval' || kind === 'pitch-comparison'
			? String(question.expectedAnswer.value)
			: null
	);
	const expectedNoteSetIds = $derived(
		Array.isArray(question.expectedAnswer.value) ? question.expectedAnswer.value.map(String) : []
	);
	const noteDictationAnswerPitches = $derived.by(() => {
		const ids = noteDictationSequenceFromAnswer(questionState.answer) ?? [];
		return ids.flatMap((id) => {
			const note = spelledNoteFromId(id);
			return note ? [{ frequencyHz: note.frequencyHz, midi: note.midi }] : [];
		});
	});
	const showCorrectAnswer = $derived(mode === 'quiz' && isIncorrect);
	const audioOnly = $derived(questionUsesAudioPrompt(question));
	let consumedQuestionId = $state<string | null>(null);
	let writtenRhythmTimbre = $state<RhythmTimbreId>(DEFAULT_DICTATION_TIMBRE);
	const audioConsumed = $derived(consumedQuestionId === question.id);
	let hiddenPromptQuestionId = $state<string | null>(null);
	let hiddenPrompt = $state(false);
	const promptHidden = $derived(hiddenPromptQuestionId === question.id ? hiddenPrompt : false);
	let promptSegmentQuestionId = $state<string | null>(null);
	let promptSegment = $state(0);
	const activePromptSegment = $derived(promptSegmentQuestionId === question.id ? promptSegment : 0);

	function setPromptHidden(hidden: boolean) {
		if (hiddenPromptQuestionId === question.id && hiddenPrompt === hidden) return;
		hiddenPromptQuestionId = question.id;
		hiddenPrompt = hidden;
	}

	function setPromptSegment(segmentIndex: number) {
		if (promptSegmentQuestionId === question.id && promptSegment === segmentIndex) return;
		promptSegmentQuestionId = question.id;
		promptSegment = segmentIndex;
	}
	const audioGated = $derived(
		audioOnly &&
			!audioConsumed &&
			questionState.attempts === 0 &&
			questionState.evaluation.status === 'unanswered'
	);
	const answerDisabled = $derived(disabled || isCorrect || audioGated);

	const selectedNote = $derived.by(() => {
		const answer = questionState.answer;
		if (answer === undefined || answer === null || answer === '') return null;
		return parseNoteSelection(answer) ?? null;
	});
	const selectedChoice = $derived(
		typeof questionState.answer === 'string' ? questionState.answer : null
	);
	const chordDraft = $derived.by((): ParsedChordSelection | null => {
		if (questionState.answer === undefined || questionState.answer === null) return null;
		return parseChordSelection(questionState.answer) ?? null;
	});
	const selectedInterval = $derived.by((): ParsedIntervalSelection | null => {
		if (questionState.answer === undefined || questionState.answer === null) return null;
		return parseIntervalSelection(questionState.answer) ?? null;
	});
	const expectedInterval = $derived(
		kind === 'interval' ? (parseIntervalSelection(question.expectedAnswer.value) ?? null) : null
	);
	const numberInitial = $derived(
		typeof questionState.answer === 'number' ? questionState.answer : null
	);

	function partVerdict(id: string): boolean | undefined {
		if (!evaluation || evaluation.status === 'unanswered') return undefined;
		return evaluation.parts.find((part) => part.id === id)?.correct;
	}

	function answer(value: unknown) {
		if (answerDisabled) return;
		onAnswer(value);
	}

	function markAudioConsumed() {
		consumedQuestionId = question.id;
	}

	function replayNoteDictationPrompt() {
		playNoteDictationSequence({
			pitches: noteDictationPitchesForPrompt(question),
			beats: noteDictationExpectedBeats(question),
			metronome: true
		});
	}

	function replayNoteDictationAnswer() {
		playNoteDictationSequence({
			pitches: noteDictationAnswerPitches,
			beats: noteDictationExpectedBeats(question),
			metronome: true
		});
	}

	function choiceLabel(option: { id: string; text?: string; messageKey?: string }): string {
		return optionText(option, { question, noteNaming });
	}

	function choiceTone(optionId: string): AnswerButtonToneValue {
		const selected = selectedChoice === optionId;
		return resolveAnswerButtonTone({
			selected,
			correct: selected ? (isCorrect ? true : isIncorrect ? false : undefined) : undefined,
			showCorrect: showCorrectAnswer,
			expected: expectedChoiceId === optionId
		});
	}

	let noteSetDraft = $state<string[] | null>(null);
	let noteSetDraftQuestionId = $state<string | null>(null);
	const submittedNoteSet = $derived(
		Array.isArray(questionState.answer) ? questionState.answer.map((item) => String(item)) : []
	);
	const noteSetSelection = $derived(
		noteSetDraftQuestionId === question.id && noteSetDraft !== null
			? noteSetDraft
			: submittedNoteSet
	);
	const noteSetExpectedSize = $derived(
		Array.isArray(question.expectedAnswer.value)
			? question.expectedAnswer.value.length
			: options.length
	);

	function toggleNoteSetOption(id: string) {
		if (answerDisabled) return;
		const current =
			noteSetDraftQuestionId === question.id && noteSetDraft !== null
				? noteSetDraft
				: submittedNoteSet;
		const next = current.includes(id)
			? current.filter((candidate) => candidate !== id)
			: [...current, id];
		noteSetDraftQuestionId = question.id;
		noteSetDraft = next;
	}

	function submitNoteSet() {
		if (answerDisabled || noteSetSelection.length !== noteSetExpectedSize) return;
		onAnswer([...noteSetSelection]);
	}

	function noteSetTone(id: string): AnswerButtonToneValue {
		const selected = noteSetSelection.includes(id);
		const expected = expectedNoteSetIds.includes(id);
		return resolveAnswerButtonTone({
			selected,
			correct: selected
				? isCorrect
					? true
					: isIncorrect
						? mode === 'quiz' && expected
							? true
							: false
						: undefined
				: undefined,
			showCorrect: showCorrectAnswer,
			expected
		});
	}

	function hintText(question: Question): string {
		return formatHintText(question.hint);
	}
</script>

{#snippet noteDictationReplayActions()}
	<Button
		variant="outline"
		size="sm"
		{disabled}
		onclick={replayNoteDictationPrompt}
		data-testid={`${testIdPrefix}-note-dictation-replay-expected`}
	>
		<Play class="h-4 w-4" aria-hidden="true" />
		{m.dictation_play_melody()}
	</Button>
	<Button
		variant="outline"
		size="sm"
		disabled={disabled || noteDictationAnswerPitches.length === 0}
		onclick={replayNoteDictationAnswer}
		data-testid={`${testIdPrefix}-note-dictation-replay-answer`}
	>
		<Play class="h-4 w-4" aria-hidden="true" />
		{m.dictation_answer_replay_label()}
	</Button>
{/snippet}

<Card.Root
	class={framed ? 'p-5' : 'border-0 bg-transparent p-0 shadow-none ring-0'}
	data-testid="question-card"
	data-question-id={question.id}
>
	<div class="flex items-start justify-between gap-3">
		<div class="min-w-0 flex-1">
			<div class="flex items-start gap-2">
				<div class="min-w-0">
					<p
						class="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase"
						data-testid="question-type-label"
					>
						{typeLabel}
					</p>
					<h2 class="text-xl leading-snug font-semibold tracking-tight" data-testid="quiz-prompt">
						{questionText(question)}
					</h2>
				</div>
				{#if question.hint}
					<HelpPopover
						label={m.quiz_hint()}
						open={hintOpen}
						onOpenChange={(open: boolean) => onHintOpenChange?.(open)}
						triggerTestId={`${testIdPrefix}-hint`}
						contentTestId={`${testIdPrefix}-hint-popover`}
						contentClass="z-50 w-72 max-w-[calc(100vw-1.5rem)]"
					>
						<p>{hintText(question)}</p>
					</HelpPopover>
				{/if}
			</div>
			{#if questionState.hintUsed}
				<span
					class="mt-2 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-950/60 dark:text-amber-100"
					data-testid="hint-penalty"
				>
					{m.quiz_hint_used()}
				</span>
			{/if}
		</div>
	</div>
	{#if kind === 'note-dictation'}
		<div>
			<NoteDictationPrompt {question} {disabled} onAudioConsumed={markAudioConsumed} />
		</div>
	{:else if kind === 'written-rhythm-dictation'}
		<div>
			<WrittenRhythmDictationPrompt
				{question}
				{disabled}
				timbre={writtenRhythmTimbre}
				onTimbreChange={(value: RhythmTimbreId) => {
					writtenRhythmTimbre = value;
				}}
				onAudioConsumed={markAudioConsumed}
			/>
		</div>
	{:else if kind === 'tapped-rhythm-dictation'}
		<div>
			<TappedRhythmDictationPrompt
				{question}
				{disabled}
				hidden={promptHidden}
				onAudioConsumed={markAudioConsumed}
			/>
		</div>
	{:else if kind === 'long-rhythm-dictation'}
		<div>
			<LongRhythmDictationPrompt
				{question}
				{disabled}
				hidden={promptHidden}
				segmentIndex={activePromptSegment}
				onAudioConsumed={markAudioConsumed}
			/>
		</div>
	{:else if kind !== 'auditory-comparison' && kind !== 'visual-comparison' && kind !== 'note-construction'}
		<div>
			<PromptFigure
				{question}
				{noteNaming}
				{hideStaff}
				{globalKeyboardNoteNames}
				{keyboardNoteNamesOverride}
				onAudioConsumed={markAudioConsumed}
			/>
		</div>
	{/if}
</Card.Root>

{#if kind === 'auditory-comparison'}
	<AuditoryComparisonPrompt
		{question}
		{questionState}
		{noteNaming}
		{disabled}
		{mode}
		onAudioConsumed={markAudioConsumed}
		onAnswer={(value) => answer(value)}
	/>
{:else if kind === 'visual-comparison'}
	<VisualComparisonPrompt
		{question}
		{questionState}
		{noteNaming}
		{disabled}
		{mode}
		onAnswer={(value) => answer(value)}
	/>
{:else if kind === 'note-construction'}
	<NoteConstructionPrompt
		{question}
		{questionState}
		{noteNaming}
		{disabled}
		{mode}
		onAnswer={(value) => answer(value)}
	/>
{:else}
	<Card.Root
		class={framed ? 'p-5' : 'border-0 bg-transparent p-0 shadow-none ring-0'}
		data-testid="response-card"
	>
		<h3 class="text-sm font-semibold">{m.quiz_your_answer()}</h3>
		{#key question.id}
			{#if control === 'note-dictation' || kind === 'note-dictation'}
				<NoteDictationAnswer
					{question}
					questionAnswer={questionState.answer}
					{noteNaming}
					disabled={answerDisabled}
					showCorrection={showCorrectAnswer}
					playSelectedNotes={playNoteDictationNotes}
					playAddedNotes={playNoteDictationNotes}
					{testIdPrefix}
					onAnswer={(value) => answer(value)}
				/>
			{:else if control === 'written-rhythm-dictation' || kind === 'written-rhythm-dictation'}
				<WrittenRhythmDictationAnswer
					{question}
					questionAnswer={questionState.answer}
					disabled={answerDisabled}
					showCorrection={showCorrectAnswer}
					timbre={writtenRhythmTimbre}
					{testIdPrefix}
					onAnswer={(value) => answer(value)}
				/>
			{:else if control === 'tapped-rhythm-dictation' || kind === 'tapped-rhythm-dictation'}
				<TappedRhythmDictationAnswer
					{question}
					questionAnswer={questionState.answer}
					evaluation={questionState.evaluation}
					disabled={answerDisabled}
					showCorrection={showCorrectAnswer}
					{testIdPrefix}
					onPromptHiddenChange={setPromptHidden}
					onAnswer={(value) => answer(value)}
				/>
			{:else if control === 'long-rhythm-dictation' || kind === 'long-rhythm-dictation'}
				<LongRhythmDictationAnswer
					{question}
					questionAnswer={questionState.answer}
					evaluation={questionState.evaluation}
					disabled={answerDisabled}
					showCorrection={showCorrectAnswer}
					{testIdPrefix}
					onPromptHiddenChange={setPromptHidden}
					onActiveSegmentChange={setPromptSegment}
					onAnswer={(value) => answer(value)}
				/>
			{:else if builderControl}
				<BuilderAnswer
					{question}
					questionAnswer={questionState.answer}
					{noteNaming}
					disabled={answerDisabled}
					{testIdPrefix}
					onAnswer={(value) => answer(value)}
				/>
			{:else if kind === 'note' || control === 'note-selector'}
				<NoteSelector
					selected={selectedNote}
					components={noteComponents}
					allowAccidentals={parameters.allowAccidentals === true}
					allowNatural={parameters.allowNatural !== false}
					accidentalDisplay={parameters.accidentalDisplay === 'full' ? 'full' : 'symbols'}
					{noteNaming}
					noteVerdict={partVerdict('note-name')}
					accidentalVerdict={partVerdict('accidental')}
					correctNoteName={showCorrectAnswer ? (expectedNote?.name ?? null) : null}
					correctAccidental={showCorrectAnswer ? (expectedNote?.accidental ?? null) : null}
					disabled={answerDisabled}
					testIdPrefix="note"
					onSelect={(value) => answer(value)}
				/>
			{:else if kind === 'chord' || control === 'chord-selector'}
				<ChordSelector
					selected={chordDraft}
					components={chordComponents}
					qualities={chordQualities}
					allowAccidentals={parameters.allowAccidentals === true}
					allowNatural={parameters.allowNatural !== false}
					accidentalDisplay={parameters.accidentalDisplay === 'full' ? 'full' : 'symbols'}
					{noteNaming}
					rootVerdict={partVerdict('root-note')}
					rootAccidentalVerdict={partVerdict('root-accidental')}
					qualityVerdict={partVerdict('quality')}
					correctRoot={showCorrectAnswer ? (expectedChord?.root ?? null) : null}
					correctQuality={showCorrectAnswer &&
					expectedChord?.quality &&
					isChordType(expectedChord.quality)
						? expectedChord.quality
						: null}
					disabled={answerDisabled}
					testIdPrefix="chord"
					onSelect={(value) => answer(value)}
				/>
			{:else if kind === 'interval' || control === 'interval-selector'}
				<IntervalSelector
					selected={selectedInterval}
					components={intervalComponents}
					qualities={intervalQualities}
					numberVerdict={partVerdict('interval-number') ?? partVerdict('interval')}
					qualityVerdict={partVerdict('interval-quality') ?? partVerdict('interval')}
					correctNumber={showCorrectAnswer ? (expectedInterval?.number ?? null) : null}
					correctQuality={showCorrectAnswer ? (expectedInterval?.quality ?? null) : null}
					disabled={answerDisabled}
					testIdPrefix="interval"
					onSelect={(value) => answer(value)}
				/>
			{:else if kind === 'number' || control === 'number-input'}
				<NumberInput
					initial={numberInitial}
					min={parameters.min}
					max={parameters.max}
					step={parameters.step}
					unit={parameters.unit}
					disabled={answerDisabled}
					tone={isCorrect ? 'correct' : isIncorrect ? 'incorrect' : 'default'}
					onSubmit={(value) => answer(value)}
				/>
			{:else if kind === 'note-set'}
				<div class="flex flex-col gap-3">
					<div class="flex flex-wrap gap-1.5" role="group" aria-label={m.quiz_your_answer()}>
						{#each options as option (option.id)}
							<AnswerButton
								tone={noteSetTone(option.id)}
								aria-pressed={noteSetSelection.includes(option.id)}
								disabled={answerDisabled}
								data-testid={`choice-${option.id}`}
								onclick={() => toggleNoteSetOption(option.id)}
							>
								{choiceLabel(option)}
							</AnswerButton>
						{/each}
					</div>
					<div>
						<Button
							size="sm"
							disabled={answerDisabled || noteSetSelection.length !== noteSetExpectedSize}
							onclick={submitNoteSet}
							data-testid="quiz-validate"
						>
							{m.quiz_validate()}
						</Button>
					</div>
				</div>
			{:else}
				<div class="flex flex-wrap gap-1.5" role="group" aria-label={m.quiz_your_answer()}>
					{#each options as option (option.id)}
						<AnswerButton
							tone={choiceTone(option.id)}
							aria-pressed={selectedChoice === option.id}
							disabled={answerDisabled}
							data-testid={`choice-${option.id}`}
							onclick={() => answer(option.id)}
						>
							{choiceLabel(option)}
						</AnswerButton>
					{/each}
				</div>
			{/if}
		{/key}
		{#if audioGated}
			<p class="mt-3 text-sm text-muted-foreground" data-testid="quiz-audio-gate">
				{m.quiz_audio_listen_first()}
			</p>
		{/if}
		{#if isCorrect || isIncorrect}
			<QuizFeedback
				correct={isCorrect}
				{mode}
				{expectedAnswerText}
				{firstAttemptWrong}
				actions={kind === 'note-dictation' && isIncorrect ? noteDictationReplayActions : undefined}
			/>
		{/if}
	</Card.Root>
{/if}
