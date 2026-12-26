<script lang="ts">
	import NoteName from '#lib/components/NoteName.svelte';
	import AnswerButton from './AnswerButton.svelte';
	import { answerFeedbackTextClass } from './answer-button-tone.ts';
	import PianoKeyboard from './representations/PianoKeyboard.svelte';
	import PianoRoll from './representations/PianoRoll.svelte';
	import StaffNotation from './representations/StaffNotation.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		formatNoteName,
		isAnswerControlCompatible,
		normalizeRepresentation,
		spelledNoteFromId,
		type NoteNaming,
		type Representation
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { RepresentationNote } from './representations/piano-layout.ts';

	let {
		notes,
		representation = 'keyboard',
		selectedIds = [],
		expectedIds = [],
		readonly = false,
		disabled = false,
		showNoteNames = true,
		noteNaming = 'letters',
		showValidate = true,
		testIdPrefix = 'chord',
		onSelect,
		onValidate,
		class: className = ''
	}: {
		notes: readonly RepresentationNote[];
		representation?: Representation;
		selectedIds?: readonly string[];
		expectedIds?: readonly string[];
		readonly?: boolean;
		disabled?: boolean;
		showNoteNames?: boolean;
		noteNaming?: NoteNaming;
		showValidate?: boolean;
		testIdPrefix?: string;
		onSelect?: (selectedIds: string[]) => void;
		onValidate?: (selectedIds: string[], correct: boolean) => void;
		class?: string;
	} = $props();

	let localSelected = $derived<string[]>([...selectedIds]);
	let verdict = $state<'idle' | 'correct' | 'incorrect'>('idle');

	const canonical = $derived(normalizeRepresentation(representation));
	const compatible = $derived(isAnswerControlCompatible('chord-selector', representation));
	const locked = $derived(disabled || readonly);

	const staffNotes = $derived(
		notes.map((note) => {
			const spelled = spelledNoteFromId(note.id);
			return {
				id: note.id,
				name: spelled?.letter ?? note.name.charAt(0),
				accidental: spelled?.accidental ?? 0,
				octave: note.octave
			};
		})
	);

	function toggle(noteId: string) {
		if (locked) return;
		const next = localSelected.includes(noteId)
			? localSelected.filter((candidate) => candidate !== noteId)
			: [...localSelected, noteId];
		localSelected = next;
		verdict = 'idle';
		onSelect?.(next);
	}

	function validate() {
		if (locked) return;
		const expected = new Set(expectedIds);
		const selected = new Set(localSelected);
		const correct =
			expected.size === selected.size &&
			[...expected].every((candidate) => selected.has(candidate));
		verdict = correct ? 'correct' : 'incorrect';
		onValidate?.(localSelected, correct);
	}
</script>

<div
	class={['flex flex-col gap-3', className]}
	data-testid={`${testIdPrefix}-control`}
	data-readonly={readonly ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
>
	{#if !compatible}
		<p class="text-sm font-medium text-destructive" data-testid="chord-selector-incompatible">
			{m.answer_control_incompatible()}
		</p>
	{:else if canonical === 'keyboard'}
		<PianoKeyboard
			{notes}
			selectedIds={localSelected}
			{readonly}
			{disabled}
			{showNoteNames}
			{noteNaming}
			showSelectionOrder
			testIdPrefix={`${testIdPrefix}-key`}
			containerTestId={`${testIdPrefix}-keyboard`}
			onNoteSelect={(note: RepresentationNote) => toggle(note.id)}
		/>
	{:else if canonical === 'piano-roll'}
		<PianoRoll
			{notes}
			selectedIds={localSelected}
			{readonly}
			{disabled}
			{showNoteNames}
			{noteNaming}
			testIdPrefix={`${testIdPrefix}-cell`}
			containerTestId={`${testIdPrefix}-roll`}
			onNoteSelect={(note: RepresentationNote) => toggle(note.id)}
		/>
	{:else if canonical === 'staff'}
		<StaffNotation
			notes={staffNotes}
			selectedIds={localSelected}
			{readonly}
			{disabled}
			containerTestId={`${testIdPrefix}-staff`}
			onNoteSelect={(noteId: string) => toggle(noteId)}
		/>
	{:else}
		<div class="flex flex-wrap gap-1.5" role="group" data-testid={`${testIdPrefix}-notes`}>
			{#each notes as note (note.id)}
				<AnswerButton
					tone={localSelected.includes(note.id) ? 'selected' : 'default'}
					aria-pressed={localSelected.includes(note.id)}
					aria-label={formatNoteName(note.id, noteNaming)}
					{disabled}
					data-testid={`${testIdPrefix}-note-${note.id}`}
					onclick={() => toggle(note.id)}
				>
					{#if canonical === 'degrees' && note.degree !== undefined}
						{note.degree}
					{:else if canonical === 'solfege'}
						{note.solfege}
					{:else}
						<NoteName note={note.name} naming={noteNaming} />
					{/if}
				</AnswerButton>
			{/each}
		</div>
	{/if}

	{#if showValidate && compatible}
		<div class="flex flex-wrap items-center gap-3">
			<Button
				size="sm"
				disabled={locked}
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
