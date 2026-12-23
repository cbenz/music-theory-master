<script lang="ts">
	import { quizScoreFor, type QuizAttempt } from './quiz-engine.svelte.ts';

	let {
		attempts,
		extraTaps,
		toleranceBeats,
		toleranceMs
	}: {
		attempts: QuizAttempt[];
		extraTaps: number[];
		toleranceBeats: number;
		toleranceMs: number;
	} = $props();

	const WIDTH = 360;
	const HEIGHT = 156;
	const BASE_Y = 116;
	const TOP_Y = 28;
	const CENTER_X = 180;
	const HALF_WIDTH = 130;

	function xForError(errorBeats: number): number {
		const clamped = Math.max(-toleranceBeats, Math.min(toleranceBeats, errorBeats));
		return CENTER_X + (clamped / toleranceBeats) * HALF_WIDTH;
	}

	function yForScore(score: number): number {
		return BASE_Y - (Math.max(0, Math.min(100, score)) / 100) * (BASE_Y - TOP_Y);
	}

	const curve = $derived.by(() => {
		const points: { x: number; y: number }[] = [];
		for (let step = 0; step <= 72; step += 1) {
			const error = -toleranceBeats + (2 * toleranceBeats * step) / 72;
			points.push({
				x: CENTER_X + (error / toleranceBeats) * HALF_WIDTH,
				y: yForScore(quizScoreFor(error, toleranceBeats))
			});
		}
		const line = points
			.map(
				(point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`
			)
			.join(' ');
		const area = `${line} L ${CENTER_X + HALF_WIDTH} ${BASE_Y} L ${CENTER_X - HALF_WIDTH} ${BASE_Y} Z`;
		return { line, area };
	});

	const markers = $derived(
		attempts
			.filter((attempt) => attempt.errorBeats !== null)
			.map((attempt) => ({
				target: attempt.target,
				x: xForError(attempt.errorBeats ?? 0),
				y: yForScore(attempt.score),
				status: attempt.status
			}))
	);

	const extraMarkers = $derived(
		extraTaps.map((tap, index) => ({
			id: `extra-${index}-${tap}`,
			y: BASE_Y + 8 + (index % 3) * 5
		}))
	);
</script>

<div class="space-y-1">
	<svg
		viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
		class="h-auto w-full"
		role="img"
		aria-label="Courbe de précision en cloche des frappes"
	>
		<path d={curve.area} fill="var(--primary)" opacity="0.1" />
		<path
			d={curve.line}
			fill="none"
			stroke="var(--primary)"
			stroke-width="2"
			pointer-events="none"
		/>
		<line
			x1={CENTER_X - HALF_WIDTH}
			y1={BASE_Y}
			x2={CENTER_X + HALF_WIDTH}
			y2={BASE_Y}
			stroke="var(--border)"
			stroke-width="1"
		/>
		<line
			x1={CENTER_X}
			y1={TOP_Y - 6}
			x2={CENTER_X}
			y2={BASE_Y}
			stroke="var(--border)"
			stroke-dasharray="3 4"
			stroke-width="1"
		/>
		<line
			x1={CENTER_X - HALF_WIDTH}
			y1={TOP_Y}
			x2={CENTER_X - HALF_WIDTH}
			y2={BASE_Y}
			stroke="var(--border)"
			stroke-dasharray="2 4"
			stroke-width="1"
		/>
		<line
			x1={CENTER_X + HALF_WIDTH}
			y1={TOP_Y}
			x2={CENTER_X + HALF_WIDTH}
			y2={BASE_Y}
			stroke="var(--border)"
			stroke-dasharray="2 4"
			stroke-width="1"
		/>

		{#each markers as marker (marker.target)}
			<circle
				cx={marker.x}
				cy={marker.y}
				r="5"
				class={[
					marker.status === 'hit'
						? 'fill-emerald-600'
						: marker.status === 'early'
							? 'fill-amber-500'
							: 'fill-destructive'
				]}
				stroke="var(--card)"
				stroke-width="2"
			/>
		{/each}

		{#each extraMarkers as marker (marker.id)}
			<line
				x1={CENTER_X - 4}
				y1={marker.y}
				x2={CENTER_X + 4}
				y2={marker.y}
				stroke="var(--muted-foreground)"
				stroke-width="2"
			/>
		{/each}

		<text
			x={CENTER_X - HALF_WIDTH}
			y={BASE_Y + 24}
			text-anchor="start"
			class="fill-muted-foreground text-[10px]"
		>
			−{Math.round(toleranceMs)} ms · en avance
		</text>
		<text
			x={CENTER_X + HALF_WIDTH}
			y={BASE_Y + 24}
			text-anchor="end"
			class="fill-muted-foreground text-[10px]"
		>
			en retard · +{Math.round(toleranceMs)} ms
		</text>
		<text
			x={CENTER_X}
			y={BASE_Y + 24}
			text-anchor="middle"
			class="fill-muted-foreground text-[10px]"
		>
			à l’heure
		</text>
	</svg>
	<p class="text-[11px] text-muted-foreground">
		La note d'une frappe suit une gaussienne centrée sur la cible ; la précision requise est de ±{Math.round(
			toleranceMs
		)} ms. Vert : à l'heure · orange : léger écart · rouge : écart marqué · gris : hors précision.
		{#if extraTaps.length > 0}
			· {extraTaps.length} frappe(s) hors précision.
		{/if}
	</p>
</div>
