<script lang="ts">
	import { tick } from 'svelte';
	import StaffNotation from '#lib/components/representations/StaffNotation.svelte';
	import { rhythmStaffNotes } from './dictation-rhythm.ts';
	import type { RhythmValueSpec, TappedRhythmDictationTapDetail } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		values,
		onsets,
		detail,
		phase,
		playing,
		showTargets = true,
		minBeat,
		maxBeat,
		toleranceBeats,
		testIdPrefix = 'quiz'
	}: {
		values: readonly RhythmValueSpec[];
		onsets: readonly number[];
		detail: { tapDetails: readonly TappedRhythmDictationTapDetail[] };
		phase: number;
		playing: boolean;
		showTargets?: boolean;
		minBeat: number;
		maxBeat: number;
		toleranceBeats: number;
		testIdPrefix?: string;
	} = $props();

	const FEEDBACK_HEIGHT = 76;
	const staffNotes = $derived(rhythmStaffNotes(values));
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
		if (!surface) return;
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
			nextPoints.push({ beat: onset, x });
		}
		if (nextPoints.length > 0 && !samePoints(notePoints, nextPoints)) notePoints = nextPoints;
	}

	$effect(() => {
		void values;
		void onsets;
		void showTargets;
		if (!showTargets && notePoints.length > 0) notePoints = [];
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
	class="flex max-w-full flex-col gap-1 overflow-x-auto"
	data-testid={`${testIdPrefix}-tapped-rhythm-dictation-staff-feedback`}
	data-prompt-representation="staff"
>
	<div class="w-fit">
		{#if showTargets}
			<StaffNotation
				notes={staffNotes}
				mode="rhythm"
				clef="none"
				selectable={false}
				editable={false}
				containerTestId={`${testIdPrefix}-tapped-rhythm-dictation-staff-surface`}
			/>
		{/if}
		<svg
			width={staffWidth}
			height={FEEDBACK_HEIGHT}
			viewBox={`0 0 ${staffWidth} ${FEEDBACK_HEIGHT}`}
			class="ml-[9px] block max-w-none"
			role="img"
			aria-label={m.dictation_tapping_staff_feedback_label()}
			data-testid={`${testIdPrefix}-tapped-rhythm-dictation-staff-feedback-rule`}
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
				{#each onsets as onset, index (index)}
					<line
						x1={xForBeat(onset)}
						y1={14}
						x2={xForBeat(onset)}
						y2={FEEDBACK_HEIGHT - 10}
						stroke="var(--primary)"
						stroke-width="2"
						opacity="0.55"
						data-testid={`${testIdPrefix}-tapped-rhythm-dictation-target-${index}`}
						data-onset={onset}
						data-note-x={notePoints[index]?.x ?? ''}
					/>
					<circle
						cx={xForBeat(onset)}
						cy={FEEDBACK_HEIGHT / 2}
						r="5"
						class="fill-primary"
						data-testid={`${testIdPrefix}-tapped-rhythm-dictation-target-dot-${index}`}
					/>
				{/each}
			{/if}
			{#each detail.tapDetails as tap, index (index)}
				<circle
					cx={xForBeat(tap.beat)}
					cy={FEEDBACK_HEIGHT / 2}
					r="6"
					fill={tapColor(tap)}
					stroke="var(--card)"
					stroke-width="1.5"
					style={`color: ${tapColor(tap)}`}
					data-testid={`${testIdPrefix}-tapped-rhythm-dictation-tap-${index}`}
					data-beat={tap.beat}
					data-status={tap.status}
					data-extra={tap.extra ? 'true' : 'false'}
					data-precision={tapRatio(tap).toFixed(3)}
					data-error-ms={tap.errorMs ?? ''}
				/>
			{/each}
			{#if playing && phase >= minBeat && phase <= maxBeat}
				<line
					x1={xForBeat(phase)}
					y1="8"
					x2={xForBeat(phase)}
					y2={FEEDBACK_HEIGHT - 6}
					stroke="var(--destructive)"
					stroke-width="2"
					data-testid={`${testIdPrefix}-tapped-rhythm-dictation-playhead`}
					data-phase={phase.toFixed(3)}
					aria-label={m.dictation_tapping_playhead()}
				/>
			{/if}
		</svg>
	</div>
</div>
