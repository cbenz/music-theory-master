<script lang="ts">
	import { Play } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import {
		WRITTEN_RHYTHM_DICTATION_TEMPO,
		writtenRhythmDictationValues,
		type Question
	} from '#lib/domain/index.ts';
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

	function playRhythm() {
		const values = writtenRhythmDictationValues(question);
		if (values.length === 0) return;
		const playback = audio.playRhythmPattern(values, WRITTEN_RHYTHM_DICTATION_TEMPO);
		if (!playback.played) return;
		void playback.completed.then(() => {
			onAudioConsumed?.();
		});
	}
</script>

<div
	class="flex flex-col gap-3 rounded-lg border border-dashed bg-muted/40 p-4"
	data-testid="written-rhythm-dictation-prompt"
>
	<div class="flex justify-center">
		<Button
			variant="secondary"
			size="sm"
			{disabled}
			onclick={playRhythm}
			data-testid="written-rhythm-dictation-play"
		>
			<Play class="h-4 w-4" aria-hidden="true" />
			{m.dictation_play_rhythm()}
		</Button>
	</div>
</div>
