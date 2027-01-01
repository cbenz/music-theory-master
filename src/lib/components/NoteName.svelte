<script lang="ts">
	import { getAudioPort } from '#lib/audio/ports.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		createSpelledNote,
		noteNameParts,
		parseSpelledNoteName,
		spelledNoteFromId,
		type NoteNaming
	} from '#lib/domain/index.ts';

	let {
		note,
		naming = 'letters',
		playable = false,
		class: className = ''
	}: {
		note: string;
		naming?: NoteNaming;
		playable?: boolean;
		class?: string;
	} = $props();

	const parts = $derived(noteNameParts(note, naming));

	function playablePitch(input: string) {
		const trimmed = input.trim();
		const fromId = spelledNoteFromId(trimmed);
		if (fromId) return fromId;
		const match = /^([A-G](?:#*|b*))(-?\d+)?$/.exec(
			trimmed.replaceAll('♯', '#').replaceAll('♭', 'b')
		);
		if (!match) return null;
		const parsed = parseSpelledNoteName(match[1] ?? '');
		if (!parsed) return null;
		const octave = match[2] === undefined ? 4 : Number(match[2]);
		return createSpelledNote(
			parsed.letter,
			parsed.accidental,
			Number.isInteger(octave) ? octave : 4
		);
	}

	function play() {
		if (!playable) return;
		const pitch = playablePitch(note);
		if (!pitch) return;
		getAudioPort().playNote({ frequencyHz: pitch.frequencyHz, midi: pitch.midi });
	}
</script>

{#if playable}
	<Button
		variant="link"
		size="sm"
		class={[
			'note-name h-auto cursor-pointer items-baseline gap-0 rounded-sm bg-transparent p-0 text-[length:inherit] whitespace-nowrap text-inherit underline-offset-2 hover:underline active:translate-y-0',
			className
		]}
		data-note-name={note}
		data-playable="true"
		onclick={play}
	>
		<span data-note-part="base">{parts.base}</span>{#if parts.accidental}<span
				class="note-name-accidental"
				data-note-part="accidental"
			>
				{parts.accidental}
			</span>{/if}{#if parts.octave}<span class="note-name-octave" data-note-part="octave">
				{parts.octave}
			</span>{/if}
	</Button>
{:else}
	<span
		class={['note-name inline-flex items-baseline whitespace-nowrap', className]}
		data-note-name={note}
		data-playable="false"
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
{/if}

<style>
	.note-name-accidental {
		margin-left: 0.1em;
	}

	.note-name-octave {
		margin-left: 0.27em;
	}
</style>
