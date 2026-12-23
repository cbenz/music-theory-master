<script lang="ts">
	import { noteInputButtonClass, type NoteInputTone } from './note-input-styles';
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

	function toneFor(note: NoteName): NoteInputTone {
		if (!selected.includes(note)) return 'default';
		if (verdict === true) return 'correct';
		if (verdict === false) return 'incorrect';
		return 'selected';
	}
</script>

<div
	class="flex flex-wrap gap-1.5"
	role="group"
	aria-label={ariaLabel}
	data-testid={`note-buttons-${prefix}`}
>
	{#each NOTE_NAMES as note (note)}
		<button
			type="button"
			class={noteInputButtonClass(toneFor(note))}
			aria-pressed={selected.includes(note)}
			{disabled}
			data-testid={`note-button-${prefix}-${note}`}
			onclick={() => onnoteclick(note)}
		>
			{note}
		</button>
	{/each}
</div>
