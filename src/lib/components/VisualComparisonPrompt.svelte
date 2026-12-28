<script lang="ts">
	import AnswerButton from './AnswerButton.svelte';
	import NoteName from './NoteName.svelte';
	import PianoKeyboard from './representations/PianoKeyboard.svelte';
	import type { RepresentationNote } from './representations/piano-layout.ts';
	import { answerFeedbackTextClass, type AnswerButtonTone } from './answer-button-tone.ts';
	import {
		getVisualNoteComparison,
		noteRelationSatisfied,
		notesInOctave,
		spelledNoteFromId,
		type ChoiceOption,
		type NoteNaming,
		type Question,
		type QuizQuestionState
	} from '#lib/domain/index.ts';
	import { optionText } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	type AnswerButtonToneValue = AnswerButtonTone;

	let {
		question,
		questionState,
		noteNaming = 'letters',
		disabled = false,
		mode = 'quiz',
		testIdPrefix = 'visual',
		onAnswer
	}: {
		question: Question;
		questionState: QuizQuestionState;
		noteNaming?: NoteNaming;
		disabled?: boolean;
		mode?: 'quiz' | 'mini-quiz';
		testIdPrefix?: string;
		onAnswer: (answer: unknown) => void;
	} = $props();

	const comparison = $derived(getVisualNoteComparison(question));
	const evaluation = $derived(questionState.evaluation);
	const isCorrect = $derived(evaluation.correct === true);
	const isIncorrect = $derived(evaluation.correct === false);
	const selectedNoteId = $derived(
		typeof questionState.answer === 'string' ? questionState.answer : null
	);
	const answerDisabled = $derived(disabled || isCorrect);
	const options = $derived<ChoiceOption[]>(comparison?.options ?? []);
	const keyboardOctaves = $derived(
		comparison?.octaves ??
			(comparison ? [comparison.reference.octave, comparison.reference.octave + 1] : [4])
	);
	const keyboardNotes = $derived(keyboardOctaves.flatMap((octave) => notesInOctave(octave)));

	function answer(value: unknown) {
		if (answerDisabled) return;
		onAnswer(value);
	}

	function isRelatedOption(optionId: string): boolean {
		if (!comparison) return false;
		const candidate = spelledNoteFromId(optionId);
		if (!candidate) return false;
		return noteRelationSatisfied(comparison.reference, candidate, comparison.relation);
	}

	function optionLabel(option: ChoiceOption): string {
		if (spelledNoteFromId(option.id)) {
			return optionText(option, { noteNaming });
		}
		return optionText(option, { question, noteNaming });
	}

	function optionTone(optionId: string): AnswerButtonToneValue {
		if (selectedNoteId === optionId) {
			if (isCorrect) return 'correct';
			if (isIncorrect) return 'incorrect';
			return 'selected';
		}
		if (mode === 'quiz' && isIncorrect && isRelatedOption(optionId)) return 'correct';
		return 'default';
	}
</script>

<div class="flex flex-col gap-4" data-testid="visual-comparison-prompt">
	<div
		class="flex flex-wrap items-center justify-center gap-3 rounded-lg border border-dashed bg-muted/40 px-4 py-3"
	>
		<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
			{m.notes_note_pitch_shown_note()}
		</span>
		{#if comparison}
			<span
				class="inline-flex h-10 min-w-11 items-center justify-center rounded-full border-2 border-primary px-3 text-sm font-semibold"
				data-testid="visual-reference-note"
			>
				<NoteName note={comparison.reference.id} naming={noteNaming} />
			</span>
		{/if}
	</div>

	<div class="rounded-xl border bg-card p-5 shadow-sm" data-testid="response-card">
		<h3 class="mb-3 text-sm font-semibold">{m.quiz_your_answer()}</h3>
		{#if comparison?.surface === 'keyboard'}
			<PianoKeyboard
				notes={keyboardNotes}
				selectedIds={selectedNoteId ? [selectedNoteId] : []}
				highlightedIds={comparison ? [comparison.reference.id] : []}
				{disabled}
				selectable={!answerDisabled}
				editable={false}
				showNoteNames={comparison.showNoteNames}
				{noteNaming}
				allowAllKeys
				testIdPrefix={`${testIdPrefix}-key`}
				containerTestId="visual-comparison-keyboard"
				onNoteSelect={(note: RepresentationNote) => answer(note.id)}
			/>
		{:else}
			<div class="flex flex-wrap gap-1.5" role="group" aria-label={m.quiz_your_answer()}>
				{#each options as option (option.id)}
					<AnswerButton
						tone={optionTone(option.id)}
						aria-pressed={selectedNoteId === option.id}
						disabled={answerDisabled}
						data-testid={`choice-${option.id}`}
						onclick={() => answer(option.id)}
					>
						{#if spelledNoteFromId(option.id)}
							<NoteName note={option.id} naming={noteNaming} />
						{:else}
							{optionLabel(option)}
						{/if}
					</AnswerButton>
				{/each}
			</div>
		{/if}
		{#if isCorrect || isIncorrect}
			<div
				class={['mt-3 flex flex-col gap-1 text-sm font-medium', answerFeedbackTextClass(isCorrect)]}
				data-testid="quiz-feedback"
				data-correct={isCorrect ? 'true' : 'false'}
			>
				<p>
					{isCorrect
						? mode === 'quiz'
							? m.quiz_feedback_correct()
							: m.question_feedback_correct()
						: mode === 'quiz'
							? m.quiz_feedback_incorrect()
							: m.question_feedback_incorrect()}
				</p>
			</div>
		{/if}
	</div>
</div>
