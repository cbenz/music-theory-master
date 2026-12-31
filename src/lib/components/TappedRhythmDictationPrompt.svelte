<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Play } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import PianoRoll from './representations/PianoRoll.svelte';
	import StaffNotation from './representations/StaffNotation.svelte';
	import { rhythmPianoRollEvents, rhythmStaffNotes } from './rhythm/dictation-rhythm.ts';
	import { RhythmPromptPlayback } from './rhythm/rhythm-prompt-playback.svelte.ts';
	import { DEFAULT_DICTATION_TIMBRE } from './rhythm/dictation-percussion.ts';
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
	const playback = new RhythmPromptPlayback(audio, clock);
	const rhythmNote = createSpelledNote('C', 0, 4);

	const promptRepresentation = $derived(
		question.promptRepresentation ? normalizeRepresentation(question.promptRepresentation) : 'audio'
	);
	const promptHasAudio = $derived(questionPromptHasAudio(question));
	const values = $derived(tappedRhythmDictationValues(question));
	const staffNotes = $derived(rhythmStaffNotes(values));
	const rollEvents = $derived(rhythmPianoRollEvents(values, rhythmNote));
	const rollDuration = $derived(tappedRhythmDictationExpectedBeats(question));

	function playRhythm() {
		if (!promptHasAudio) return;
		playback.play(tappedRhythmDictationValues(question), {
			tempoBpm: TAPPED_RHYTHM_DICTATION_TEMPO,
			beats: tappedRhythmDictationExpectedBeats(question),
			timbre: DEFAULT_DICTATION_TIMBRE,
			onConsumed: onAudioConsumed
		});
	}

	onDestroy(() => playback.dispose());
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
				variant="outline"
				size="sm"
				{disabled}
				onclick={playRhythm}
				data-testid="tapped-rhythm-dictation-play"
			>
				<Play class="h-4 w-4" aria-hidden="true" />
				{m.dictation_play_rhythm()}
			</Button>
			<label
				for="tapped-rhythm-dictation-metronome-switch"
				class="flex items-center gap-2 text-sm font-medium"
			>
				<Switch
					id="tapped-rhythm-dictation-metronome-switch"
					checked={playback.metronome}
					onCheckedChange={(checked: boolean) => (playback.metronome = checked)}
					data-testid="tapped-rhythm-dictation-metronome"
				/>
				<span>{m.dictation_metronome()}</span>
			</label>
		</div>
	{/if}
</div>
