<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { answerFeedbackTextClass } from './answer-button-tone.ts';
	import { createAuditionPlayer } from '#lib/audio/audition-player.svelte.ts';
	import PianoKeyboard from './representations/PianoKeyboard.svelte';
	import PianoRoll from './representations/PianoRoll.svelte';
	import type { RepresentationNote } from './representations/piano-layout.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		evaluateBuilderSelection,
		getBuilderCardinality,
		isAnswerControlCompatible,
		normalizeRepresentation,
		selectBuilderNote,
		type BuilderAnswerControlId,
		type NoteNaming,
		type Representation
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		control,
		notes,
		representation = 'keyboard',
		selectedIds = [],
		expectedIds = [],
		cardinality = undefined,
		disabled = false,
		showNoteNames = true,
		noteNaming = 'letters',
		showSelectionOrder = false,
		showValidate = true,
		testIdPrefix,
		containerTestId = undefined,
		onSelect,
		onValidate,
		class: className = ''
	}: {
		control: BuilderAnswerControlId;
		notes: readonly RepresentationNote[];
		representation?: Representation;
		selectedIds?: readonly string[];
		expectedIds?: readonly string[];
		/** Chord note count; ignored by Note and Interval builders. */
		cardinality?: number;
		disabled?: boolean;
		showNoteNames?: boolean;
		noteNaming?: NoteNaming;
		showSelectionOrder?: boolean;
		showValidate?: boolean;
		testIdPrefix: string;
		/** Override the outer representation container test id. */
		containerTestId?: string;
		onSelect?: (selectedIds: string[]) => void;
		onValidate?: (selectedIds: string[], correct: boolean) => void;
		class?: string;
	} = $props();

	const auditionPlayer = createAuditionPlayer();
	onDestroy(() => auditionPlayer.destroy());
	let localSelected = $state<string[]>(untrack(() => [...selectedIds]));
	let syncedIds = untrack(() => [...selectedIds]);
	$effect(() => {
		const next = [...selectedIds];
		const changed =
			next.length !== syncedIds.length || next.some((id, index) => id !== syncedIds[index]);
		if (!changed) return;
		syncedIds = next;
		localSelected = next;
	});
	let verdict = $state<'idle' | 'correct' | 'incorrect'>('idle');

	const canonical = $derived(normalizeRepresentation(representation));
	const compatible = $derived(isAnswerControlCompatible(control, representation));
	const locked = $derived(disabled);
	const effectiveCardinality = $derived(
		getBuilderCardinality(control, {
			chordCardinality:
				cardinality ??
				(control === 'chord-builder' && expectedIds.length > 0 ? expectedIds.length : undefined)
		})
	);
	const selectionComplete = $derived(localSelected.length === effectiveCardinality);

	function toggle(noteId: string) {
		if (locked) return;
		const next = selectBuilderNote(control, localSelected, noteId, {
			chordCardinality: effectiveCardinality
		});
		const unchanged =
			next.length === localSelected.length &&
			next.every((id, index) => id === localSelected[index]);
		if (unchanged) return;
		localSelected = next;
		syncedIds = [...selectedIds];
		verdict = 'idle';
		onSelect?.(next);
	}

	function validate() {
		if (locked || !compatible || !selectionComplete) return;
		const evaluation = evaluateBuilderSelection(control, localSelected, expectedIds, {
			chordCardinality: effectiveCardinality
		});
		if (evaluation.status === 'unanswered') return;
		const correct = evaluation.correct === true;
		verdict = correct ? 'correct' : 'incorrect';
		onValidate?.(localSelected, correct);
	}
</script>

<div
	class={['flex flex-col gap-3', className]}
	data-testid={`${testIdPrefix}-control`}
	data-disabled={disabled ? 'true' : 'false'}
>
	{#if !compatible}
		<p class="text-sm font-medium text-destructive" data-testid={`${testIdPrefix}-incompatible`}>
			{m.answer_control_incompatible()}
		</p>
	{:else if canonical === 'keyboard'}
		<PianoKeyboard
			{notes}
			selectedIds={localSelected}
			{disabled}
			selectable={!disabled}
			editable={false}
			playable={!disabled}
			pressedIds={auditionPlayer.pressedIds}
			{showNoteNames}
			{noteNaming}
			{showSelectionOrder}
			testIdPrefix={`${testIdPrefix}-key`}
			containerTestId={containerTestId ?? `${testIdPrefix}-keyboard`}
			onNotePressStart={(note: RepresentationNote) => auditionPlayer.press(note)}
			onNotePressEnd={(note: RepresentationNote) => auditionPlayer.release(note.id)}
			onNoteSelect={(note: RepresentationNote) => toggle(note.id)}
		/>
	{:else if canonical === 'piano-roll'}
		<PianoRoll
			{notes}
			selectedIds={localSelected}
			{disabled}
			selectable={!disabled}
			editable={false}
			{showNoteNames}
			{noteNaming}
			testIdPrefix={`${testIdPrefix}-cell`}
			containerTestId={containerTestId ?? `${testIdPrefix}-piano-roll`}
			onNoteSelect={(note: RepresentationNote) => toggle(note.id)}
		/>
	{/if}

	{#if showValidate && compatible}
		<div class="flex flex-wrap items-center gap-3">
			<Button
				size="sm"
				disabled={locked || !selectionComplete}
				onclick={validate}
				data-testid={`${testIdPrefix}-validate`}
			>
				{m.quiz_validate()}
			</Button>
			{#if verdict !== 'idle'}
				<p
					class={['text-sm font-medium', answerFeedbackTextClass(verdict === 'correct')]}
					data-testid={`${testIdPrefix}-feedback`}
					data-correct={verdict === 'correct' ? 'true' : 'false'}
				>
					{verdict === 'correct' ? m.question_feedback_correct() : m.question_feedback_incorrect()}
				</p>
			{/if}
		</div>
	{/if}
</div>
