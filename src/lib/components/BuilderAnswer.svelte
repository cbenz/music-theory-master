<script lang="ts">
	import { untrack } from 'svelte';
	import NoteBuilder from './NoteBuilder.svelte';
	import IntervalBuilder from './IntervalBuilder.svelte';
	import ChordBuilder from './ChordBuilder.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		getBuilderCardinality,
		resolveAnswerControlRepresentation,
		spelledNotesInOctaves,
		type BuilderAnswerControlId,
		type NoteNaming,
		type Question
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		question,
		questionAnswer = undefined,
		noteNaming = 'letters',
		disabled = false,
		testIdPrefix = 'quiz',
		onAnswer
	}: {
		question: Question;
		questionAnswer?: unknown;
		noteNaming?: NoteNaming;
		disabled?: boolean;
		testIdPrefix?: string;
		onAnswer: (answer: unknown) => void;
	} = $props();

	const control = $derived(question.answerControl as BuilderAnswerControlId);
	const representation = $derived(
		resolveAnswerControlRepresentation(control, question.representations) ??
			(question.representations.includes('piano-roll') ? 'piano-roll' : 'keyboard')
	);
	const cardinality = $derived(
		getBuilderCardinality(control, {
			chordCardinality:
				typeof question.parameters?.chordCardinality === 'number'
					? question.parameters.chordCardinality
					: undefined
		})
	);
	const octaveRange = $derived.by(() => {
		const configured = question.parameters?.octaves;
		if (Array.isArray(configured) && configured.length > 0) {
			const values = configured.filter(
				(value): value is number => typeof value === 'number' && Number.isInteger(value)
			);
			if (values.length === configured.length) {
				const min = Math.min(...values);
				const max = Math.max(...values);
				return { start: min, count: max - min + 1 };
			}
		}
		const octaves: number[] = [];
		const generated = question.generated?.object;
		if (generated?.kind === 'note') octaves.push(generated.note.octave);
		if (generated?.kind === 'interval') {
			octaves.push(generated.root.octave, generated.second.octave);
		}
		if (generated?.kind === 'chord') {
			octaves.push(...generated.chord.inversionNotes.map((note) => note.octave));
		}
		const expected = question.expectedAnswer.value;
		if (typeof expected === 'string') {
			const match = /^[A-G][#b]?(-?\d+)$/.exec(expected);
			if (match) {
				const octave = Number(match[1]);
				if (Number.isInteger(octave)) octaves.push(octave);
			}
		}
		if (Array.isArray(expected)) {
			for (const value of expected) {
				if (typeof value === 'string') {
					const match = /^[A-G][#b]?(-?\d+)$/.exec(value);
					if (match) {
						const octave = Number(match[1]);
						if (Number.isInteger(octave)) octaves.push(octave);
					}
				}
			}
		}
		if (octaves.length === 0) return { start: 3, count: 3 };
		const min = Math.max(0, Math.min(...octaves) - 1);
		const max = Math.min(8, Math.max(...octaves) + 1);
		return { start: min, count: max - min + 1 };
	});
	const notes = $derived(spelledNotesInOctaves(octaveRange.start, octaveRange.count));

	function idsFromAnswer(answer: unknown): string[] {
		if (typeof answer === 'string' && answer.length > 0) return [answer];
		if (Array.isArray(answer)) return answer.map((item) => String(item));
		return [];
	}
	let draft = $state<string[]>(untrack(() => idsFromAnswer(questionAnswer)));
	let syncedAnswer = untrack(() => questionAnswer);
	$effect(() => {
		if (questionAnswer === syncedAnswer) return;
		syncedAnswer = questionAnswer;
		draft = idsFromAnswer(questionAnswer);
	});
	const selection = $derived(draft);
	const canValidate = $derived(!disabled && selection.length === cardinality);

	function submit() {
		if (!canValidate) return;
		onAnswer([...selection]);
	}
</script>

{#if control === 'note-builder'}
	<NoteBuilder
		{notes}
		{representation}
		selectedIds={selection}
		{disabled}
		showNoteNames
		{noteNaming}
		showValidate={false}
		testIdPrefix={`${testIdPrefix}-note-builder`}
		onSelect={(ids: string[]) => (draft = ids)}
	/>
{:else if control === 'interval-builder'}
	<IntervalBuilder
		{notes}
		{representation}
		selectedIds={selection}
		{disabled}
		showNoteNames
		{noteNaming}
		showValidate={false}
		testIdPrefix={`${testIdPrefix}-interval-builder`}
		onSelect={(ids: string[]) => (draft = ids)}
	/>
{:else}
	<ChordBuilder
		{notes}
		{representation}
		selectedIds={selection}
		{cardinality}
		{disabled}
		showNoteNames
		{noteNaming}
		showValidate={false}
		testIdPrefix={`${testIdPrefix}-chord-builder`}
		onSelect={(ids: string[]) => (draft = ids)}
	/>
{/if}

<div class="mt-3">
	<Button
		size="sm"
		disabled={!canValidate}
		onclick={submit}
		data-testid={`${testIdPrefix}-builder-validate`}
	>
		{m.quiz_validate()}
	</Button>
</div>
