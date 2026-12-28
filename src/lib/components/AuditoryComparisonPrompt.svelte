<script lang="ts">
	import { Play } from '@lucide/svelte';
	import AnswerButton from './AnswerButton.svelte';
	import { answerFeedbackTextClass, type AnswerButtonTone } from './answer-button-tone.ts';
	import NoteName from './NoteName.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { getAudioPort, type Playback } from '#lib/audio/ports.ts';
	import {
		getAuditoryComparison,
		type NoteNaming,
		type Question,
		type QuizQuestionState
	} from '#lib/domain/index.ts';
	import { optionText } from '#lib/i18n/labels.ts';
	import { questionParameters } from '#lib/i18n/question-labels.ts';
	import type { ChoiceOption } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	type AnswerButtonToneValue = AnswerButtonTone;

	let {
		question,
		questionState,
		noteNaming = 'letters',
		disabled = false,
		mode = 'quiz',
		testIdPrefix = 'auditory',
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

	const audio = getAudioPort();
	const comparison = $derived(getAuditoryComparison(question));
	const evaluation = $derived(questionState.evaluation);
	const isCorrect = $derived(evaluation.correct === true);
	const isIncorrect = $derived(evaluation.correct === false);
	const isAnswered = $derived(
		evaluation.status !== 'unanswered' ||
			(questionState.answer !== undefined &&
				questionState.answer !== null &&
				questionState.answer !== '')
	);
	const expectedChoiceId = $derived(String(question.expectedAnswer.value));
	const selectedChoice = $derived(
		typeof questionState.answer === 'string' ? questionState.answer : null
	);
	const options = $derived.by((): ChoiceOption[] => {
		const configured = questionParameters(question).options;
		if (Array.isArray(configured) && configured.length > 0) return configured;
		return [
			{ id: 'first', messageKey: 'quiz_answer_first' },
			{ id: 'second', messageKey: 'quiz_answer_second' },
			{ id: 'equal', messageKey: 'quiz_answer_equal' }
		];
	});

	let consumedQuestionId = $state<string | null>(null);
	const audioConsumed = $derived(consumedQuestionId === question.id);
	const audioGated = $derived(
		!audioConsumed && questionState.attempts === 0 && evaluation.status === 'unanswered'
	);
	const answerDisabled = $derived(disabled || isCorrect || audioGated);

	function hideNames(): boolean {
		return !isAnswered;
	}

	function noteLabel(position: 1 | 2): string {
		return m.notes_note_pitch_note_label({ position });
	}

	function playLabel(position: 1 | 2): string {
		return m.notes_note_pitch_play_note_label({ position });
	}

	function playIndividualNote(position: 1 | 2) {
		if (disabled || !comparison) return;
		const note = position === 1 ? comparison.first : comparison.second;
		audio.playNote({ frequencyHz: note.frequencyHz, midi: note.midi });
	}

	function afterPlayback(playback: Playback | null | undefined) {
		if (!playback) return;
		if (!playback.played) {
			consumedQuestionId = question.id;
			return;
		}
		void playback.completed.then(() => {
			consumedQuestionId = question.id;
		});
	}

	function playBoth() {
		if (disabled || !comparison) return;
		const playback = audio.playPitchSequence([
			{ frequencyHz: comparison.first.frequencyHz, midi: comparison.first.midi },
			{ frequencyHz: comparison.second.frequencyHz, midi: comparison.second.midi }
		]);
		afterPlayback(playback);
	}

	function answer(value: unknown) {
		if (answerDisabled) return;
		onAnswer(value);
	}

	function optionLabel(option: ChoiceOption): string {
		return optionText(option, { question, noteNaming });
	}

	function optionTone(optionId: string): AnswerButtonToneValue {
		if (selectedChoice === optionId) {
			if (isCorrect) return 'correct';
			if (isIncorrect) return 'incorrect';
			return 'selected';
		}
		if (mode === 'quiz' && isIncorrect && expectedChoiceId === optionId) return 'correct';
		return 'default';
	}
</script>

<div class="flex flex-col gap-4" data-testid="auditory-comparison-prompt">
	<div
		class="flex flex-wrap items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/40 p-4"
		data-testid="auditory-prompt-controls"
	>
		<Button
			variant="secondary"
			size="sm"
			disabled={disabled || !comparison}
			aria-label={playLabel(1)}
			data-testid={`${testIdPrefix}-note-1`}
			onclick={() => playIndividualNote(1)}
		>
			<Play class="h-4 w-4" aria-hidden="true" />
			{#if hideNames() || !comparison}
				{noteLabel(1)}
			{:else}
				<NoteName note={comparison.first.id} naming={noteNaming} />
			{/if}
		</Button>
		<Button
			variant="secondary"
			size="sm"
			disabled={disabled || !comparison}
			aria-label={playLabel(2)}
			data-testid={`${testIdPrefix}-note-2`}
			onclick={() => playIndividualNote(2)}
		>
			<Play class="h-4 w-4" aria-hidden="true" />
			{#if hideNames() || !comparison}
				{noteLabel(2)}
			{:else}
				<NoteName note={comparison.second.id} naming={noteNaming} />
			{/if}
		</Button>
		<Button
			variant="secondary"
			size="sm"
			disabled={disabled || !comparison}
			data-testid={`${testIdPrefix}-play-both`}
			onclick={playBoth}
		>
			<Play class="h-4 w-4" aria-hidden="true" />
			{m.notes_note_pitch_play_both()}
		</Button>
	</div>

	<div class="rounded-xl border bg-card p-5 shadow-sm" data-testid="response-card">
		<h3 class="mb-3 text-sm font-semibold">{m.quiz_your_answer()}</h3>
		<div class="flex flex-wrap gap-1.5" role="group" aria-label={m.quiz_your_answer()}>
			{#each options as option (option.id)}
				<AnswerButton
					tone={optionTone(option.id)}
					aria-pressed={selectedChoice === option.id}
					disabled={answerDisabled}
					data-testid={`choice-${option.id}`}
					onclick={() => answer(option.id)}
				>
					{optionLabel(option)}
				</AnswerButton>
			{/each}
		</div>
		{#if audioGated}
			<p class="mt-3 text-sm text-muted-foreground" data-testid="quiz-audio-gate">
				{m.quiz_audio_listen_first()}
			</p>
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
