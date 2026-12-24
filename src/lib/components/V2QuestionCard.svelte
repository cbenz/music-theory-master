<script lang="ts">
	import AnswerButton from './AnswerButton.svelte';
	import type { ComponentProps } from 'svelte';
	import NoteSelector from './NoteSelector.svelte';
	import V2NumberInput from './V2NumberInput.svelte';
	import V2PromptFigure from './V2PromptFigure.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import {
		isNoteName,
		type ChordType,
		type NoteName,
		type NoteNaming,
		type V2Question,
		type V2QuizQuestionState
	} from '#lib/domain/index.ts';
	import { chordTypeLabel, v2OptionText, v2QuestionText } from '#lib/i18n/labels.ts';
	import {
		messageTextFrom,
		v2ChoiceOptions,
		v2Qualities,
		v2QuestionKind,
		v2QuestionParameters
	} from '#lib/i18n/v2-labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	type NoteAnswerValue = { name: NoteName; accidental?: number };
	type ChordDraft = { root: NoteAnswerValue | null; quality: string | undefined };
	type AnswerButtonToneValue = ComponentProps<typeof AnswerButton>['tone'];

	let {
		question,
		questionState,
		noteNaming,
		hideStaff = false,
		globalKeyboardNoteNames = true,
		keyboardNoteNamesOverride = null,
		hintOpen = false,
		disabled = false,
		testIdPrefix = 'v2-quiz',
		onHintOpenChange,
		onAnswer
	}: {
		question: V2Question;
		questionState: V2QuizQuestionState;
		noteNaming: NoteNaming;
		hideStaff?: boolean;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
		hintOpen?: boolean;
		disabled?: boolean;
		testIdPrefix?: string;
		onHintOpenChange?: (open: boolean) => void;
		onAnswer: (answer: unknown) => void;
	} = $props();

	const evaluation = $derived(questionState.evaluation);
	const kind = $derived(v2QuestionKind(question));
	const parameters = $derived(v2QuestionParameters(question));
	const options = $derived(v2ChoiceOptions(question));
	const qualities = $derived(
		v2Qualities(question).length > 0
			? v2Qualities(question)
			: ['major', 'minor', 'diminished', 'augmented']
	);
	const isCorrect = $derived(evaluation.correct === true);
	const isIncorrect = $derived(evaluation.correct === false);

	const selectedNote = $derived.by((): NoteAnswerValue | null => {
		const answer = questionState.answer;
		if (!answer || typeof answer !== 'object' || Array.isArray(answer)) return null;
		const record = answer as Record<string, unknown>;
		if (typeof record.name !== 'string' || !isNoteName(record.name)) return null;
		return {
			name: record.name,
			...(typeof record.accidental === 'number' ? { accidental: record.accidental } : {})
		};
	});
	const selectedChoice = $derived(
		typeof questionState.answer === 'string' ? questionState.answer : null
	);
	const chordDraft = $derived.by((): ChordDraft => {
		const answer = questionState.answer;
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
		typeof questionState.answer === 'number' ? questionState.answer : null
	);

	function partVerdict(id: string): boolean | undefined {
		if (!evaluation || evaluation.status === 'unanswered') return undefined;
		return evaluation.parts.find((part) => part.id === id)?.correct;
	}

	function answer(value: unknown) {
		if (disabled || isCorrect) return;
		onAnswer(value);
	}

	function choiceLabel(option: { id: string; text: string; messageKey?: string }): string {
		return (
			v2OptionText(option, { question, noteNaming }) ||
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
		if (disabled || isCorrect) return;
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
		if (disabled || isCorrect || noteSetSelection.length !== noteSetExpectedSize) return;
		onAnswer([...noteSetSelection]);
	}

	function noteSetTone(id: string): AnswerButtonToneValue {
		if (!noteSetSelection.includes(id)) return 'default';
		if (isCorrect) return 'correct';
		if (isIncorrect) return 'incorrect';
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
</script>

<div
	class="rounded-xl border bg-card p-5 shadow-sm"
	data-testid="v2-question-card"
	data-question-id={question.id}
>
	<div class="flex items-start justify-between gap-3">
		<div class="min-w-0 flex-1">
			<div class="flex items-start gap-2">
				<h2 class="text-xl leading-snug font-semibold tracking-tight" data-testid="v2-quiz-prompt">
					{questionPrompt(question)}
				</h2>
				{#if question.hint}
					<Popover.Root open={hintOpen} onOpenChange={(open: boolean) => onHintOpenChange?.(open)}>
						<Popover.Trigger
							class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border bg-card text-xs font-bold text-muted-foreground shadow-sm hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							aria-label={m.v2_quiz_hint()}
							data-testid={`${testIdPrefix}-hint`}
						>
							?
						</Popover.Trigger>
						<Popover.Content
							side="bottom"
							align="start"
							sideOffset={8}
							class="z-50 w-72 max-w-[calc(100vw-1.5rem)] p-3 text-sm leading-relaxed"
							data-testid={`${testIdPrefix}-hint-popover`}
						>
							<p>{hintText(question)}</p>
						</Popover.Content>
					</Popover.Root>
				{/if}
			</div>
			{#if questionState.hintUsed}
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
			{question}
			{noteNaming}
			{hideStaff}
			{globalKeyboardNoteNames}
			{keyboardNoteNamesOverride}
		/>
	</div>
</div>

<div class="rounded-xl border bg-card p-5 shadow-sm" data-testid="v2-response-card">
	<h3 class="mb-3 text-sm font-semibold">{m.v2_quiz_your_answer()}</h3>
	{#key question.id}
		{#if kind === 'note'}
			<NoteSelector
				selected={selectedNote}
				allowAccidentals={parameters.allowAccidentals === true}
				allowNatural={parameters.allowNatural !== false}
				accidentalDisplay={parameters.accidentalDisplay === 'full' ? 'full' : 'symbols'}
				{noteNaming}
				noteVerdict={partVerdict('note-name')}
				accidentalVerdict={partVerdict('accidental')}
				disabled={disabled || isCorrect}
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
						disabled={disabled || isCorrect}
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
								disabled={disabled || isCorrect}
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
				step={parameters.step}
				unit={parameters.unit}
				disabled={disabled || isCorrect}
				tone={isCorrect ? 'correct' : isIncorrect ? 'incorrect' : 'default'}
				onSubmit={(value) => answer(value)}
			/>
		{:else if kind === 'note-set'}
			<div class="flex flex-col gap-3">
				<div class="flex flex-wrap gap-1.5" role="group" aria-label={m.v2_quiz_your_answer()}>
					{#each options as option (option.id)}
						<AnswerButton
							tone={noteSetTone(option.id)}
							aria-pressed={noteSetSelection.includes(option.id)}
							disabled={disabled || isCorrect}
							data-testid={`v2-choice-${option.id}`}
							onclick={() => toggleNoteSetOption(option.id)}
						>
							{choiceLabel(option)}
						</AnswerButton>
					{/each}
				</div>
				<div>
					<Button
						size="sm"
						disabled={disabled || isCorrect || noteSetSelection.length !== noteSetExpectedSize}
						onclick={submitNoteSet}
						data-testid="v2-quiz-validate"
					>
						{m.v2_quiz_validate()}
					</Button>
				</div>
			</div>
		{:else}
			<div class="flex flex-wrap gap-1.5" role="group" aria-label={m.v2_quiz_your_answer()}>
				{#each options as option (option.id)}
					<AnswerButton
						tone={choiceTone(option.id)}
						aria-pressed={selectedChoice === option.id}
						disabled={disabled || isCorrect}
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
