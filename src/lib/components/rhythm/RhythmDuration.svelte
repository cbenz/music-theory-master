<script lang="ts">
	import { untrack } from 'svelte';
	import {
		RHYTHM_TEMPO_MAX,
		RHYTHM_TEMPO_MIN,
		rhythmValueBeats,
		rhythmValueId,
		rhythmValueSeconds,
		type RhythmValueSpec
	} from '#lib/domain/index.ts';
	import { rhythmValueLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import RhythmSequence from './RhythmSequence.svelte';

	const DEFAULT_VALUES: RhythmValueSpec[] = [
		{ value: 'sixteenth' },
		{ value: 'eighth' },
		{ value: 'quarter' },
		{ value: 'half' }
	];

	let {
		values = DEFAULT_VALUES,
		tempo = 60,
		showTempo = true,
		testId = 'rhythm-duration',
		oninteract
	}: {
		values?: readonly RhythmValueSpec[];
		tempo?: number;
		showTempo?: boolean;
		testId?: string;
		oninteract?: () => void;
	} = $props();

	const entries = $derived(values.length > 0 ? values : DEFAULT_VALUES);
	let selectedId = $state(
		untrack(() => rhythmValueId(entries.find((spec) => spec.value === 'quarter') ?? entries[0]))
	);
	let currentTempo = $state(untrack(() => tempo));
	const maxBeats = $derived(Math.max(...entries.map((spec) => rhythmValueBeats(spec)), 1));
	const selected = $derived(
		entries.find((spec) => rhythmValueId(spec) === selectedId) ?? entries[0]
	);

	function formatNumber(value: number, digits = 2): string {
		return Number(value.toFixed(digits)).toString();
	}

	function beatsOf(spec: RhythmValueSpec): number {
		return rhythmValueBeats(spec);
	}

	function secondsOf(spec: RhythmValueSpec): number {
		return rhythmValueSeconds(spec, currentTempo);
	}

	function select(spec: RhythmValueSpec) {
		selectedId = rhythmValueId(spec);
		oninteract?.();
	}

	function handleTempoInput(event: Event & { currentTarget: HTMLInputElement }) {
		currentTempo = Number(event.currentTarget.value);
		oninteract?.();
	}
</script>

<div class="flex flex-col gap-4" data-testid={testId}>
	<div class="flex flex-col gap-2" role="group" aria-label={m.rhythm_duration_label()}>
		{#each entries as spec (rhythmValueId(spec))}
			<button
				type="button"
				class={[
					'flex cursor-default flex-col gap-1.5 rounded-lg border p-2 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
					selectedId === rhythmValueId(spec)
						? 'border-primary bg-primary/5'
						: 'bg-card hover:bg-accent/60'
				].join(' ')}
				aria-pressed={selectedId === rhythmValueId(spec)}
				data-testid={`${testId}-option-${rhythmValueId(spec)}`}
				onclick={() => select(spec)}
			>
				<div class="flex items-center justify-between gap-2 text-sm">
					<span class="font-medium">{rhythmValueLabel(spec)}</span>
					<span class="text-xs text-muted-foreground tabular-nums">
						{beatsOf(spec) === 1
							? m.rhythm_beat_single()
							: m.rhythm_beats_value({ beats: formatNumber(beatsOf(spec)) })}
						· {secondsOf(spec).toFixed(2)} s
					</span>
				</div>
				<div class="h-2 w-full overflow-hidden rounded-full bg-secondary">
					<div
						class="h-full rounded-full bg-primary"
						style={`width: ${((beatsOf(spec) / maxBeats) * 100).toFixed(2)}%`}
						data-testid={`${testId}-bar-${rhythmValueId(spec)}`}
						data-beats={beatsOf(spec)}
					></div>
				</div>
			</button>
		{/each}
	</div>

	<p class="text-sm font-medium" data-testid={`${testId}-selected`}>
		{m.rhythm_duration_selected({
			value: selected ? rhythmValueLabel(selected) : '',
			beats: selected ? formatNumber(rhythmValueBeats(selected)) : '0',
			seconds: selected ? rhythmValueSeconds(selected, currentTempo).toFixed(2) : '0.00',
			tempo: currentTempo
		})}
	</p>

	{#if selected}
		<RhythmSequence
			values={[selected]}
			tempo={currentTempo}
			testId={`${testId}-sequence`}
			{oninteract}
		/>
	{/if}

	{#if showTempo}
		<div class="flex flex-col gap-1.5">
			<div class="flex items-center justify-between gap-2 text-sm">
				<label for={`${testId}-tempo`} class="font-medium text-muted-foreground">
					{m.rhythm_tempo_label()}
				</label>
				<output class="font-semibold tabular-nums" data-testid={`${testId}-tempo-value`}>
					{m.rhythm_tempo_bpm({ tempo: currentTempo })}
				</output>
			</div>
			<input
				id={`${testId}-tempo`}
				type="range"
				min={RHYTHM_TEMPO_MIN}
				max={RHYTHM_TEMPO_MAX}
				step="1"
				value={currentTempo}
				oninput={handleTempoInput}
				class="h-2 w-full cursor-default accent-primary"
				aria-label={m.rhythm_tempo_label()}
				data-testid={`${testId}-tempo`}
			/>
		</div>
	{/if}

	<p class="text-xs text-muted-foreground">{m.rhythm_duration_hint()}</p>
</div>
