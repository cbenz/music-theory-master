<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Play } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { getAudioPort, getClockPort } from '#lib/audio/ports.ts';
	import {
		TAPPED_RHYTHM_DICTATION_TEMPO,
		tappedRhythmDictationExpectedBeats,
		tappedRhythmDictationValues,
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
	const clock = getClockPort();
	let metronome = $state(true);
	let timers: number[] = [];

	function clearTimers(): void {
		for (const timer of timers) clock.clearTimeout(timer);
		timers = [];
	}

	function scheduleMetronomeTimeouts(): void {
		if (!metronome) return;
		const beatMs = 60000 / TAPPED_RHYTHM_DICTATION_TEMPO;
		const beats = Math.max(1, Math.round(tappedRhythmDictationExpectedBeats(question)));
		for (let beat = 1; beat < beats; beat += 1) {
			timers.push(clock.setTimeout(() => audio.playMetronomeClick(false), beat * beatMs));
		}
	}

	function playRhythm() {
		const values = tappedRhythmDictationValues(question);
		if (values.length === 0) return;
		clearTimers();
		if (metronome) audio.playMetronomeClick(true);
		const playback = audio.playRhythmPattern(values, TAPPED_RHYTHM_DICTATION_TEMPO);
		scheduleMetronomeTimeouts();
		if (!playback.played) {
			clearTimers();
			return;
		}
		void playback.completed.then(() => {
			clearTimers();
			onAudioConsumed?.();
		});
	}

	function toggleMetronome() {
		metronome = !metronome;
	}

	onDestroy(() => clearTimers());
</script>

<div
	class="flex flex-col gap-3 rounded-lg border border-dashed bg-muted/40 p-4"
	data-testid="tapped-rhythm-dictation-prompt"
>
	<div class="flex flex-wrap items-center justify-center gap-2">
		<Button
			variant="secondary"
			size="sm"
			{disabled}
			onclick={playRhythm}
			data-testid="tapped-rhythm-dictation-play"
		>
			<Play class="h-4 w-4" aria-hidden="true" />
			{m.dictation_play_rhythm()}
		</Button>
		<Button
			variant={metronome ? 'default' : 'outline'}
			size="sm"
			aria-pressed={metronome}
			onclick={toggleMetronome}
			data-testid="tapped-rhythm-dictation-metronome"
		>
			{m.dictation_metronome()}
		</Button>
	</div>
</div>
