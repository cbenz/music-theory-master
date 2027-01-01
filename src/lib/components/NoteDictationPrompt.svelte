<script lang="ts">
	import { Play, Square } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import {
		noteDictationExpectedBeats,
		noteDictationPitchesForPrompt,
		type Question
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import {
		playNoteDictationSequence,
		stopNoteDictationPlayback
	} from './note-dictation-playback.ts';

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
	let playing = $state(false);

	function playMelody() {
		const started = playNoteDictationSequence({
			pitches: noteDictationPitchesForPrompt(question),
			beats: noteDictationExpectedBeats(question),
			metronome,
			onCompleted: () => {
				playing = false;
				onAudioConsumed?.();
			}
		});
		playing = started;
	}

	function stopMelody() {
		stopNoteDictationPlayback();
		playing = false;
	}
</script>

<div class="flex flex-wrap justify-center gap-2 p-1" data-testid="note-dictation-prompt">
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
		variant="outline"
		size="sm"
		disabled={disabled || !playing}
		onclick={stopMelody}
		data-testid="note-dictation-stop"
	>
		<Square class="h-4 w-4" aria-hidden="true" />
		{m.dictation_stop_melody()}
	</Button>
	<label for="note-dictation-metronome-switch" class="flex items-center gap-2 text-sm font-medium">
		<Switch
			id="note-dictation-metronome-switch"
			bind:checked={metronome}
			data-testid="note-dictation-metronome"
		/>
		<span>{m.dictation_metronome()}</span>
	</label>
</div>
