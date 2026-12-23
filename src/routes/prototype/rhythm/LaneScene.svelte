<script module lang="ts">
	let sceneSequence = 0;
</script>

<script lang="ts">
	import { BEATS, timbreById, type LaneView } from './rhythm.ts';

	let {
		lanes,
		phase,
		playing,
		progress,
		label,
		editable = false,
		showSegments = true,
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
		showSegments?: boolean;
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

	sceneSequence += 1;
	const gradientPrefix = `lane-gradient-${sceneSequence}`;
	const gradientStops = Array.from({ length: 9 }, (_, index) => {
		const offset = index / 8;
		const sigma = 1 / 1.5;
		const edgeWeight = Math.exp(-0.5 * 1.5 ** 2);
		const weight = Math.max(
			0,
			(Math.exp(-0.5 * (offset / sigma) ** 2) - edgeWeight) / (1 - edgeWeight)
		);
		return { offset, opacity: Number((0.45 * weight).toFixed(3)) };
	});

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
			const sourcePoints =
				lane.points ??
				lane.hits.map((hit) => ({
					hit,
					colorClass: undefined as string | undefined
				}));
			const sortedPoints = [...sourcePoints]
				.filter((point) => Number.isFinite(point.hit) && point.hit >= -BEATS && point.hit <= BEATS)
				.sort((a, b) => a.hit - b.hit);
			const hits = [...new Set(sortedPoints.map((point) => point.hit))].sort((a, b) => a - b);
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
			const points = sortedPoints.map((pointSource, index) => {
				const { hit } = pointSource;
				const point = pointAt(laneIndex, laneCount, hit / BEATS, t);
				return {
					id: `${lane.id}-hit-${index}`,
					hit,
					colorClass: pointSource.colorClass ?? null,
					x: point.x,
					y: point.y,
					active: isNear(hit)
				};
			});
			const tolerance = lane.toleranceBeats ?? 0;
			const windows =
				tolerance > 0
					? hits.map((hit, hitIndex) => {
							const fromS = (hit - tolerance) / BEATS;
							const toS = (hit + tolerance) / BEATS;
							const path = pathFor(
								laneIndex,
								laneCount,
								fromS,
								toS,
								Math.max(6, Math.ceil((toS - fromS) * 160)),
								t
							);
							const center = pointAt(laneIndex, laneCount, hit / BEATS, t);
							const startPoint = pointAt(laneIndex, laneCount, fromS, t);
							const endPoint = pointAt(laneIndex, laneCount, toS, t);
							const radius = Math.max(
								1,
								Math.hypot(center.x - startPoint.x, center.y - startPoint.y),
								Math.hypot(center.x - endPoint.x, center.y - endPoint.y)
							);
							return {
								id: `${lane.id}-win-${hitIndex}`,
								path,
								cx: center.x,
								cy: center.y,
								radius
							};
						})
					: [];
			return {
				id: lane.id,
				label: lane.label,
				editable: lane.editable !== false,
				timbre: timbreById(lane.timbre),
				trackPath: pathFor(laneIndex, laneCount, 0, 1, 72, t),
				segments,
				windows,
				points
			};
		});

		const beatLabels = [0, 1, 2, 3].map((beat) => {
			const point = outerPoint(laneCount, beat / BEATS, t);
			return { beat, x: point.x, y: point.y };
		});

		const lineSpan = (laneCount / 2) * LINE_SPACING;
		const lineTicks = [0, 1, 2, 3, 4].map((beat) => ({
			beat,
			x: LINE_X0 + (beat / BEATS) * STRAIGHT_LENGTH,
			y1: LINE_CENTER_Y - lineSpan + 4,
			y2: LINE_CENTER_Y + lineSpan + 12
		}));
		const circleTicks = [
			{
				id: 'vertical',
				x1: CENTER_X,
				y1: CENTER_Y - (MAX_RADIUS + 6),
				x2: CENTER_X,
				y2: CENTER_Y + (MAX_RADIUS + 6)
			},
			{
				id: 'horizontal',
				x1: CENTER_X - (MAX_RADIUS + 6),
				y1: CENTER_Y,
				x2: CENTER_X + (MAX_RADIUS + 6),
				y2: CENTER_Y
			}
		];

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

		return {
			laneScenes,
			beatLabels,
			lineTicks,
			circleTicks,
			lineTickOpacity: 1 - t,
			circleTickOpacity: t,
			playhead
		};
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
	<defs>
		{#each scene.laneScenes as laneScene (laneScene.id)}
			{#each laneScene.windows as window (window.id)}
				<radialGradient
					id={`${gradientPrefix}-${window.id}`}
					gradientUnits="userSpaceOnUse"
					cx={window.cx}
					cy={window.cy}
					r={window.radius}
				>
					{#each gradientStops as stop (stop.offset)}
						<stop
							offset={stop.offset}
							stop-opacity={stop.opacity}
							style="stop-color: var(--color-emerald-600)"
						/>
					{/each}
				</radialGradient>
			{/each}
		{/each}
	</defs>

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

	{#if scene.lineTickOpacity > 0.01}
		<g opacity={scene.lineTickOpacity} pointer-events="none">
			{#each scene.lineTicks as tick (tick.beat)}
				<line
					x1={tick.x}
					y1={tick.y1}
					x2={tick.x}
					y2={tick.y2}
					stroke="var(--border)"
					stroke-width="1.5"
					stroke-dasharray="3 4"
				/>
			{/each}
		</g>
	{/if}

	{#if scene.circleTickOpacity > 0.01}
		<g opacity={scene.circleTickOpacity} pointer-events="none">
			{#each scene.circleTicks as tick (tick.id)}
				<line
					x1={tick.x1}
					y1={tick.y1}
					x2={tick.x2}
					y2={tick.y2}
					stroke="var(--border)"
					stroke-width="1.5"
					stroke-dasharray="4 5"
				/>
			{/each}
		</g>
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
			{#each laneScene.windows as window (window.id)}
				<path
					d={window.path}
					fill="none"
					stroke={`url(#${gradientPrefix}-${window.id})`}
					stroke-width="22"
					stroke-linecap="butt"
					pointer-events="none"
				/>
			{/each}
			{#if showSegments}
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
			{/if}
			{#each laneScene.points as point (point.id)}
				<g class={point.colorClass ?? laneScene.timbre.textClass}>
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
				</g>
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
