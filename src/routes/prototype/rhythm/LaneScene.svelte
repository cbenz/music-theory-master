<script lang="ts">
	import { BEATS, timbreById, type LaneView } from './rhythm.ts';

	let {
		lanes,
		phase,
		playing,
		progress,
		label
	}: {
		lanes: LaneView[];
		phase: number;
		playing: boolean;
		progress: number;
		label: string;
	} = $props();

	const WIDTH = 640;
	const HEIGHT = 360;
	const LINE_X0 = 64;
	const LINE_X1 = 576;
	const LINE_CENTER_Y = 190;
	const LINE_SPACING = 38;
	const CENTER_X = 320;
	const CENTER_Y = 180;
	const MAX_RADIUS = 116;
	const RADIUS_STEP = 23;

	function lerp(from: number, to: number, t: number): number {
		return from + (to - from) * t;
	}

	function circlePoint(radius: number, s: number): { x: number; y: number } {
		const angle = (-90 + s * 360) * (Math.PI / 180);
		return {
			x: CENTER_X + Math.cos(angle) * radius,
			y: CENTER_Y + Math.sin(angle) * radius
		};
	}

	function pointAt(
		laneIndex: number,
		laneCount: number,
		s: number,
		t: number
	): { x: number; y: number } {
		const lineY = LINE_CENTER_Y + (laneIndex - (laneCount - 1) / 2) * LINE_SPACING;
		const lineX = LINE_X0 + s * (LINE_X1 - LINE_X0);
		const radius = Math.max(26, MAX_RADIUS - laneIndex * RADIUS_STEP);
		const circle = circlePoint(radius, s);
		return {
			x: lerp(lineX, circle.x, t),
			y: lerp(lineY, circle.y, t)
		};
	}

	function outerPoint(laneCount: number, s: number, t: number): { x: number; y: number } {
		const lineY = LINE_CENTER_Y - (laneCount / 2) * LINE_SPACING - 10;
		const lineX = LINE_X0 + s * (LINE_X1 - LINE_X0);
		const circle = circlePoint(MAX_RADIUS + 17, s);
		return {
			x: lerp(lineX, circle.x, t),
			y: lerp(lineY, circle.y, t)
		};
	}

	function pathFor(
		laneIndex: number,
		laneCount: number,
		from: number,
		to: number,
		steps: number,
		t: number
	): string {
		let path = '';
		for (let step = 0; step <= steps; step += 1) {
			const s = from + ((to - from) * step) / steps;
			const point = pointAt(laneIndex, laneCount, s, t);
			path += `${step === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)} `;
		}
		return path;
	}

	function isNear(position: number, threshold = 0.12): boolean {
		if (!playing) return false;
		const direct = Math.abs(phase - position);
		return Math.min(direct, BEATS - direct) < threshold;
	}

	const scene = $derived.by(() => {
		const laneCount = lanes.length;
		const t = Math.min(1, Math.max(0, progress));

		const laneScenes = lanes.map((lane, laneIndex) => {
			const hits = [...new Set(lane.hits)]
				.filter((hit) => hit >= 0 && hit < BEATS)
				.sort((a, b) => a - b);
			const segments = hits.map((start, index) => {
				const end = index + 1 < hits.length ? hits[index + 1] : BEATS;
				return {
					id: `${lane.id}-seg-${start}`,
					path: pathFor(
						laneIndex,
						laneCount,
						start / BEATS,
						end / BEATS,
						Math.max(2, Math.ceil(((end - start) / BEATS) * 72)),
						t
					)
				};
			});
			const points = hits.map((hit, index) => {
				const point = pointAt(laneIndex, laneCount, hit / BEATS, t);
				return {
					id: `${lane.id}-hit-${index}`,
					hit,
					x: point.x,
					y: point.y,
					active: isNear(hit)
				};
			});
			return {
				id: lane.id,
				label: lane.label,
				timbre: timbreById(lane.timbre),
				trackPath: pathFor(laneIndex, laneCount, 0, 1, 72, t),
				segments,
				points
			};
		});

		const beatLabels = [0, 1, 2, 3].map((beat) => {
			const point = outerPoint(laneCount, beat / BEATS, t);
			return { beat, x: point.x, y: point.y };
		});

		const lineX = LINE_X0 + (phase / BEATS) * (LINE_X1 - LINE_X0);
		const circleOuter = circlePoint(MAX_RADIUS + 10, phase / BEATS);
		const playhead = {
			a: {
				x: lerp(lineX, CENTER_X, t),
				y: lerp(52, CENTER_Y, t)
			},
			b: {
				x: lerp(lineX, circleOuter.x, t),
				y: lerp(HEIGHT - 26, circleOuter.y, t)
			}
		};

		return { laneScenes, beatLabels, playhead };
	});
</script>

<svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} class="mx-auto h-auto w-full" role="img" aria-label={label}>
	{#each scene.beatLabels as beatLabel (beatLabel.beat)}
		<text
			x={beatLabel.x}
			y={beatLabel.y}
			text-anchor="middle"
			dominant-baseline="middle"
			class="fill-muted-foreground text-[11px] font-medium"
		>
			{beatLabel.beat + 1}
		</text>
	{/each}

	{#each scene.laneScenes as laneScene (laneScene.id)}
		<g class={laneScene.timbre.textClass}>
			<path
				d={laneScene.trackPath}
				fill="none"
				stroke="currentColor"
				stroke-width="1.5"
				opacity="0.18"
			/>
			{#each laneScene.segments as segment (segment.id)}
				<path
					d={segment.path}
					fill="none"
					stroke="currentColor"
					stroke-width="7"
					stroke-linecap="round"
					opacity="0.42"
				/>
			{/each}
			{#each laneScene.points as point (point.id)}
				<circle
					cx={point.x}
					cy={point.y}
					r={point.active ? 8 : 6}
					fill="currentColor"
					stroke="var(--card)"
					stroke-width="2.5"
				/>
			{/each}
		</g>
	{/each}

	<line
		x1={scene.playhead.a.x}
		y1={scene.playhead.a.y}
		x2={scene.playhead.b.x}
		y2={scene.playhead.b.y}
		stroke="var(--destructive)"
		stroke-width="2.5"
		stroke-linecap="round"
	/>
	<circle cx={scene.playhead.a.x} cy={scene.playhead.a.y} r="3.5" fill="var(--destructive)" />
	<circle
		cx={scene.playhead.b.x}
		cy={scene.playhead.b.y}
		r="4.5"
		fill="var(--destructive)"
		stroke="var(--card)"
		stroke-width="2"
	/>
</svg>
