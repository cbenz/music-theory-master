<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Play } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import PianoRoll from './representations/PianoRoll.svelte';
	import StaffNotation from './representations/StaffNotation.svelte';
	import { rhythmPianoRollEvents, rhythmStaffNotes } from './rhythm/dictation-rhythm.ts';
	import { getAudioPort, getClockPort } from '#lib/audio/ports.ts';
	import {
		TAPPED_RHYTHM_DICTATION_TEMPO,
		createSpelledNote,
		normalizeRepresentation,
		questionPromptHasAudio,
		tappedRhythmDictationExpectedBeats,
		tappedRhythmDictationValues,
		type Question
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		question,
		disabled = false,
		hidden = false,
		onAudioConsumed
	}: {
		question: Question;
		disabled?: boolean;
		hidden?: boolean;
		onAudioConsumed?: () => void;
	} = $props();

	const audio = getAudioPort();
	const clock = getClockPort();
	const rhythmNote = createSpelledNote('C', 0, 4);
	let metronome = $state(true);
	let timers: number[] = [];

	const promptRepresentation = $derived(
		question.promptRepresentation ? normalizeRepresentation(question.promptRepresentation) : 'audio'
	);
	const promptHasAudio = $derived(questionPromptHasAudio(question));
	const values = $derived(tappedRhythmDictationValues(question));
	const staffNotes = $derived(rhythmStaffNotes(values));
	const rollEvents = $derived(rhythmPianoRollEvents(values, rhythmNote));
	const rollDuration = $derived(tappedRhythmDictationExpectedBeats(question));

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
		if (!promptHasAudio) return;
		const rhythmValues = tappedRhythmDictationValues(question);
		if (rhythmValues.length === 0) return;
		clearTimers();
		if (metronome) audio.playMetronomeClick(true);
		const playback = audio.playRhythmPattern(rhythmValues, TAPPED_RHYTHM_DICTATION_TEMPO);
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
	data-prompt-representation={promptRepresentation}
	data-prompt-audio={promptHasAudio ? 'true' : 'false'}
	data-hidden={hidden ? 'true' : 'false'}
>
	{#if hidden}
		<p
			class="text-center text-sm text-muted-foreground"
			data-testid="tapped-rhythm-dictation-prompt-hidden"
		>
			{m.dictation_prompt_hidden()}
		</p>
	{:else if promptRepresentation === 'staff'}
		<div class="flex flex-col gap-1">
			<p class="text-xs font-medium text-muted-foreground">
				{m.dictation_staff_prompt_label()}
			</p>
			<StaffNotation
				notes={staffNotes}
				mode="rhythm"
				clef="none"
				measureCapacityBeats={4}
				selectable={false}
				editable={false}
				containerTestId="tapped-rhythm-dictation-staff-prompt"
			/>
		</div>
	{:else if promptRepresentation === 'piano-roll'}
		<div class="flex flex-col gap-1">
			<p class="text-xs font-medium text-muted-foreground">
				{m.dictation_piano_roll_prompt_label()}
			</p>
			<PianoRoll
				notes={[rhythmNote]}
				events={rollEvents}
				mode="rhythm"
				timeScale="beats"
				beatsPerBar={4}
				duration={rollDuration}
				disabled
				selectable={false}
				editable={false}
				allowResize={false}
				allowMove={false}
				defaultDuration={1}
				snapStep={1}
				testIdPrefix="tapped-rhythm-dictation-piano-roll-prompt-cell"
				containerTestId="tapped-rhythm-dictation-piano-roll-prompt"
			/>
		</div>
	{/if}

	{#if !hidden && promptHasAudio}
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
	{/if}
</div>
