<script lang="ts">
	import {
		RHYTHM_EXPLORER_BEATS,
		getRhythmGridStepBeats,
		type RhythmTrack
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { TIMBRE_CLASSES, formatBeatNumber } from './rhythm-track-ui.ts';

	let {
		tracks,
		labelNumbers,
		phase,
		playing,
		progress,
		label,
		onAddHit,
		onRemoveHit,
		onMoveHit,
		onPreviewHit
	}: {
		tracks: readonly RhythmTrack[];
		labelNumbers: readonly number[];
		phase: number;
		playing: boolean;
		progress: number;
		label: string;
		onAddHit: (trackId: string, position: number) => void;
		onRemoveHit: (trackId: string, position: number) => void;
		onMoveHit: (trackId: string, from: number, to: number) => number;
		onPreviewHit: (trackId: string) => void;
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
		trackId: string;
		original: number;
		current: number;
		moved: boolean;
		startX: number;
		startY: number;
	} | null>(null);

	const canEditHere = $derived(Math.abs(progress) < 0.01 || Math.abs(progress - 1) < 0.01);

	function lerp(from: number, to: number, t: number): number {
		return from + (to - from) * t;
	}

	function trackRadius(trackIndex: number, trackCount: number): number {
		const step =
			trackCount <= 1
				? RADIUS_STEP
				: Math.min(RADIUS_STEP, Math.max(8, (MAX_RADIUS - 24) / (trackCount - 1)));
		return Math.max(24, MAX_RADIUS - trackIndex * step);
	}

	// Increasing the curvature from 0 to a full turn keeps every intermediate
	// curve a simple arc, so lanes never cross while morphing.
	function pointAt(
		trackIndex: number,
		trackCount: number,
		s: number,
		t: number
	): { x: number; y: number } {
		const laneY = LINE_CENTER_Y + (trackIndex - (trackCount - 1) / 2) * LINE_SPACING;
		const radius = trackRadius(trackIndex, trackCount);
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

	function outerPoint(trackCount: number, s: number, t: number): { x: number; y: number } {
		const lineY = LINE_CENTER_Y - (trackCount / 2) * LINE_SPACING - 10;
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
		trackIndex: number,
		trackCount: number,
		from: number,
		to: number,
		steps: number,
		t: number
	): string {
		let path = '';
		for (let step = 0; step <= steps; step += 1) {
			const s = from + ((to - from) * step) / steps;
			const point = pointAt(trackIndex, trackCount, s, t);
			path += `${step === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)} `;
		}
		return path;
	}

	function isNear(position: number, threshold = 0.12): boolean {
		if (!playing) return false;
		const direct = Math.abs(phase - position);
		return Math.min(direct, RHYTHM_EXPLORER_BEATS - direct) < threshold;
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
		return ((point.x - LINE_X0) / STRAIGHT_LENGTH) * RHYTHM_EXPLORER_BEATS;
	}

	function positionInCircle(point: { x: number; y: number }): number {
		const dx = point.x - CENTER_X;
		const dy = point.y - CENTER_Y;
		const rawAngle = Math.atan2(dy, dx) + Math.PI / 2;
		const angle = ((rawAngle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
		return (angle / (2 * Math.PI)) * RHYTHM_EXPLORER_BEATS;
	}

	function positionForProgress(point: { x: number; y: number }): number | null {
		if (Math.abs(progress) < 0.01) return positionInLine(point);
		if (Math.abs(progress - 1) < 0.01) return positionInCircle(point);
		return null;
	}

	function nearestEditableTrack(point: {
		x: number;
		y: number;
	}): { trackIndex: number; track: RhythmTrack } | null {
		if (tracks.length === 0) return null;
		let best: { trackIndex: number; track: RhythmTrack; distance: number } | null = null;

		if (Math.abs(progress) < 0.01) {
			for (let index = 0; index < tracks.length; index += 1) {
				const track = tracks[index];
				const y = LINE_CENTER_Y + (index - (tracks.length - 1) / 2) * LINE_SPACING;
				const distance = Math.abs(point.y - y);
				if (distance <= Math.max(28, LINE_SPACING * 0.75) && (!best || distance < best.distance)) {
					best = { trackIndex: index, track, distance };
				}
			}
		} else if (Math.abs(progress - 1) < 0.01) {
			const radius = Math.hypot(point.x - CENTER_X, point.y - CENTER_Y);
			for (let index = 0; index < tracks.length; index += 1) {
				const track = tracks[index];
				const distance = Math.abs(radius - trackRadius(index, tracks.length));
				if (distance <= Math.max(22, RADIUS_STEP) && (!best || distance < best.distance)) {
					best = { trackIndex: index, track, distance };
				}
			}
		}

		return best ? { trackIndex: best.trackIndex, track: best.track } : null;
	}

	function handleBackgroundClick(event: MouseEvent): void {
		if (!canEditHere) return;
		const point = toViewBox(event);
		if (!point) return;
		const found = nearestEditableTrack(point);
		if (!found) return;
		const position = positionForProgress(point);
		if (position !== null) onAddHit(found.track.id, position);
	}

	function startDrag(event: PointerEvent, trackId: string, hit: number): void {
		if (!canEditHere) return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		event.stopPropagation();
		event.preventDefault();
		drag = {
			trackId,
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
		const next = onMoveHit(drag.trackId, drag.current, position);
		if (Math.abs(next - drag.current) > 0.0001) {
			drag.current = next;
		}
	}

	function handlePointerUp(): void {
		if (!drag) return;
		const finished = drag;
		drag = null;
		if (!finished.moved) {
			onRemoveHit(finished.trackId, finished.original);
		} else {
			onPreviewHit(finished.trackId);
		}
	}

	const scene = $derived.by(() => {
		const trackCount = tracks.length;
		const t = Math.min(1, Math.max(0, progress));

		const trackScenes = tracks.map((track, trackIndex) => {
			const hits = [...new Set(track.hits)]
				.filter((hit) => Number.isFinite(hit) && hit >= 0 && hit < RHYTHM_EXPLORER_BEATS)
				.sort((a, b) => a - b);
			const segments = hits.map((start, index) => {
				const end = index + 1 < hits.length ? hits[index + 1] : RHYTHM_EXPLORER_BEATS;
				return {
					id: `${track.id}-seg-${index}`,
					path: pathFor(
						trackIndex,
						trackCount,
						start / RHYTHM_EXPLORER_BEATS,
						end / RHYTHM_EXPLORER_BEATS,
						Math.max(2, Math.ceil(((end - start) / RHYTHM_EXPLORER_BEATS) * 72)),
						t
					)
				};
			});
			const points = hits.map((hit, index) => {
				const point = pointAt(trackIndex, trackCount, hit / RHYTHM_EXPLORER_BEATS, t);
				return {
					id: `${track.id}-hit-${index}`,
					hit,
					x: point.x,
					y: point.y,
					active: isNear(hit)
				};
			});
			return {
				id: track.id,
				timbre: TIMBRE_CLASSES[track.timbre],
				label: m.rhythm_tracks_track_label({ number: labelNumbers[trackIndex] ?? trackIndex + 1 }),
				trackPath: pathFor(trackIndex, trackCount, 0, 1, 72, t),
				segments,
				points
			};
		});

		const beatLabels = Array.from({ length: RHYTHM_EXPLORER_BEATS }, (_, beat) => {
			const point = outerPoint(trackCount, beat / RHYTHM_EXPLORER_BEATS, t);
			return { beat, x: point.x, y: point.y };
		});

		const lineSpan = (trackCount / 2) * LINE_SPACING;
		const lineTicks = Array.from({ length: RHYTHM_EXPLORER_BEATS + 1 }, (_, beat) => ({
			beat,
			x: LINE_X0 + (beat / RHYTHM_EXPLORER_BEATS) * STRAIGHT_LENGTH,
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

		const lineX = LINE_X0 + (phase / RHYTHM_EXPLORER_BEATS) * STRAIGHT_LENGTH;
		const circleAngle = (-90 + (phase / RHYTHM_EXPLORER_BEATS) * 360) * (Math.PI / 180);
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
			trackScenes,
			beatLabels,
			lineTicks,
			circleTicks,
			lineTickOpacity: 1 - t,
			circleTickOpacity: t,
			playhead
		};
	});

	function hitAria(labelText: string, hit: number): string {
		return m.rhythm_tracks_hit_at_aria({ label: labelText, beat: formatBeatNumber(hit) });
	}

	function handleHitKeydown(event: KeyboardEvent, trackId: string, hit: number): void {
		const track = tracks.find((item) => item.id === trackId);
		if (event.key === 'Delete' || event.key === 'Backspace') {
			event.preventDefault();
			event.stopPropagation();
			onRemoveHit(trackId, hit);
			return;
		}
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			event.stopPropagation();
			onPreviewHit(trackId);
			return;
		}
		if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && track) {
			event.preventDefault();
			event.stopPropagation();
			const step = getRhythmGridStepBeats(track.grid);
			const target = hit + (event.key === 'ArrowRight' ? step : -step);
			if (target >= 0 && target < RHYTHM_EXPLORER_BEATS) {
				onMoveHit(trackId, hit, target);
			}
		}
	}

	function handleBackgroundKeydown(event: KeyboardEvent): void {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		const track = tracks[0];
		if (track) onAddHit(track.id, 0);
	}
</script>

<svelte:window
	onpointermove={handlePointerMove}
	onpointerup={handlePointerUp}
	onpointercancel={handlePointerUp}
/>

<svg
	bind:this={svgElement}
	viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
	class="mx-auto h-auto w-full touch-none"
	role="group"
	aria-label={label}
	data-testid="rhythm-tracks-surface"
	data-progress={progress.toFixed(2)}
>
	{#if canEditHere}
		<rect
			x="0"
			y="0"
			width={WIDTH}
			height={HEIGHT}
			fill="transparent"
			pointer-events="all"
			class="cursor-crosshair focus-visible:outline-none"
			role="button"
			tabindex="0"
			aria-label={m.rhythm_tracks_add_hit_aria()}
			onclick={handleBackgroundClick}
			onkeydown={handleBackgroundKeydown}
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

	{#each scene.trackScenes as trackScene (trackScene.id)}
		<g class={trackScene.timbre.text}>
			<path
				d={trackScene.trackPath}
				fill="none"
				stroke="currentColor"
				stroke-width="1.5"
				opacity="0.18"
				pointer-events="none"
			/>
			{#each trackScene.segments as segment (segment.id)}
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
			{#each trackScene.points as point (point.id)}
				<g>
					<circle
						cx={point.x}
						cy={point.y}
						r={point.active ? 8 : 6}
						fill="currentColor"
						stroke="var(--card)"
						stroke-width="2.5"
						pointer-events="none"
					/>
					{#if canEditHere}
						<circle
							cx={point.x}
							cy={point.y}
							r="15"
							fill="transparent"
							pointer-events="all"
							class="cursor-grab touch-none focus-visible:outline-none"
							role="button"
							tabindex="0"
							aria-label={hitAria(trackScene.label, point.hit)}
							onpointerdown={(event) => startDrag(event, trackScene.id, point.hit)}
							onkeydown={(event) => handleHitKeydown(event, trackScene.id, point.hit)}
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
