<script module lang="ts">
	let timelineSequence = 0;
</script>

<script lang="ts">
	import {
		RHYTHM_TAPPING_BEATS,
		RHYTHM_TAPPING_TARGET_BEATS,
		type RhythmTappingAttempt,
		type RhythmTappingRun
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		runs,
		currentAttempts,
		currentExtraTaps = [],
		phase = 0,
		playing = false,
		finished = false,
		toleranceBeats,
		testId = 'rhythm-tapping-timeline'
	}: {
		runs: readonly RhythmTappingRun[];
		currentAttempts: readonly RhythmTappingAttempt[];
		currentExtraTaps?: readonly number[];
		phase?: number;
		playing?: boolean;
		finished?: boolean;
		toleranceBeats: number;
		testId?: string;
	} = $props();

	const WIDTH = 640;
	const LEFT = 52;
	const RIGHT = 628;
	const TOP = 18;
	const LANE_HEIGHT = 30;
	const LANE_GAP = 8;

	timelineSequence += 1;
	const gradientId = `tap-tolerance-${timelineSequence}`;

	type Lane = {
		id: string;
		index: number | null;
		isTarget: boolean;
		attempts: readonly RhythmTappingAttempt[];
		extraTaps: readonly number[];
	};

	const lanes = $derived.by((): Lane[] => {
		const list: Lane[] = [
			{
				id: 'target',
				index: null,
				isTarget: true,
				attempts: [],
				extraTaps: []
			}
		];
		for (const run of runs) {
			list.push({
				id: `attempt-${run.index}`,
				index: run.index,
				isTarget: false,
				attempts: run.attempts,
				extraTaps: run.extraTaps
			});
		}
		if (!finished) {
			list.push({
				id: `attempt-${runs.length + 1}`,
				index: runs.length + 1,
				isTarget: false,
				attempts: currentAttempts,
				extraTaps: currentExtraTaps
			});
		}
		return list;
	});

	const laneScenes = $derived(
		lanes.map((lane, laneIndex) => ({
			...lane,
			top: laneTop(laneIndex),
			centerY: laneCenter(laneIndex)
		}))
	);

	const margin = $derived(Math.max(0.4, toleranceBeats));
	const minBeat = $derived(-margin);
	const maxBeat = $derived(RHYTHM_TAPPING_BEATS + margin);
	const height = $derived(TOP + lanes.length * (LANE_HEIGHT + LANE_GAP) + 16);
	const beatTicks = $derived(Array.from({ length: RHYTHM_TAPPING_BEATS + 1 }, (_, index) => index));

	function xFor(beat: number): number {
		return LEFT + ((beat - minBeat) / (maxBeat - minBeat)) * (RIGHT - LEFT);
	}

	function laneTop(index: number): number {
		return TOP + index * (LANE_HEIGHT + LANE_GAP);
	}

	function laneCenter(index: number): number {
		return laneTop(index) + LANE_HEIGHT / 2;
	}

	function spanWidth(beats: number): number {
		return (beats / (maxBeat - minBeat)) * (RIGHT - LEFT);
	}

	function tapColor(status: RhythmTappingAttempt['status']): string {
		if (status === 'hit') return 'text-emerald-600';
		if (status === 'early') return 'text-amber-500';
		if (status === 'late') return 'text-destructive';
		return 'text-muted-foreground';
	}
</script>

<svg
	viewBox={`0 0 ${WIDTH} ${height}`}
	class="mx-auto h-auto w-full"
	role="img"
	aria-label={m.rhythm_tapping_timeline_label()}
	data-testid={testId}
>
	<defs>
		<linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
			<stop offset="0" stop-color="var(--color-emerald-500)" stop-opacity="0" />
			<stop offset="0.5" stop-color="var(--color-emerald-500)" stop-opacity="0.38" />
			<stop offset="1" stop-color="var(--color-emerald-500)" stop-opacity="0" />
		</linearGradient>
	</defs>

	{#each beatTicks as beat (beat)}
		<line
			x1={xFor(beat)}
			y1={TOP}
			x2={xFor(beat)}
			y2={height - 14}
			stroke="var(--border)"
			stroke-width="1"
			stroke-dasharray="3 4"
		/>
		<text x={xFor(beat)} y={10} text-anchor="middle" class="fill-muted-foreground text-[9px]">
			{beat + 1}
		</text>
	{/each}

	{#each laneScenes as lane (lane.id)}
		<g
			data-testid={lane.id === 'target' ? `${testId}-target` : `${testId}-lane-${lane.index}`}
			data-run-index={lane.index ?? 'target'}
		>
			<rect
				x="0"
				y={lane.top}
				width={WIDTH}
				height={LANE_HEIGHT}
				rx="6"
				class={lane.isTarget ? 'fill-primary/10' : 'fill-muted/40'}
			/>
			<text
				x="6"
				y={lane.centerY + 3}
				class="fill-muted-foreground text-[9px] font-medium"
				aria-hidden="true"
			>
				{lane.index === null ? m.rhythm_tapping_target_short() : `#${lane.index}`}
			</text>
			<line
				x1={xFor(0)}
				y1={lane.centerY}
				x2={xFor(RHYTHM_TAPPING_BEATS)}
				y2={lane.centerY}
				stroke="var(--border)"
				stroke-width="1.5"
			/>

			{#each RHYTHM_TAPPING_TARGET_BEATS as target (target)}
				<rect
					x={xFor(target) - spanWidth(toleranceBeats)}
					y={lane.top + 2}
					width={spanWidth(toleranceBeats * 2)}
					height={LANE_HEIGHT - 4}
					fill={`url(#${gradientId})`}
					aria-hidden="true"
				/>
				{#if lane.isTarget}
					<circle cx={xFor(target)} cy={lane.centerY} r="5" class="fill-primary" />
				{:else}
					<line
						x1={xFor(target)}
						y1={lane.centerY - 5}
						x2={xFor(target)}
						y2={lane.centerY + 5}
						stroke="var(--muted-foreground)"
						stroke-width="1"
						opacity="0.55"
					/>
				{/if}
			{/each}

			{#if !lane.isTarget}
				{#each lane.attempts as attempt, attemptIndex (attemptIndex)}
					{#if attempt.status === 'missed'}
						<circle
							cx={xFor(attempt.target)}
							cy={lane.centerY}
							r="5"
							fill="none"
							stroke="var(--destructive)"
							stroke-width="1.5"
							opacity="0.75"
						/>
					{:else if attempt.tap !== null}
						<g class={tapColor(attempt.status)}>
							<circle
								cx={xFor(attempt.tap)}
								cy={lane.centerY}
								r="5"
								fill="currentColor"
								stroke="var(--card)"
								stroke-width="1.5"
								data-testid={`${testId}-tap-${lane.index}-${attemptIndex}`}
								data-status={attempt.status}
								data-score={attempt.score}
							/>
						</g>
					{/if}
				{/each}
				{#each lane.extraTaps as tap, tapIndex (tapIndex)}
					<line
						x1={xFor(tap)}
						y1={lane.centerY - 3}
						x2={xFor(tap)}
						y2={lane.centerY + 3}
						stroke="var(--muted-foreground)"
						stroke-width="2"
						opacity="0.7"
					/>
				{/each}
			{/if}
		</g>
	{/each}

	{#if playing && phase >= minBeat && phase <= maxBeat}
		<line
			x1={xFor(phase)}
			y1={TOP}
			x2={xFor(phase)}
			y2={height - 14}
			stroke="var(--destructive)"
			stroke-width="2"
			data-testid={`${testId}-playhead`}
		/>
	{/if}
</svg>
