<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Play } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { getAudioPort, getClockPort } from '#lib/audio/ports.ts';
	import StaffNotation from './representations/StaffNotation.svelte';
	import { rhythmStaffSegmentNotes } from './rhythm/dictation-rhythm.ts';
	import {
		LONG_RHYTHM_DICTATION_TEMPO,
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
		onAudioConsumed
	}: {
		question: Question;
		disabled?: boolean;
		onAudioConsumed?: () => void;
	} = $props();

	const audio = getAudioPort();
	const clock = getClockPort();
	const promptRepresentation = $derived(
		question.promptRepresentation ? normalizeRepresentation(question.promptRepresentation) : 'audio'
	);
	const promptHasAudio = $derived(questionPromptHasAudio(question));
	const segments = $derived(longRhythmDictationSegments(question));
	const measureCapacity = $derived(longRhythmDictationMeasureCapacityBeats(question));
	let metronome = $state(true);
	let timers: number[] = [];

	function clearTimers(): void {
		for (const timer of timers) clock.clearTimeout(timer);
		timers = [];
	}

	function scheduleMetronomeTimeouts(): void {
		if (!metronome) return;
		const beatMs = 60000 / LONG_RHYTHM_DICTATION_TEMPO;
		const beats = Math.max(1, Math.round(longRhythmDictationExpectedBeats(question)));
		for (let beat = 1; beat < beats; beat += 1) {
			timers.push(clock.setTimeout(() => audio.playMetronomeClick(false), beat * beatMs));
		}
	}

	function playRhythm() {
		if (!promptHasAudio) return;
		const values = longRhythmDictationValues(question);
		if (values.length === 0) return;
		clearTimers();
		if (metronome) audio.playMetronomeClick(true);
		const playback = audio.playRhythmPattern(values, LONG_RHYTHM_DICTATION_TEMPO);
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
	data-testid="long-rhythm-dictation-prompt"
	data-prompt-representation={promptRepresentation}
	data-prompt-audio={promptHasAudio ? 'true' : 'false'}
>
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
			{#each segments as segment (segment.index)}
				<StaffNotation
					notes={rhythmStaffSegmentNotes(segment.values, {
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
	{/if}

	{#if promptHasAudio}
		<div class="flex flex-wrap items-center justify-center gap-2">
			<Button
				variant="secondary"
				size="sm"
				{disabled}
				onclick={playRhythm}
				data-testid="long-rhythm-dictation-play"
			>
				<Play class="h-4 w-4" aria-hidden="true" />
				{m.dictation_play_rhythm()}
			</Button>
			<Button
				variant={metronome ? 'default' : 'outline'}
				size="sm"
				aria-pressed={metronome}
				onclick={toggleMetronome}
				data-testid="long-rhythm-dictation-metronome"
			>
				{m.dictation_metronome()}
			</Button>
		</div>
	{/if}
</div>
