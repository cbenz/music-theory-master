<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Play } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import { getAudioPort, getClockPort } from '#lib/audio/ports.ts';
	import PianoRoll from './representations/PianoRoll.svelte';
	import StaffNotation from './representations/StaffNotation.svelte';
	import { rhythmPianoRollEvents, rhythmStaffNotes } from './rhythm/dictation-rhythm.ts';
	import { RhythmPromptPlayback } from './rhythm/rhythm-prompt-playback.svelte.ts';
	import { DEFAULT_DICTATION_TIMBRE } from './rhythm/dictation-percussion.ts';
	import {
		LONG_RHYTHM_DICTATION_TEMPO,
		createSpelledNote,
		longRhythmDictationExpectedBeats,
		longRhythmDictationMeasureCapacityBeats,
		longRhythmDictationSegments,
		longRhythmDictationValues,
		normalizeRepresentation,
		questionPromptHasAudio,
		type Question
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		question,
		disabled = false,
		hidden = false,
		segmentIndex = 0,
		onAudioConsumed
	}: {
		question: Question;
		disabled?: boolean;
		hidden?: boolean;
		segmentIndex?: number;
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
	const memory = $derived((question.timing ?? 'live') === 'memory');
	const segments = $derived(longRhythmDictationSegments(question));
	const visibleSegments = $derived(
		memory ? segments.filter((segment) => segment.index === segmentIndex) : segments
	);
	const measureCapacity = $derived(longRhythmDictationMeasureCapacityBeats(question));

	function playRhythm() {
		if (!promptHasAudio) return;
		playback.play(longRhythmDictationValues(question), {
			tempoBpm: LONG_RHYTHM_DICTATION_TEMPO,
			beats: longRhythmDictationExpectedBeats(question),
			timbre: DEFAULT_DICTATION_TIMBRE,
			onConsumed: onAudioConsumed
		});
	}

	onDestroy(() => playback.dispose());
</script>

<div
	class="flex flex-col gap-3 rounded-lg border border-dashed bg-muted/40 p-4"
	data-testid="long-rhythm-dictation-prompt"
	data-prompt-representation={promptRepresentation}
	data-prompt-audio={promptHasAudio ? 'true' : 'false'}
	data-hidden={hidden ? 'true' : 'false'}
>
	{#if hidden}
		<p
			class="text-center text-sm text-muted-foreground"
			data-testid="long-rhythm-dictation-prompt-hidden"
		>
			{m.dictation_prompt_hidden()}
		</p>
	{:else}
		{#if promptRepresentation === 'staff'}
			<div
				class="flex flex-col gap-2"
				data-testid="long-rhythm-dictation-staff-prompt"
				data-mode="rhythm"
				data-editable="false"
				data-selectable="false"
			>
				<p class="text-xs font-medium text-muted-foreground">
					{m.dictation_long_staff_prompt_label()}
				</p>
				{#each visibleSegments as segment (segment.index)}
					<StaffNotation
						notes={rhythmStaffNotes(segment.values, {
							startBeat: 0,
							idPrefix: `long-rhythm-segment-${segment.index}`
						})}
						mode="rhythm"
						clef="none"
						measureCapacityBeats={measureCapacity}
						measureCount={segment.measureCount}
						selectable={false}
						editable={false}
						containerTestId={`long-rhythm-dictation-staff-prompt-line-${segment.index}`}
					/>
				{/each}
			</div>
		{:else if promptRepresentation === 'piano-roll'}
			<div
				class="flex flex-col gap-2"
				data-testid="long-rhythm-dictation-piano-roll-prompt"
				data-mode="rhythm"
				data-editable="false"
				data-selectable="false"
			>
				<p class="text-xs font-medium text-muted-foreground">
					{m.dictation_piano_roll_prompt_label()}
				</p>
				{#each visibleSegments as segment (segment.index)}
					<PianoRoll
						notes={[rhythmNote]}
						events={rhythmPianoRollEvents(segment.values, rhythmNote)}
						mode="rhythm"
						timeScale="beats"
						beatsPerBar={measureCapacity}
						duration={segment.beats}
						disabled
						selectable={false}
						editable={false}
						allowResize={false}
						allowMove={false}
						defaultDuration={1}
						snapStep={1}
						testIdPrefix={`long-rhythm-dictation-piano-roll-prompt-cell-${segment.index}`}
						containerTestId={`long-rhythm-dictation-piano-roll-prompt-line-${segment.index}`}
					/>
				{/each}
			</div>
		{/if}

		{#if promptHasAudio}
			<div class="flex flex-wrap items-center justify-center gap-2">
				<Button
					variant="outline"
					size="sm"
					{disabled}
					onclick={playRhythm}
					data-testid="long-rhythm-dictation-play"
				>
					<Play class="h-4 w-4" aria-hidden="true" />
					{m.dictation_play_rhythm()}
				</Button>
				<label
					for="long-rhythm-dictation-metronome-switch"
					class="flex items-center gap-2 text-sm font-medium"
				>
					<Switch
						id="long-rhythm-dictation-metronome-switch"
						checked={playback.metronome}
						onCheckedChange={(checked: boolean) => (playback.metronome = checked)}
						data-testid="long-rhythm-dictation-metronome"
					/>
					<span>{m.dictation_metronome()}</span>
				</label>
			</div>
		{/if}
	{/if}
</div>
