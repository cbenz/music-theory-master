<script lang="ts">
	import { noteNameParts, type NoteNaming } from '#lib/domain/index.ts';

	let {
		note,
		naming = 'letters',
		class: className = ''
	}: {
		note: string;
		naming?: NoteNaming;
		class?: string;
	} = $props();

	const parts = $derived(noteNameParts(note, naming));
</script>

<span
	class={['note-name inline-flex items-baseline whitespace-nowrap', className]}
	data-note-name={note}
>
	<span data-note-part="base">{parts.base}</span>{#if parts.accidental}<span
			class="note-name-accidental"
			data-note-part="accidental"
		>
			{parts.accidental}
		</span>{/if}{#if parts.octave}<span class="note-name-octave" data-note-part="octave">
			{parts.octave}
		</span>{/if}
</span>

<style>
	.note-name-accidental {
		margin-left: 0.18em;
	}

	.note-name-octave {
		margin-left: 0.27em;
	}
</style>
