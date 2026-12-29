<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { getAudioPort, getClockPort } from '#lib/audio/ports.ts';
	import {
		LONG_RHYTHM_DICTATION_TEMPO,
		LONG_RHYTHM_DICTATION_TOLERANCE_BEATS,
		evaluateLongRhythmDictation,
		longRhythmDictationExpectedBeats,
		longRhythmDictationExpectedOnsets,
		longRhythmDictationMeasureCapacityBeats,
		longRhythmDictationSegments,
		tappedRhythmDictationTapsFromAnswer as longRhythmDictationTapsFromAnswer,
		longRhythmDictationTotalMeasures,
		longRhythmDictationValues,
		normalizeRepresentation,
		questionPromptHasAudio,
		type Question,
		type TappedRhythmDictationTapDetail
	} from '#lib/domain/index.ts';
	import type { AnswerEvaluation } from '#lib/domain/quiz.ts';
	import { m } from '#lib/paraglide/messages.js';
	import LongRhythmDictationStaffFeedback from './rhythm/LongRhythmDictationStaffFeedback.svelte';
	import { LongRhythmDictationEngine } from './rhythm/long-rhythm-dictation-engine.svelte.ts';

	let {
		question,
		questionAnswer = undefined,
		evaluation = undefined,
		disabled = false,
		showCorrection = false,
		testIdPrefix = 'quiz',
		onAnswer,
		onPromptHiddenChange,
		onActiveSegmentChange
	}: {
		question: Question;
		questionAnswer?: unknown;
		evaluation?: AnswerEvaluation;
		disabled?: boolean;
		showCorrection?: boolean;
		testIdPrefix?: string;
		onAnswer: (answer: unknown) => void;
		onPromptHiddenChange?: (hidden: boolean) => void;
		onActiveSegmentChange?: (segmentIndex: number) => void;
	} = $props();

	const WIDTH = 720;
	const LEFT = 40;
	const RIGHT = 700;
	const TOP = 20;
	const HEIGHT = 128;

	const audio = getAudioPort();
	const clock = getClockPort();
	const promptRepresentation = $derived(
		question.promptRepresentation ? normalizeRepresentation(question.promptRepresentation) : 'audio'
	);
	const promptHasAudio = $derived(questionPromptHasAudio(question));
	const isStaffPrompt = $derived(promptRepresentation === 'staff');
	const segments = untrack(() => longRhythmDictationSegments(question));
	const engine = new LongRhythmDictationEngine({
		audio,
		clock,
		values: untrack(() => longRhythmDictationValues(question)),
		beats: untrack(() => longRhythmDictationExpectedBeats(question)),
		segments: segments.map((segment) => ({
			index: segment.index,
			startBeat: segment.startBeat,
			beats: segment.beats,
			values: segment.values
		})),
		playPromptAudio: untrack(() => questionPromptHasAudio(question)),
		timing: untrack(() => question.timing ?? 'live')
	});
	untrack(() => {
		engine.setTaps(longRhythmDictationTapsFromAnswer(questionAnswer) ?? []);
	});

	let syncedQuestionId = untrack(() => question.id);
	let syncedAnswer = untrack(() => questionAnswer);

	$effect(() => {
		const nextId = question.id;
		const nextAnswer = questionAnswer;
		if (nextId === syncedQuestionId && nextAnswer === syncedAnswer) return;
		syncedQuestionId = nextId;
		syncedAnswer = nextAnswer;
		if (engine.playing) return;
		const incoming = longRhythmDictationTapsFromAnswer(nextAnswer) ?? [];
		const current = engine.taps;
		if (
			incoming.length === current.length &&
			incoming.every((tap, index) => Math.abs(tap - (current[index] ?? 0)) < 1e-9)
		) {
			return;
		}
		engine.setTaps(incoming);
	});

	onDestroy(() => engine.dispose());

	const taps = $derived(engine.taps);
	const onsets = $derived(longRhythmDictationExpectedOnsets(question));
	const expectedBeats = $derived(longRhythmDictationExpectedBeats(question));
	const measureCapacity = $derived(longRhythmDictationMeasureCapacityBeats(question));
	const totalMeasures = $derived(longRhythmDictationTotalMeasures(question));
	const toleranceBeats = LONG_RHYTHM_DICTATION_TOLERANCE_BEATS;
	const tempoBpm = LONG_RHYTHM_DICTATION_TEMPO;
	const minBeat = $derived(-toleranceBeats);
	const maxBeat = $derived(expectedBeats + toleranceBeats);
	const detail = $derived(evaluateLongRhythmDictation(question, taps));
	const validated = $derived(
		evaluation
			? evaluation.status !== 'unanswered'
			: longRhythmDictationTapsFromAnswer(questionAnswer) !== undefined
	);
	const memory = $derived((question.timing ?? 'live') === 'memory');
	const targetsVisible = $derived(
		validated || showCorrection || (!memory && promptRepresentation !== 'audio')
	);
	const countdown = $derived(
		!engine.presenting && engine.playing && engine.phase < 0
			? Math.max(1, Math.ceil(-engine.phase))
			: 0
	);
	const promptHidden = $derived(
		memory && ((engine.playing && !engine.presenting) || (engine.finished && !validated))
	);
	$effect(() => {
		onPromptHiddenChange?.(promptHidden);
	});
	$effect(() => {
		onActiveSegmentChange?.(engine.activeSegmentIndex);
	});
	const readyText = $derived.by(() => {
		if (memory) {
			if (promptRepresentation === 'audio') return m.dictation_long_tapping_ready_memory();
			return m.dictation_long_tapping_ready_memory_visual_audio();
		}
		if (promptRepresentation === 'audio') return m.dictation_long_tapping_ready();
		return promptHasAudio
			? m.dictation_long_tapping_ready_visual_audio()
			: m.dictation_long_tapping_ready_visual();
	});
	const statusText = $derived(
		engine.presenting
			? m.dictation_tapping_presenting()
			: countdown > 0
				? m.dictation_tapping_countdown({ count: countdown })
				: engine.playing
					? m.dictation_long_tapping_playing()
					: engine.finished
						? m.dictation_long_tapping_finished()
						: readyText
	);
	const startLabel = $derived(
		engine.playing
			? m.dictation_tapping_stop()
			: engine.finished || validated
				? m.dictation_tapping_retry()
				: memory
					? m.dictation_tapping_start_memory()
					: m.dictation_tapping_start()
	);
	const validateDisabled = $derived(disabled || engine.playing || taps.length === 0);

	const measureLines = $derived(
		Array.from({ length: totalMeasures + 1 }, (_, index) => index * measureCapacity)
	);

	function xFor(beat: number): number {
		return LEFT + ((beat - minBeat) / (maxBeat - minBeat)) * (RIGHT - LEFT);
	}

	function tapRatio(tap: TappedRhythmDictationTapDetail): number {
		if (tap.extra || tap.errorBeats === null) return 1;
		return Math.min(1, Math.abs(tap.errorBeats) / toleranceBeats);
	}

	function tapColor(tap: TappedRhythmDictationTapDetail): string {
		const hue = Math.round((1 - tapRatio(tap)) * 120);
		return `hsl(${hue} 82% 42%)`;
	}

	function handleStart(): void {
		if (disabled) return;
		if (engine.playing) {
			engine.stop();
			return;
		}
		engine.start();
	}

	function tapOnce(): void {
		if (disabled || !engine.playing) return;
		engine.tap();
	}

	function handlePadPointerDown(event: PointerEvent): void {
		event.preventDefault();
		tapOnce();
	}

	function handlePadClick(event: MouseEvent): void {
		if (event.detail === 0) tapOnce();
	}

	function handleValidate(): void {
		if (validateDisabled) return;
		onAnswer([...taps]);
	}

	function isTypingTarget(target: EventTarget | null): boolean {
		if (!(target instanceof HTMLElement)) return false;
		if (
			target.tagName === 'INPUT' ||
			target.tagName === 'TEXTAREA' ||
			target.tagName === 'SELECT'
		) {
			return true;
		}
		return target.isContentEditable || target.closest('[contenteditable]') !== null;
	}

	function handleKeydown(event: KeyboardEvent): void {
		if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
		if (isTypingTarget(event.target)) return;
		if (event.key.toLowerCase() === 'j') {
			event.preventDefault();
			tapOnce();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div
	class="flex flex-col gap-3"
	data-testid={`${testIdPrefix}-long-rhythm-dictation-control`}
	data-disabled={disabled ? 'true' : 'false'}
	data-playing={engine.playing ? 'true' : 'false'}
	data-finished={engine.finished ? 'true' : 'false'}
	data-phase={engine.phase.toFixed(3)}
	data-countdown={countdown}
	data-presenting={engine.presenting ? 'true' : 'false'}
	data-prompt-hidden={promptHidden ? 'true' : 'false'}
	data-validated={validated ? 'true' : 'false'}
	data-tempo={tempoBpm}
	data-tolerance={toleranceBeats}
	data-segment-count={segments.length}
	data-active-segment={engine.activeSegmentIndex}
	data-prompt-representation={promptRepresentation}
	data-prompt-audio={promptHasAudio ? 'true' : 'false'}
	data-timing={question.timing ?? 'live'}
>
	<div class="flex flex-wrap items-center gap-3">
		<Button
			size="sm"
			{disabled}
			onclick={handleStart}
			data-testid={`${testIdPrefix}-long-rhythm-dictation-start`}
		>
			{startLabel}
		</Button>
		<Button
			size="sm"
			variant="secondary"
			disabled={disabled || !engine.playing}
			onpointerdown={handlePadPointerDown}
			onclick={handlePadClick}
			data-testid={`${testIdPrefix}-long-rhythm-dictation-pad`}
		>
			{m.dictation_tapping_pad()}
		</Button>
		<Button
			size="sm"
			disabled={validateDisabled}
			onclick={handleValidate}
			data-testid={`${testIdPrefix}-long-rhythm-dictation-validate`}
		>
			{m.quiz_validate()}
		</Button>
	</div>

	<p
		class="text-sm text-muted-foreground"
		data-testid={`${testIdPrefix}-long-rhythm-dictation-status`}
	>
		{statusText}
	</p>

	{#if isStaffPrompt && segments.length > 0}
		<LongRhythmDictationStaffFeedback
			{segments}
			{onsets}
			{detail}
			phase={engine.phase}
			playing={engine.tapping}
			activeSegmentIndex={engine.activeSegmentIndex}
			measureCapacityBeats={measureCapacity}
			{toleranceBeats}
			showTargets={targetsVisible}
			{testIdPrefix}
		/>
	{:else}
		<svg
			viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
			class="mx-auto h-auto w-full"
			role="img"
			aria-label={m.dictation_long_rule_label()}
			data-testid={`${testIdPrefix}-long-rhythm-dictation-rule`}
		>
			{#each segments as segment (segment.index)}
				<rect
					x={xFor(segment.startBeat - toleranceBeats)}
					y={TOP}
					width={Math.max(
						1,
						xFor(segment.startBeat + segment.beats + toleranceBeats) -
							xFor(segment.startBeat - toleranceBeats)
					)}
					height={HEIGHT - 36}
					fill="var(--muted)"
					opacity={segment.index % 2 === 0 ? '0.35' : '0.15'}
					data-testid={`${testIdPrefix}-long-rhythm-dictation-segment-${segment.index}`}
					data-start-beat={segment.startBeat}
					data-end-beat={segment.startBeat + segment.beats}
					data-window-start-beat={segment.startBeat - toleranceBeats}
					data-window-end-beat={segment.startBeat + segment.beats + toleranceBeats}
				/>
			{/each}

			{#each measureLines as beat, index (beat)}
				<line
					x1={xFor(beat)}
					y1={TOP}
					x2={xFor(beat)}
					y2={HEIGHT - 16}
					stroke="var(--border)"
					stroke-width={index === 0 || index === measureLines.length - 1 ? '1.5' : '1'}
					stroke-dasharray={index === 0 || index === measureLines.length - 1 ? undefined : '3 4'}
					data-testid={`${testIdPrefix}-long-rhythm-dictation-measure-line-${index}`}
					data-measure={index}
				/>
			{/each}

			{#each Array.from({ length: totalMeasures }, (_, index) => index) as measure (measure)}
				<text
					x={(xFor(measure * measureCapacity) + xFor((measure + 1) * measureCapacity)) / 2}
					y={12}
					text-anchor="middle"
					class="fill-muted-foreground text-[8px]"
				>
					{measure + 1}
				</text>
			{/each}

			<line
				x1={LEFT}
				y1={HEIGHT / 2}
				x2={RIGHT}
				y2={HEIGHT / 2}
				stroke="var(--border)"
				stroke-width="1.5"
			/>

			{#if targetsVisible}
				{#each onsets as onset, index (index)}
					<line
						x1={xFor(onset)}
						y1={TOP}
						x2={xFor(onset)}
						y2={HEIGHT - 16}
						stroke="var(--primary)"
						stroke-width="1.5"
						opacity="0.5"
						data-testid={`${testIdPrefix}-long-rhythm-dictation-target-${index}`}
						data-onset={onset}
					/>
					<circle
						cx={xFor(onset)}
						cy={HEIGHT / 2}
						r="4"
						class="fill-primary"
						data-testid={`${testIdPrefix}-long-rhythm-dictation-target-dot-${index}`}
					/>
				{/each}
			{/if}

			{#each detail.tapDetails as tap, index (index)}
				<circle
					cx={xFor(tap.beat)}
					cy={HEIGHT / 2}
					r="5"
					fill={tapColor(tap)}
					stroke="var(--card)"
					stroke-width="1.25"
					style={`color: ${tapColor(tap)}`}
					data-testid={`${testIdPrefix}-long-rhythm-dictation-tap-${index}`}
					data-beat={tap.beat}
					data-status={tap.status}
					data-extra={tap.extra ? 'true' : 'false'}
					data-precision={tapRatio(tap).toFixed(3)}
					data-error-ms={tap.errorMs ?? ''}
				/>
			{/each}

			{#if engine.tapping && engine.phase >= minBeat && engine.phase <= maxBeat}
				<line
					x1={xFor(engine.phase)}
					y1={TOP - 4}
					x2={xFor(engine.phase)}
					y2={HEIGHT - 12}
					stroke="var(--destructive)"
					stroke-width="2"
					data-testid={`${testIdPrefix}-long-rhythm-dictation-playhead`}
					data-phase={engine.phase.toFixed(3)}
					aria-label={m.dictation_tapping_playhead()}
				/>
			{/if}
		</svg>
	{/if}

	{#if validated}
		<div
			class="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3"
			data-testid={`${testIdPrefix}-long-rhythm-dictation-feedback`}
		>
			<p class="text-sm font-medium">{m.dictation_feedback_title()}</p>
			<p
				class="text-sm text-muted-foreground"
				data-testid={`${testIdPrefix}-long-rhythm-dictation-summary`}
			>
				{detail.correct
					? m.dictation_long_feedback_summary_correct()
					: m.dictation_long_feedback_summary_incorrect()}
			</p>
			<p
				class="text-sm font-medium"
				data-testid={`${testIdPrefix}-long-rhythm-dictation-score`}
				data-score-on-10={detail.scoreOn10}
			>
				{m.dictation_long_feedback_score({ score: detail.scoreOn10 })}
			</p>
			<ol class="grid gap-1 text-xs sm:grid-cols-2">
				{#each detail.measures as measure (measure.measure)}
					<li
						class="flex items-center justify-between gap-2 rounded bg-card px-2 py-1"
						data-testid={`${testIdPrefix}-long-rhythm-dictation-measure-result-${measure.measure}`}
						data-correct={measure.correct ? 'true' : 'false'}
					>
						<span>{m.dictation_long_measure({ index: measure.measure + 1 })}</span>
						<span class={measure.correct ? 'text-emerald-700' : 'text-destructive'}>
							{measure.correct
								? m.dictation_long_measure_passed()
								: m.dictation_long_measure_failed()}
						</span>
					</li>
				{/each}
			</ol>
		</div>
	{/if}

	{#if showCorrection}
		<div
			class="flex flex-col gap-2 rounded-lg border border-dashed p-3"
			data-testid={`${testIdPrefix}-long-rhythm-dictation-correction`}
		>
			<p class="text-sm font-medium">{m.dictation_feedback_expected_onsets()}</p>
			<ol class="flex flex-wrap gap-2 text-xs">
				{#each onsets as onset, index (index)}
					<li
						class="rounded-full bg-muted px-2 py-0.5"
						data-testid={`${testIdPrefix}-long-rhythm-dictation-correction-target-${index}`}
						data-onset={onset}
					>
						{m.dictation_feedback_target({ index: index + 1 })} · {onset}
					</li>
				{/each}
			</ol>
		</div>
	{/if}
</div>
