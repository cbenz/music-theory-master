<script lang="ts">
	import { BEATS, timbreById, type LaneView } from './rhythm.ts';

	let {
		lanes,
		phase,
		playing,
		progress,
		label,
		editable = false,
		onAddHit,
		onRemoveHit,
		onMoveHit,
		onPreviewHit
	}: {
		lanes: LaneView[];
		phase: number;
		playing: boolean;
		progress: number;
		label: string;
		editable?: boolean;
		onAddHit?: (laneId: string, position: number) => void;
		onRemoveHit?: (laneId: string, position: number) => void;
		onMoveHit?: (laneId: string, from: number, to: number) => number;
		onPreviewHit?: (laneId: string) => void;
	} = $props();

	const WIDTH = 640;
	const HEIGHT = 360;
	const LINE_X0 = 64;
	const LINE_X1 = 576;
	const STRAIGHT_LENGTH = LINE_X1 - LINE_X0;
	const LINE_CENTER_Y = 190;
	const LINE_SPACING = 38;
	const CENTER_X = 320;
	const CENTER_Y = 180;
	const MAX_RADIUS = 116;
	const RADIUS_STEP = 23;

	let svgElement: SVGSVGElement | undefined = $state();
	let drag = $state<{
		laneId: string;
		original: number;
		current: number;
		moved: boolean;
		startX: number;
		startY: number;
	} | null>(null);

	const canEditHere = $derived(
		editable &&
			Boolean(onAddHit && onRemoveHit && onMoveHit) &&
			(Math.abs(progress) < 0.01 || Math.abs(progress - 1) < 0.01)
	);

	function lerp(from: number, to: number, t: number): number {
		return from + (to - from) * t;
	}

	function laneRadius(laneIndex: number, laneCount: number): number {
		const step =
			laneCount <= 1
				? RADIUS_STEP
				: Math.min(RADIUS_STEP, Math.max(8, (MAX_RADIUS - 24) / (laneCount - 1)));
		return Math.max(24, MAX_RADIUS - laneIndex * step);
	}

	// Curl the straight lane into a circular arc by increasing its curvature
	// from 0 to a full turn. A constant-curvature curve is always a simple arc,
	// so intermediate frames never self-intersect.
	function pointAt(
		laneIndex: number,
		laneCount: number,
		s: number,
		t: number
	): { x: number; y: number } {
		const laneY = LINE_CENTER_Y + (laneIndex - (laneCount - 1) / 2) * LINE_SPACING;
		const radius = laneRadius(laneIndex, laneCount);
		const length = lerp(STRAIGHT_LENGTH, 2 * Math.PI * radius, t);
		const sweep = 2 * Math.PI * t;
		const originX = lerp(LINE_X0, CENTER_X, t);
		const originY = lerp(laneY, CENTER_Y - radius, t);

		if (sweep < 0.0001) {
			return { x: originX + s * length, y: originY };
		}
		const arcRadius = length / sweep;
		return {
			x: originX + arcRadius * Math.sin(sweep * s),
			y: originY + arcRadius * (1 - Math.cos(sweep * s))
		};
	}

	function outerPoint(laneCount: number, s: number, t: number): { x: number; y: number } {
		const lineY = LINE_CENTER_Y - (laneCount / 2) * LINE_SPACING - 10;
		const radius = MAX_RADIUS + 17;
		const length = lerp(STRAIGHT_LENGTH, 2 * Math.PI * radius, t);
		const sweep = 2 * Math.PI * t;
		const originX = lerp(LINE_X0, CENTER_X, t);
		const originY = lerp(lineY, CENTER_Y - radius, t);

		if (sweep < 0.0001) {
			return { x: originX + s * length, y: originY };
		}
		const arcRadius = length / sweep;
		return {
			x: originX + arcRadius * Math.sin(sweep * s),
			y: originY + arcRadius * (1 - Math.cos(sweep * s))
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

	function toViewBox(event: MouseEvent | PointerEvent): { x: number; y: number } | null {
		if (!svgElement) return null;
		const rect = svgElement.getBoundingClientRect();
		if (rect.width === 0 || rect.height === 0) return null;
		return {
			x: ((event.clientX - rect.left) / rect.width) * WIDTH,
			y: ((event.clientY - rect.top) / rect.height) * HEIGHT
		};
	}

	function positionInLine(point: { x: number; y: number }): number {
		return ((point.x - LINE_X0) / STRAIGHT_LENGTH) * BEATS;
	}

	function positionInCircle(point: { x: number; y: number }): number {
		const dx = point.x - CENTER_X;
		const dy = point.y - CENTER_Y;
		const rawAngle = Math.atan2(dy, dx) + Math.PI / 2;
		const angle = ((rawAngle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
		return (angle / (2 * Math.PI)) * BEATS;
	}

	function positionForProgress(point: { x: number; y: number }): number | null {
		if (Math.abs(progress) < 0.01) return positionInLine(point);
		if (Math.abs(progress - 1) < 0.01) return positionInCircle(point);
		return null;
	}

	function radiusForLane(laneIndex: number, laneCount: number): number {
		return laneRadius(laneIndex, laneCount);
	}

	function nearestEditableLane(point: {
		x: number;
		y: number;
	}): { laneIndex: number; lane: LaneView } | null {
		if (lanes.length === 0) return null;
		let best: { laneIndex: number; lane: LaneView; distance: number } | null = null;

		if (Math.abs(progress) < 0.01) {
			for (let index = 0; index < lanes.length; index += 1) {
				const lane = lanes[index];
				if (lane.editable === false) continue;
				const y = LINE_CENTER_Y + (index - (lanes.length - 1) / 2) * LINE_SPACING;
				const distance = Math.abs(point.y - y);
				if (distance <= Math.max(28, LINE_SPACING * 0.75) && (!best || distance < best.distance)) {
					best = { laneIndex: index, lane, distance };
				}
			}
		} else if (Math.abs(progress - 1) < 0.01) {
			const radius = Math.hypot(point.x - CENTER_X, point.y - CENTER_Y);
			for (let index = 0; index < lanes.length; index += 1) {
				const lane = lanes[index];
				if (lane.editable === false) continue;
				const distance = Math.abs(radius - radiusForLane(index, lanes.length));
				if (distance <= Math.max(22, RADIUS_STEP) && (!best || distance < best.distance)) {
					best = { laneIndex: index, lane, distance };
				}
			}
		}

		return best ? { laneIndex: best.laneIndex, lane: best.lane } : null;
	}

	function handleBackgroundClick(event: MouseEvent): void {
		if (!canEditHere || !onAddHit) return;
		const point = toViewBox(event);
		if (!point) return;
		const found = nearestEditableLane(point);
		if (!found) return;
		const position = positionForProgress(point);
		if (position !== null) onAddHit(found.lane.id, position);
	}

	function startDrag(event: PointerEvent, laneId: string, hit: number): void {
		if (!canEditHere || !onRemoveHit || !onMoveHit) return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		event.stopPropagation();
		event.preventDefault();
		drag = {
			laneId,
			original: hit,
			current: hit,
			moved: false,
			startX: event.clientX,
			startY: event.clientY
		};
	}

	function handlePointerMove(event: PointerEvent): void {
		if (!drag) return;
		if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 4) {
			return;
		}
		drag.moved = true;
		const point = toViewBox(event);
		if (!point) return;
		const position = positionForProgress(point);
		if (position === null) return;
		const next = onMoveHit?.(drag.laneId, drag.current, position);
		if (typeof next === 'number' && Math.abs(next - drag.current) > 0.0001) {
			drag.current = next;
		}
	}

	function handlePointerUp(): void {
		if (!drag) return;
		const finished = drag;
		drag = null;
		if (!finished.moved) {
			onRemoveHit?.(finished.laneId, finished.original);
		} else {
			onPreviewHit?.(finished.laneId);
		}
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
				editable: lane.editable !== false,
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

		const lineX = LINE_X0 + (phase / BEATS) * STRAIGHT_LENGTH;
		const circleAngle = (-90 + (phase / BEATS) * 360) * (Math.PI / 180);
		const circleOuter = {
			x: CENTER_X + Math.cos(circleAngle) * (MAX_RADIUS + 10),
			y: CENTER_Y + Math.sin(circleAngle) * (MAX_RADIUS + 10)
		};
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

<svelte:window
	onpointermove={handlePointerMove}
	onpointerup={handlePointerUp}
	onpointercancel={handlePointerUp}
/>

<svg
	bind:this={svgElement}
	viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
	class="mx-auto h-auto w-full"
	role="img"
	aria-label={label}
>
	{#if editable}
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<rect
			x="0"
			y="0"
			width={WIDTH}
			height={HEIGHT}
			fill="transparent"
			pointer-events="all"
			class={canEditHere ? 'cursor-crosshair' : ''}
			role="button"
			tabindex="-1"
			aria-label="Ajouter une frappe sur la piste la plus proche"
			onclick={handleBackgroundClick}
		/>
	{/if}

	{#each scene.beatLabels as beatLabel (beatLabel.beat)}
		<text
			x={beatLabel.x}
			y={beatLabel.y}
			text-anchor="middle"
			dominant-baseline="middle"
			class="pointer-events-none fill-muted-foreground text-[11px] font-medium"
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
				pointer-events="none"
			/>
			{#each laneScene.segments as segment (segment.id)}
				<path
					d={segment.path}
					fill="none"
					stroke="currentColor"
					stroke-width="7"
					stroke-linecap="round"
					opacity="0.42"
					pointer-events="none"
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
					pointer-events="none"
				/>
				{#if canEditHere && laneScene.editable}
					<circle
						cx={point.x}
						cy={point.y}
						r="15"
						fill="transparent"
						pointer-events="all"
						class="cursor-grab touch-none"
						role="button"
						tabindex="-1"
						aria-label={`${laneScene.label} · frappe à ${point.hit} temps`}
						onpointerdown={(event) => startDrag(event, laneScene.id, point.hit)}
					/>
				{/if}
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
		pointer-events="none"
	/>
	<circle
		cx={scene.playhead.a.x}
		cy={scene.playhead.a.y}
		r="3.5"
		fill="var(--destructive)"
		pointer-events="none"
	/>
	<circle
		cx={scene.playhead.b.x}
		cy={scene.playhead.b.y}
		r="4.5"
		fill="var(--destructive)"
		stroke="var(--card)"
		stroke-width="2"
		pointer-events="none"
	/>
</svg>
