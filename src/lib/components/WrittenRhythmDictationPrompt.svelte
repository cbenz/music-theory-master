<script lang="ts">
	import { untrack } from 'svelte';
	import { Play } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { NativeSelect } from '#lib/components/ui/native-select/index.ts';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import {
		RHYTHM_TIMBRES,
		WRITTEN_RHYTHM_DICTATION_TEMPO,
		writtenRhythmDictationValues,
		type Question,
		type RhythmTimbreId
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { timbreLabel } from './rhythm/rhythm-track-ui.ts';
	import { DEFAULT_DICTATION_TIMBRE } from './rhythm/dictation-percussion.ts';

	let {
		question,
		disabled = false,
		timbre = DEFAULT_DICTATION_TIMBRE,
		onTimbreChange,
		onAudioConsumed
	}: {
		question: Question;
		disabled?: boolean;
		timbre?: RhythmTimbreId;
		onTimbreChange?: (timbre: RhythmTimbreId) => void;
		onAudioConsumed?: () => void;
	} = $props();

	const audio = getAudioPort();
	let selectedTimbre = $state<RhythmTimbreId>(untrack(() => timbre));

	function handleTimbreChange(value: string): void {
		if (!RHYTHM_TIMBRES.some((item) => item.id === value)) return;
		selectedTimbre = value as RhythmTimbreId;
		onTimbreChange?.(selectedTimbre);
	}

	function playRhythm() {
		const values = writtenRhythmDictationValues(question);
		if (values.length === 0) return;
		const playback = audio.playRhythmPattern(values, WRITTEN_RHYTHM_DICTATION_TEMPO, {
			timbre: selectedTimbre
		});
		if (!playback.played) return;
		void playback.completed.then(() => {
			onAudioConsumed?.();
		});
	}
</script>

<div
	class="flex flex-col gap-3 rounded-lg border border-dashed bg-muted/40 p-4"
	data-testid="written-rhythm-dictation-prompt"
	data-timbre={selectedTimbre}
>
	<div class="flex flex-wrap items-end justify-center gap-3">
		<Button
			variant="outline"
			size="sm"
			class="cursor-pointer active:scale-[0.98] active:bg-accent"
			{disabled}
			onclick={playRhythm}
			data-testid="written-rhythm-dictation-play"
		>
			<Play class="h-4 w-4" aria-hidden="true" />
			{m.dictation_play_rhythm()}
		</Button>
		<label class="flex flex-col gap-1 text-xs text-muted-foreground">
			<span>{m.dictation_percussion_sound()}</span>
			<NativeSelect
				class="h-8 text-xs"
				value={selectedTimbre}
				aria-label={m.dictation_percussion_sound()}
				data-testid="written-rhythm-dictation-timbre"
				onchange={(event: Event & { currentTarget: HTMLSelectElement }) =>
					handleTimbreChange(event.currentTarget.value)}
			>
				{#each RHYTHM_TIMBRES as option (option.id)}
					<option value={option.id}>{timbreLabel(option.id)}</option>
				{/each}
			</NativeSelect>
		</label>
	</div>
</div>
