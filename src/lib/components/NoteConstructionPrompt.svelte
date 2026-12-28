<script lang="ts">
	import NoteBuilder from './NoteBuilder.svelte';
	import NoteName from './NoteName.svelte';
	import { answerFeedbackTextClass } from './answer-button-tone.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		getNoteConstruction,
		resolveAnswerControlRepresentation,
		spelledNoteFromId,
		type NoteNaming,
		type Question,
		type QuizQuestionState
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	const CHROMATIC_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

	let {
		question,
		questionState,
		noteNaming = 'letters',
		disabled = false,
		mode = 'quiz',
		onAnswer
	}: {
		question: Question;
		questionState: QuizQuestionState;
		noteNaming?: NoteNaming;
		disabled?: boolean;
		mode?: 'quiz' | 'mini-quiz';
		onAnswer: (answer: unknown) => void;
	} = $props();

	const construction = $derived(getNoteConstruction(question));
	const evaluation = $derived(questionState.evaluation);
	const isCorrect = $derived(evaluation.correct === true);
	const isIncorrect = $derived(evaluation.correct === false);
	const answerDisabled = $derived(disabled || isCorrect);
	const builderRepresentation = $derived(
		resolveAnswerControlRepresentation('note-builder', question.representations) ?? 'piano-roll'
	);
	const octaves = $derived(
		construction?.octaves ??
			(construction
				? [
						Math.max(0, construction.reference.octave - 1),
						construction.reference.octave,
						construction.reference.octave + 1
					]
				: [4])
	);
	const builderNotes = $derived(
		octaves.flatMap((octave) =>
			CHROMATIC_NAMES.map((name) => spelledNoteFromId(`${name}${octave}`)).filter(
				(note): note is NonNullable<typeof note> => note !== undefined
			)
		)
	);

	const submittedIds = $derived.by(() => {
		const answer = questionState.answer;
		if (typeof answer === 'string' && answer.length > 0) return [answer];
		if (Array.isArray(answer)) return answer.map((item) => String(item));
		return [];
	});
	let draftQuestionId = $state<string | null>(null);
	let draftIds = $state<string[]>([]);
	const selection = $derived(draftQuestionId === question.id ? draftIds : submittedIds);

	function select(ids: string[]) {
		if (answerDisabled) return;
		draftQuestionId = question.id;
		draftIds = ids;
	}

	function submit() {
		if (answerDisabled || selection.length !== 1) return;
		onAnswer([...selection]);
	}
</script>

<div class="flex flex-col gap-4" data-testid="note-construction-prompt">
	<div
		class="flex flex-wrap items-center justify-center gap-3 rounded-lg border border-dashed bg-muted/40 px-4 py-3"
	>
		<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
			{m.notes_note_pitch_shown_note()}
		</span>
		{#if construction}
			<span
				class="inline-flex h-10 min-w-11 items-center justify-center rounded-full border-2 border-primary px-3 text-sm font-semibold"
				data-testid="visual-reference-note"
			>
				<NoteName note={construction.reference.id} naming={noteNaming} />
			</span>
		{/if}
	</div>

	<div class="rounded-xl border bg-card p-5 shadow-sm" data-testid="response-card">
		<h3 class="mb-3 text-sm font-semibold">{m.quiz_your_answer()}</h3>
		<NoteBuilder
			notes={builderNotes}
			representation={builderRepresentation}
			selectedIds={selection}
			expectedIds={[]}
			disabled={answerDisabled}
			showNoteNames
			{noteNaming}
			showValidate={false}
			testIdPrefix="note-construction-builder"
			onSelect={(ids: string[]) => select(ids)}
		/>
		<div class="mt-3">
			<Button
				size="sm"
				disabled={answerDisabled || selection.length !== 1}
				onclick={submit}
				data-testid="note-construction-validate"
			>
				{m.quiz_validate()}
			</Button>
		</div>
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
