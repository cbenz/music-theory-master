<script lang="ts">
	import * as ButtonGroup from '#lib/components/ui/button-group/index.ts';
	import AnswerButton from './AnswerButton.svelte';
	import type { AnswerButtonTone } from './answer-button-styles';
	import { NOTE_NAMES, type NoteName } from './mock-questions';

	let {
		selected = [],
		verdict,
		disabled = false,
		prefix = 'note',
		ariaLabel = 'Noms de notes',
		onnoteclick
	}: {
		selected?: readonly NoteName[];
		verdict?: boolean;
		disabled?: boolean;
		prefix?: string;
		ariaLabel?: string;
		onnoteclick: (note: NoteName) => void;
	} = $props();

	function toneFor(note: NoteName): AnswerButtonTone {
		if (!selected.includes(note)) return 'default';
		if (verdict === true) return 'correct';
		if (verdict === false) return 'incorrect';
		return 'selected';
	}
</script>

<ButtonGroup.Root
	class="flex-wrap gap-1.5"
	aria-label={ariaLabel}
	data-testid={`note-buttons-${prefix}`}
>
	{#each NOTE_NAMES as note (note)}
		<AnswerButton
			tone={toneFor(note)}
			aria-pressed={selected.includes(note)}
			{disabled}
			data-testid={`note-button-${prefix}-${note}`}
			onclick={() => onnoteclick(note)}
		>
			{note}
		</AnswerButton>
	{/each}
</ButtonGroup.Root>
