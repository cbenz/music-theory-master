<script lang="ts">
	import { Play } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { noteDictationPitchesForPrompt, type Question } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { playNoteDictationSequence } from './note-dictation-playback.ts';

	let {
		question,
		disabled = false,
		onAudioConsumed
	}: {
		question: Question;
		disabled?: boolean;
		onAudioConsumed?: () => void;
	} = $props();

	function playMelody() {
		const pitches = noteDictationPitchesForPrompt(question);
		playNoteDictationSequence(pitches, onAudioConsumed);
	}
</script>

<div class="flex justify-center" data-testid="note-dictation-prompt">
	<Button
		variant="outline"
		size="sm"
		{disabled}
		onclick={playMelody}
		data-testid="note-dictation-play"
	>
		<Play class="h-4 w-4" aria-hidden="true" />
		{m.dictation_play_melody()}
	</Button>
</div>
