<script lang="ts">
	import { Play } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import { noteDictationPitchesForPrompt, type Question } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		question,
		disabled = false,
		onAudioConsumed
	}: {
		question: Question;
		disabled?: boolean;
		onAudioConsumed?: () => void;
	} = $props();

	const audio = getAudioPort();

	function playMelody() {
		const pitches = noteDictationPitchesForPrompt(question);
		if (pitches.length === 0) return;
		const playback = audio.playPitchSequence(pitches);
		if (!playback.played) return;
		void playback.completed.then(() => {
			onAudioConsumed?.();
		});
	}
</script>

<div
	class="flex flex-col gap-3 rounded-lg border border-dashed bg-muted/40 p-4"
	data-testid="note-dictation-prompt"
>
	<div class="flex justify-center">
		<Button
			variant="outline"
			size="sm"
			class="cursor-pointer active:scale-[0.98] active:bg-accent"
			{disabled}
			onclick={playMelody}
			data-testid="note-dictation-play"
		>
			<Play class="h-4 w-4" aria-hidden="true" />
			{m.dictation_play_melody()}
		</Button>
	</div>
</div>
