<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		buildRhythmTimeline,
		getRhythmPatternDurationSeconds,
		RHYTHM_TEMPO_MAX,
		RHYTHM_TEMPO_MIN,
		rhythmValueNotation,
		sumRhythmBeats,
		type RhythmTimbreId,
		type RhythmTimelineSegment,
		type RhythmValueSpec
	} from '#lib/domain/index.ts';
	import { rhythmValueLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getAudioPort, getClockPort } from '#lib/audio/ports.ts';

	let {
		values,
		tempo = 80,
		timbre = undefined,
		notation = false,
		oninteract,
		onRemove,
		testId = 'rhythm-sequence',
		showMeta = true
	}: {
		values: readonly RhythmValueSpec[];
		tempo?: number;
		timbre?: RhythmTimbreId;
		notation?: boolean;
		oninteract?: () => void;
		onRemove?: (index: number) => void;
		testId?: string;
		showMeta?: boolean;
	} = $props();

	const audio = getAudioPort();
	const clock = getClockPort();
	let playing = $state(false);
	let progress = $state(0);
	let rafId: number | null = null;
	let finishTimer: number | null = null;

	const safeTempo = $derived(Math.min(RHYTHM_TEMPO_MAX, Math.max(RHYTHM_TEMPO_MIN, tempo || 60)));
	const timeline = $derived(buildRhythmTimeline([...values], safeTempo));
	const totalBeats = $derived(sumRhythmBeats([...values]));
	const totalSeconds = $derived(getRhythmPatternDurationSeconds([...values], safeTempo));
	const canPlay = $derived(values.length > 0);

	function formatNumber(value: number, digits = 2): string {
		return Number(value.toFixed(digits)).toString();
	}

	function segmentLabel(segment: RhythmTimelineSegment): string {
		if (notation) return rhythmValueLabel(segment.value);
		if (segment.durationBeats === 1) return m.rhythm_beat_single();
		return m.rhythm_beats_value({ beats: formatNumber(segment.durationBeats) });
	}

	function clearTimers() {
		if (rafId !== null) {
			clock.cancelAnimationFrame(rafId);
		}
		rafId = null;
		if (finishTimer !== null) clock.clearTimeout(finishTimer);
		finishTimer = null;
	}

	function stop() {
		clearTimers();
		playing = false;
		progress = 0;
	}

	function finish() {
		clearTimers();
		playing = false;
		progress = 0;
	}

	function toggle() {
		if (playing) {
			stop();
			return;
		}
		if (!canPlay) return;
		oninteract?.();
		const duration = totalSeconds;
		if (duration <= 0) return;
		playing = true;
		progress = 0;
		audio.playRhythmPattern([...values], safeTempo, timbre ? { timbre } : undefined);
		const startedAt = clock.now();
		const tick = (now: number) => {
			const ratio = Math.min(1, (now - startedAt) / 1000 / duration);
			progress = ratio;
			if (ratio < 1) {
				rafId = clock.requestAnimationFrame(tick);
			} else {
				finish();
			}
		};
		rafId = clock.requestAnimationFrame(tick);
		finishTimer = clock.setTimeout(finish, duration * 1000 + 120);
	}

	onDestroy(() => {
		stop();
	});
</script>

<div class="flex flex-col gap-2" data-testid={testId} data-playing={playing ? 'true' : 'false'}>
	<div
		class="relative flex h-16 w-full overflow-hidden rounded-lg border bg-muted/30"
		data-testid={`${testId}-track`}
	>
		{#each timeline as segment (segment.index)}
			{#if onRemove}
				<button
					type="button"
					class="flex h-full min-w-0 flex-1 cursor-default flex-col items-center justify-center gap-0.5 overflow-hidden border-r border-border/70 bg-card/70 px-1 text-center text-xs last:border-r-0 hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
					style={`flex-grow: ${segment.durationBeats}; flex-basis: 0;`}
					data-testid={`${testId}-segment-${segment.index}`}
					data-value={segment.value.value}
					aria-label={m.rhythm_remove_value({ value: segmentLabel(segment) })}
					onclick={() => onRemove(segment.index)}
				>
					{#if notation}
						<span class="text-2xl leading-none" aria-hidden="true">
							{rhythmValueNotation(segment.value)}
						</span>
					{/if}
					<span class="max-w-full truncate text-[10px] leading-tight text-muted-foreground">
						{segmentLabel(segment)}
					</span>
				</button>
			{:else}
				<div
					class="flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-0.5 overflow-hidden border-r border-border/70 bg-card/70 px-1 text-center text-xs last:border-r-0"
					style={`flex-grow: ${segment.durationBeats}; flex-basis: 0;`}
					data-testid={`${testId}-segment-${segment.index}`}
					data-value={segment.value.value}
				>
					{#if notation}
						<span class="text-2xl leading-none" aria-hidden="true">
							{rhythmValueNotation(segment.value)}
						</span>
					{/if}
					<span class="max-w-full truncate text-[10px] leading-tight text-muted-foreground">
						{segmentLabel(segment)}
					</span>
				</div>
			{/if}
		{/each}
		{#if playing}
			<div
				class="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-primary shadow-sm"
				style={`left: ${(progress * 100).toFixed(2)}%`}
				data-testid={`${testId}-playhead`}
				aria-hidden="true"
			></div>
		{/if}
	</div>

	<div class="flex flex-wrap items-center justify-between gap-2">
		<Button
			variant="outline"
			size="sm"
			class="cursor-pointer active:scale-[0.98] active:bg-accent"
			disabled={!canPlay}
			aria-pressed={playing}
			onclick={toggle}
			data-testid={`${testId}-play`}
		>
			{playing ? m.rhythm_stop() : m.rhythm_play()}
		</Button>
		{#if showMeta}
			<span class="text-xs text-muted-foreground tabular-nums" data-testid={`${testId}-total`}>
				{m.rhythm_pattern_total({
					beats: formatNumber(totalBeats),
					seconds: totalSeconds.toFixed(2)
				})}
			</span>
		{/if}
	</div>
</div>
