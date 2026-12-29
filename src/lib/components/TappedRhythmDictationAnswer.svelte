<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { getAudioPort, getClockPort } from '#lib/audio/ports.ts';
	import {
		TAPPED_RHYTHM_DICTATION_TEMPO,
		TAPPED_RHYTHM_DICTATION_TOLERANCE_BEATS,
		evaluateTappedRhythmDictation,
		normalizeRepresentation,
		questionPromptHasAudio,
		tappedRhythmDictationExpectedBeats,
		tappedRhythmDictationExpectedOnsets,
		tappedRhythmDictationTapsFromAnswer,
		tappedRhythmDictationValues,
		type Question,
		type RhythmTappingAttempt,
		type TappedRhythmDictationTapDetail
	} from '#lib/domain/index.ts';
	import type { AnswerEvaluation } from '#lib/domain/quiz.ts';
	import { m } from '#lib/paraglide/messages.js';
	import TappedRhythmDictationStaffFeedback from './rhythm/TappedRhythmDictationStaffFeedback.svelte';
	import { TappedDictationEngine } from './rhythm/tapped-dictation-engine.svelte.ts';

	let {
		question,
		questionAnswer = undefined,
		evaluation = undefined,
		disabled = false,
		showCorrection = false,
		testIdPrefix = 'quiz',
		onAnswer,
		onPromptHiddenChange
	}: {
		question: Question;
		questionAnswer?: unknown;
		evaluation?: AnswerEvaluation;
		disabled?: boolean;
		showCorrection?: boolean;
		testIdPrefix?: string;
		onAnswer: (answer: unknown) => void;
		onPromptHiddenChange?: (hidden: boolean) => void;
	} = $props();

	const WIDTH = 640;
	const LEFT = 44;
	const RIGHT = 620;
	const TOP = 20;
	const HEIGHT = 112;

	const audio = getAudioPort();
	const clock = getClockPort();
	const promptRepresentation = $derived(
		question.promptRepresentation ? normalizeRepresentation(question.promptRepresentation) : 'audio'
	);
	const promptHasAudio = $derived(questionPromptHasAudio(question));
	const timing = $derived(question.timing ?? 'live');
	const memory = $derived(timing === 'memory');
	const values = $derived(tappedRhythmDictationValues(question));
	const engine = new TappedDictationEngine({
		audio,
		clock,
		values: untrack(() => tappedRhythmDictationValues(question)),
		beats: untrack(() => tappedRhythmDictationExpectedBeats(question)),
		playPromptAudio: untrack(() => questionPromptHasAudio(question)),
		timing: untrack(() => question.timing ?? 'live')
	});
	untrack(() => {
		engine.setTaps(tappedRhythmDictationTapsFromAnswer(questionAnswer) ?? []);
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
		const incoming = tappedRhythmDictationTapsFromAnswer(nextAnswer) ?? [];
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
	const onsets = $derived(tappedRhythmDictationExpectedOnsets(question));
	const expectedBeats = $derived(tappedRhythmDictationExpectedBeats(question));
	const toleranceBeats = TAPPED_RHYTHM_DICTATION_TOLERANCE_BEATS;
	const tempoBpm = TAPPED_RHYTHM_DICTATION_TEMPO;
	const minBeat = $derived(-toleranceBeats);
	const maxBeat = $derived(expectedBeats + toleranceBeats);
	const detail = $derived(evaluateTappedRhythmDictation(question, taps));
	const validated = $derived(
		evaluation
			? evaluation.status !== 'unanswered'
			: tappedRhythmDictationTapsFromAnswer(questionAnswer) !== undefined
	);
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
	const readyText = $derived.by(() => {
		if (memory) {
			if (promptRepresentation === 'audio') return m.dictation_tapping_ready_memory();
			return promptHasAudio
				? m.dictation_tapping_ready_memory_visual_audio()
				: m.dictation_tapping_ready_memory_visual();
		}
		if (promptRepresentation === 'audio') return m.dictation_tapping_ready();
		return promptHasAudio
			? m.dictation_tapping_ready_visual_audio()
			: m.dictation_tapping_ready_visual();
	});
	const statusText = $derived(
		engine.presenting
			? m.dictation_tapping_presenting()
			: countdown > 0
				? m.dictation_tapping_countdown({ count: countdown })
				: engine.playing
					? m.dictation_tapping_playing()
					: engine.finished
						? m.dictation_tapping_finished()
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

	const beatTicks = $derived(
		Array.from({ length: Math.max(1, Math.round(expectedBeats)) + 1 }, (_, index) => index)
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

	function feedbackText(attempt: RhythmTappingAttempt): string {
		if (attempt.status === 'missed') return m.dictation_feedback_missed();
		if (attempt.status === 'hit') return m.dictation_feedback_hit();
		const ms = Math.round(Math.abs(attempt.errorMs ?? 0));
		return attempt.status === 'early'
			? m.dictation_feedback_early({ ms })
			: m.dictation_feedback_late({ ms });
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
	data-testid={`${testIdPrefix}-tapped-rhythm-dictation-control`}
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
	data-timing={timing}
	data-prompt-representation={promptRepresentation}
	data-prompt-audio={promptHasAudio ? 'true' : 'false'}
>
	<div class="flex flex-wrap items-center gap-3">
		<Button
			size="sm"
			{disabled}
			onclick={handleStart}
			data-testid={`${testIdPrefix}-tapped-rhythm-dictation-start`}
		>
			{startLabel}
		</Button>
		<Button
			size="sm"
			variant="secondary"
			disabled={disabled || !engine.playing}
			onpointerdown={handlePadPointerDown}
			onclick={handlePadClick}
			data-testid={`${testIdPrefix}-tapped-rhythm-dictation-pad`}
		>
			{m.dictation_tapping_pad()}
		</Button>
		<Button
			size="sm"
			disabled={validateDisabled}
			onclick={handleValidate}
			data-testid={`${testIdPrefix}-tapped-rhythm-dictation-validate`}
		>
			{m.quiz_validate()}
		</Button>
	</div>

	<p
		class="text-sm text-muted-foreground"
		data-testid={`${testIdPrefix}-tapped-rhythm-dictation-status`}
	>
		{statusText}
	</p>

	{#if promptRepresentation === 'staff'}
		<TappedRhythmDictationStaffFeedback
			{values}
			{onsets}
			{detail}
			phase={engine.phase}
			playing={engine.playing}
			showTargets={targetsVisible}
			{minBeat}
			{maxBeat}
			{toleranceBeats}
			{testIdPrefix}
		/>
	{:else}
		<svg
			viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
			class="mx-auto h-auto w-full"
			role="img"
			aria-label={m.dictation_tapping_rule_label()}
			data-testid={`${testIdPrefix}-tapped-rhythm-dictation-rule`}
		>
			{#each beatTicks as beat (beat)}
				<line
					x1={xFor(beat)}
					y1={TOP}
					x2={xFor(beat)}
					y2={HEIGHT - 18}
					stroke="var(--border)"
					stroke-width="1"
					stroke-dasharray="3 4"
				/>
				<text x={xFor(beat)} y={12} text-anchor="middle" class="fill-muted-foreground text-[9px]">
					{beat + 1}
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
						y2={HEIGHT - 18}
						stroke="var(--primary)"
						stroke-width="2"
						opacity="0.55"
						data-testid={`${testIdPrefix}-tapped-rhythm-dictation-target-${index}`}
						data-onset={onset}
					/>
					<circle
						cx={xFor(onset)}
						cy={HEIGHT / 2}
						r="5"
						class="fill-primary"
						data-testid={`${testIdPrefix}-tapped-rhythm-dictation-target-dot-${index}`}
					/>
				{/each}
			{/if}

			{#each detail.tapDetails as tap, index (index)}
				<circle
					cx={xFor(tap.beat)}
					cy={HEIGHT / 2}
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

			{#if engine.playing && engine.phase >= minBeat && engine.phase <= maxBeat}
				<line
					x1={xFor(engine.phase)}
					y1={TOP - 4}
					x2={xFor(engine.phase)}
					y2={HEIGHT - 12}
					stroke="var(--destructive)"
					stroke-width="2"
					data-testid={`${testIdPrefix}-tapped-rhythm-dictation-playhead`}
					data-phase={engine.phase.toFixed(3)}
					aria-label={m.dictation_tapping_playhead()}
				/>
			{/if}
		</svg>
	{/if}

	{#if validated}
		<div
			class="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3"
			data-testid={`${testIdPrefix}-tapped-rhythm-dictation-feedback`}
		>
			<p class="text-sm font-medium">{m.dictation_feedback_title()}</p>
			<p
				class="text-sm text-muted-foreground"
				data-testid={`${testIdPrefix}-tapped-rhythm-dictation-summary`}
			>
				{detail.correct
					? m.dictation_feedback_summary_correct()
					: m.dictation_feedback_summary_incorrect()}
			</p>
			<ul class="flex flex-col gap-1 text-xs">
				{#each detail.attempts as attempt, index (index)}
					<li
						data-testid={`${testIdPrefix}-tapped-rhythm-dictation-detail-${index}`}
						data-status={attempt.status}
					>
						{m.dictation_feedback_onset({ index: index + 1 })} · {feedbackText(attempt)}
					</li>
				{/each}
				{#each detail.extraTaps as extra, index (index)}
					<li
						data-testid={`${testIdPrefix}-tapped-rhythm-dictation-extra-${index}`}
						data-status="extra"
					>
						{m.dictation_feedback_extra()} · {extra}
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	{#if showCorrection}
		<div
			class="flex flex-col gap-2 rounded-lg border border-dashed p-3"
			data-testid={`${testIdPrefix}-tapped-rhythm-dictation-correction`}
		>
			<p class="text-sm font-medium">{m.dictation_feedback_expected_onsets()}</p>
			<ol class="flex flex-wrap gap-2 text-xs">
				{#each onsets as onset, index (index)}
					<li
						class="rounded-full bg-muted px-2 py-0.5"
						data-testid={`${testIdPrefix}-tapped-rhythm-dictation-correction-target-${index}`}
						data-onset={onset}
					>
						{m.dictation_feedback_target({ index: index + 1 })} · {onset}
					</li>
				{/each}
			</ol>
		</div>
	{/if}
</div>
