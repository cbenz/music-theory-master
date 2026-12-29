<script lang="ts">
	import { tick } from 'svelte';
	import StaffNotation from '#lib/components/representations/StaffNotation.svelte';
	import { rhythmStaffSegmentNotes } from './dictation-rhythm.ts';
	import type { RhythmValueSpec, TappedRhythmDictationTapDetail } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	type OnsetEntry = { index: number; beat: number; globalBeat: number };
	type TapEntry = { index: number; beat: number; detail: TappedRhythmDictationTapDetail };

	let {
		segmentIndex,
		values,
		segmentBeats,
		measureCount,
		measureCapacityBeats,
		onsets,
		taps,
		playhead,
		showTargets,
		minBeat,
		maxBeat,
		toleranceBeats,
		testIdPrefix = 'quiz'
	}: {
		segmentIndex: number;
		values: readonly RhythmValueSpec[];
		segmentBeats: number;
		measureCount: number;
		measureCapacityBeats: number;
		onsets: readonly OnsetEntry[];
		taps: readonly TapEntry[];
		playhead: { localBeat: number; globalPhase: number } | null;
		showTargets: boolean;
		minBeat: number;
		maxBeat: number;
		toleranceBeats: number;
		testIdPrefix?: string;
	} = $props();

	const FEEDBACK_HEIGHT = 76;
	const staffNotes = $derived(
		rhythmStaffSegmentNotes(values, {
			startBeat: 0,
			idPrefix: `long-rhythm-segment-${segmentIndex}`
		})
	);
	let surface = $state<HTMLDivElement | null>(null);
	let notePoints = $state<Array<{ beat: number; x: number }>>([]);
	let staffWidth = $state(640);

	function samePoints(
		left: Array<{ beat: number; x: number }>,
		right: Array<{ beat: number; x: number }>
	): boolean {
		return (
			left.length === right.length &&
			left.every(
				(point, index) =>
					point.beat === right[index]?.beat && Math.abs(point.x - (right[index]?.x ?? 0)) < 0.01
			)
		);
	}

	function measure() {
		if (!surface || !showTargets) return;
		const svg = surface.querySelector('svg');
		const parsedWidth = Number(svg?.getAttribute('width') ?? '');
		const nextWidth = Number.isFinite(parsedWidth) && parsedWidth > 0 ? parsedWidth : 640;
		if (nextWidth !== staffWidth) staffWidth = nextWidth;
		const noteElements = Array.from(
			surface.querySelectorAll<SVGElement>('[data-staff-note][data-note-x]')
		);
		const nextPoints: Array<{ beat: number; x: number }> = [];
		for (const [index, onset] of onsets.entries()) {
			const element = noteElements[index];
			const x = Number(element?.getAttribute('data-note-x') ?? '');
			if (!Number.isFinite(x)) continue;
			nextPoints.push({ beat: onset.beat, x });
		}
		if (nextPoints.length > 0 && !samePoints(notePoints, nextPoints)) notePoints = nextPoints;
	}

	$effect(() => {
		void values;
		void onsets;
		void showTargets;
		const hasPoints = notePoints.length > 0;
		if (!showTargets && hasPoints) notePoints = [];
		let cancelled = false;
		const run = () => {
			if (!cancelled) measure();
		};
		const pending = tick().then(run);
		const timeout = setTimeout(run, 0);
		const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
		if (fonts?.ready) void fonts.ready.then(run);
		window.addEventListener('resize', run);
		let observer: MutationObserver | undefined;
		if (surface && typeof MutationObserver !== 'undefined') {
			observer = new MutationObserver(run);
			observer.observe(surface, { childList: true, subtree: true, attributes: true });
		}
		return () => {
			cancelled = true;
			void pending;
			clearTimeout(timeout);
			window.removeEventListener('resize', run);
			observer?.disconnect();
		};
	});

	function linearX(beat: number): number {
		const width = staffWidth > 0 ? staffWidth : 640;
		const left = 32;
		const right = Math.max(left + 1, width - 24);
		return left + ((beat - minBeat) / (maxBeat - minBeat)) * (right - left);
	}

	function xForBeat(beat: number): number {
		if (notePoints.length === 0) return linearX(beat);
		const first = notePoints[0];
		const last = notePoints[notePoints.length - 1];
		if (!first || !last) return linearX(beat);
		if (beat <= first.beat) {
			const next = notePoints[1];
			const slope =
				next && next.beat !== first.beat ? (next.x - first.x) / (next.beat - first.beat) : 52;
			return first.x + (beat - first.beat) * slope;
		}
		if (beat >= last.beat) {
			const previous = notePoints[notePoints.length - 2];
			const slope =
				previous && last.beat !== previous.beat
					? (last.x - previous.x) / (last.beat - previous.beat)
					: 52;
			return last.x + (beat - last.beat) * slope;
		}
		for (let index = 0; index < notePoints.length - 1; index += 1) {
			const left = notePoints[index];
			const right = notePoints[index + 1];
			if (!left || !right || beat < left.beat || beat > right.beat) continue;
			const ratio = right.beat === left.beat ? 0 : (beat - left.beat) / (right.beat - left.beat);
			return left.x + ratio * (right.x - left.x);
		}
		return last.x;
	}

	function tapRatio(tap: TappedRhythmDictationTapDetail): number {
		if (tap.extra || tap.errorBeats === null) return 1;
		return Math.min(1, Math.abs(tap.errorBeats) / toleranceBeats);
	}

	function tapColor(tap: TappedRhythmDictationTapDetail): string {
		const hue = Math.round((1 - tapRatio(tap)) * 120);
		return `hsl(${hue} 82% 42%)`;
	}
