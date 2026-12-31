<script lang="ts">
	import { Play } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		noteDictationExpectedBeats,
		noteDictationPitchesForPrompt,
		type Question
	} from '#lib/domain/index.ts';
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

	let metronome = $state(true);

	function playMelody() {
		playNoteDictationSequence({
			pitches: noteDictationPitchesForPrompt(question),
			beats: noteDictationExpectedBeats(question),
			metronome,
			onCompleted: onAudioConsumed
		});
	}
</script>

<div class="flex flex-wrap justify-center gap-2" data-testid="note-dictation-prompt">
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
	<Button
		variant={metronome ? 'default' : 'outline'}
		size="sm"
		aria-pressed={metronome}
		onclick={() => (metronome = !metronome)}
		data-testid="note-dictation-metronome"
	>
		{m.dictation_metronome()}
	</Button>
</div>