</script>

<div
	bind:this={surface}
	class="flex max-w-full flex-col gap-1 overflow-x-auto rounded-lg border bg-muted/20 p-2"
	data-testid={`${testIdPrefix}-long-rhythm-dictation-staff-line-${segmentIndex}`}
	data-segment={segmentIndex}
	data-segment-beats={segmentBeats}
	data-measure-count={measureCount}
>
	<div class="w-fit">
		<StaffNotation
			notes={staffNotes}
			mode="rhythm"
			clef="none"
			{measureCapacityBeats}
			{measureCount}
			selectable={false}
			editable={false}
			containerTestId={`${testIdPrefix}-long-rhythm-dictation-staff-surface-${segmentIndex}`}
		/>
		<svg
			width={staffWidth}
			height={FEEDBACK_HEIGHT}
			viewBox={`0 0 ${staffWidth} ${FEEDBACK_HEIGHT}`}
			class="ml-[9px] block max-w-none"
			role="img"
			aria-label={m.dictation_long_staff_feedback_label()}
			data-testid={`${testIdPrefix}-long-rhythm-dictation-staff-feedback-rule-${segmentIndex}`}
		>
			<line
				x1="0"
				y1={FEEDBACK_HEIGHT / 2}
				x2={staffWidth}
				y2={FEEDBACK_HEIGHT / 2}
				stroke="var(--border)"
				stroke-width="1"
			/>
			{#if showTargets}
				{#each onsets as onset, localIndex (onset.index)}
					<line
						x1={xForBeat(onset.beat)}
						y1="14"
						x2={xForBeat(onset.beat)}
						y2={FEEDBACK_HEIGHT - 10}
						stroke="var(--primary)"
						stroke-width="2"
						opacity="0.55"
						data-testid={`${testIdPrefix}-long-rhythm-dictation-target-${onset.index}`}
						data-onset={onset.globalBeat}
						data-segment={segmentIndex}
						data-note-x={notePoints[localIndex]?.x ?? ''}
					/>
					<circle
						cx={xForBeat(onset.beat)}
						cy={FEEDBACK_HEIGHT / 2}
						r="5"
						class="fill-primary"
						data-testid={`${testIdPrefix}-long-rhythm-dictation-target-dot-${onset.index}`}
					/>
				{/each}
			{/if}
			{#each taps as tap (tap.index)}
				<circle
					cx={xForBeat(tap.beat)}
					cy={FEEDBACK_HEIGHT / 2}
					r="6"
					fill={tapColor(tap.detail)}
					stroke="var(--card)"
					stroke-width="1.5"
					style={`color: ${tapColor(tap.detail)}`}
					data-testid={`${testIdPrefix}-long-rhythm-dictation-tap-${tap.index}`}
					data-beat={tap.detail.beat}
					data-status={tap.detail.status}
					data-extra={tap.detail.extra ? 'true' : 'false'}
					data-precision={tapRatio(tap.detail).toFixed(3)}
					data-error-ms={tap.detail.errorMs ?? ''}
					data-segment={segmentIndex}
				/>
			{/each}
			{#if playhead}
				<line
					x1={xForBeat(playhead.localBeat)}
					y1="8"
					x2={xForBeat(playhead.localBeat)}
					y2={FEEDBACK_HEIGHT - 6}
					stroke="var(--destructive)"
					stroke-width="2"
					data-testid={`${testIdPrefix}-long-rhythm-dictation-playhead`}
					data-phase={playhead.globalPhase.toFixed(3)}
					data-local-phase={playhead.localBeat.toFixed(3)}
					data-segment={segmentIndex}
					aria-label={m.dictation_tapping_playhead()}
				/>
			{/if}
		</svg>
	</div>
</div>
