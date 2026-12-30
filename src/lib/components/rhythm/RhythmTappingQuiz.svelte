<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { NativeSelect } from '#lib/components/ui/native-select/index.ts';
	import Slider from '#lib/components/NativeRangeSlider.svelte';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import {
		RHYTHM_TAPPING_ATTEMPT_OPTIONS,
		RHYTHM_TAPPING_BEATS,
		RHYTHM_TAPPING_DEFAULT_TEMPO,
		RHYTHM_TAPPING_MAX_TEMPO,
		RHYTHM_TAPPING_MIN_TEMPO,
		RHYTHM_TAPPING_TOLERANCES,
		getTappingBestScore,
		getTappingTrend,
		summarizeTappingSession,
		type RhythmTappingToleranceId
	} from '#lib/domain/index.ts';
	import { messageTextWith } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import RhythmTappingCurve from './RhythmTappingCurve.svelte';
	import RhythmTappingTimeline from './RhythmTappingTimeline.svelte';
	import { TappingEngine } from './tapping-engine.svelte.ts';

	let {
		tempo = RHYTHM_TAPPING_DEFAULT_TEMPO,
		tolerance = 'normal',
		attempts = 3,
		metronome = true,
		mode = 'tutorial',
		topicId,
		oninteract,
		testId = 'rhythm-tapping'
	}: {
		tempo?: number;
		tolerance?: RhythmTappingToleranceId;
		attempts?: number;
		metronome?: boolean;
		mode?: 'tutorial' | 'quiz';
		topicId?: string;
		oninteract?: () => void;
		testId?: string;
	} = $props();

	const engine = new TappingEngine();
	untrack(() => {
		engine.tempo = Math.min(RHYTHM_TAPPING_MAX_TEMPO, Math.max(RHYTHM_TAPPING_MIN_TEMPO, tempo));
		engine.metronome = metronome;
		engine.toleranceId = RHYTHM_TAPPING_TOLERANCES.some((item) => item.id === tolerance)
			? tolerance
			: 'normal';
		engine.setAttemptsLimit(attempts);
	});

	let recorded = $state(false);

	const countdown = $derived(engine.playing && engine.phase < 0 ? Math.ceil(-engine.phase) : 0);
	const totalScore = $derived(
		engine.runs.length === 0
			? 0
			: Math.round(engine.runs.reduce((sum, run) => sum + run.score, 0) / engine.runs.length)
	);
	const inWindowCount = $derived(engine.runs.reduce((sum, run) => sum + run.inWindowCount, 0));
	const missedCount = $derived(engine.runs.reduce((sum, run) => sum + run.missedCount, 0));
	const totalTargets = $derived(engine.runs.reduce((sum, run) => sum + run.attempts.length, 0));
	const bestScore = $derived(getTappingBestScore(engine.runs));
	const bestRun = $derived(
		engine.runs.length === 0
			? null
			: engine.runs.reduce((best, run) => (run.score > best.score ? run : best), engine.runs[0])
	);
	const trend = $derived(getTappingTrend(engine.runs, engine.toleranceMs));
	const displayedRunNumber = $derived(
		engine.playing
			? Math.min(engine.runs.length + 1, engine.attemptsLimit)
			: Math.max(1, engine.runs.length)
	);

	const startLabel = $derived(
		engine.playing
			? m.rhythm_tapping_stop()
			: engine.sessionComplete
				? m.rhythm_tapping_replay()
				: m.rhythm_tapping_start()
	);

	const statusText = $derived(
		countdown > 0
			? m.rhythm_tapping_status_countdown({ count: countdown, beats: RHYTHM_TAPPING_BEATS })
			: engine.finished
				? m.rhythm_tapping_status_finished()
				: engine.playing
					? m.rhythm_tapping_status_playing({
							index: displayedRunNumber,
							total: engine.attemptsLimit
						})
					: m.rhythm_tapping_status_ready()
	);

	const lastTapText = $derived.by(() => {
		const lastTap = engine.lastTap;
		switch (lastTap.kind) {
			case 'none':
				return m.rhythm_tapping_no_tap();
			case 'countdown':
				return m.rhythm_tapping_last_countdown();
			case 'too-early':
				return m.rhythm_tapping_last_too_early();
			case 'out':
				return m.rhythm_tapping_last_out();
			case 'run-end':
				return m.rhythm_tapping_last_run_end();
			case 'scored': {
				const timing =
					lastTap.status === 'early'
						? m.rhythm_tapping_last_early({ ms: Math.abs(Math.round(lastTap.errorMs)) })
						: lastTap.status === 'late'
							? m.rhythm_tapping_last_late({ ms: Math.round(lastTap.errorMs) })
							: m.rhythm_tapping_last_hit();
				return `${timing} · ${m.rhythm_tapping_score({ score: lastTap.score })}`;
			}
		}
	});

	const trendText = $derived.by(() => {
		if (trend.direction === 'none' || trend.averageErrorMs === null) {
			return m.rhythm_tapping_trend_none();
		}
		const ms = Math.abs(Math.round(trend.averageErrorMs));
		if (trend.direction === 'on-time') return m.rhythm_tapping_trend_on_time();
		if (trend.direction === 'early') return m.rhythm_tapping_trend_early({ ms });
		return m.rhythm_tapping_trend_late({ ms });
	});

	const summary = $derived(summarizeTappingSession(engine.runs, engine.toleranceMs));

	onMount(() => {
		void userDataStore.init();
	});

	onDestroy(() => {
		engine.dispose();
	});

	$effect(() => {
		if (mode !== 'quiz' || !topicId || !engine.finished || recorded) return;
		recorded = true;
		const runs = engine.runs.map((run) => ({
			...run,
			attempts: run.attempts.map((attempt) => ({ ...attempt })),
			extraTaps: [...run.extraTaps]
		}));
		void userDataStore.recordRhythmTappingSession(topicId, { runs });
	});

	function interact(): void {
		oninteract?.();
	}

	function startOrStop(): void {
		if (engine.playing) {
			engine.stop();
			return;
		}
		recorded = false;
		engine.start();
		interact();
	}

	function tapOnce(): void {
		if (!engine.playing) return;
		engine.tap();
		interact();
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

	function handleTempoInput(event: Event & { currentTarget: HTMLInputElement }): void {
		engine.setTempo(Number(event.currentTarget.value));
		interact();
	}

	function handleAttemptsChange(event: Event & { currentTarget: HTMLSelectElement }): void {
		engine.setAttemptsLimit(Number(event.currentTarget.value));
		interact();
	}

	function handleTolerance(id: RhythmTappingToleranceId): void {
		engine.setTolerance(id);
		interact();
	}

	function handleMetronome(checked: boolean): void {
		engine.metronome = checked;
		interact();
	}

	function toleranceLabel(id: RhythmTappingToleranceId): string {
		const definition = RHYTHM_TAPPING_TOLERANCES.find((item) => item.id === id);
		return messageTextWith(definition?.labelKey) ?? id;
	}

	function padHint(): string {
		if (countdown > 0) {
			return m.rhythm_tapping_pad_countdown({ count: countdown, beats: RHYTHM_TAPPING_BEATS });
		}
		if (engine.playing) return m.rhythm_tapping_pad_playing();
		if (engine.finished) return m.rhythm_tapping_pad_finished();
		return m.rhythm_tapping_pad_waiting();
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div
	class="flex flex-col gap-5"
	data-testid={testId}
	data-playing={engine.playing ? 'true' : 'false'}
	data-finished={engine.finished ? 'true' : 'false'}
	data-phase={engine.phase.toFixed(2)}
	data-tempo={engine.tempo}
	data-tolerance={engine.toleranceId}
	data-attempts={engine.attemptsLimit}
>
	{#if mode === 'quiz'}
		<header class="flex flex-col gap-2">
			<p class="text-sm font-medium tracking-wide text-muted-foreground uppercase">
				{m.activity_kind_quiz()}
			</p>
			<h1 class="text-3xl font-semibold tracking-tight">{m.rhythm_tapping_title()}</h1>
			<p class="max-w-2xl text-base leading-relaxed text-muted-foreground">
				{m.rhythm_tapping_intro()}
			</p>
		</header>
	{/if}

	<div class="flex flex-col gap-3 rounded-xl border bg-card px-3 py-3">
		<div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
			<label for={`${testId}-tempo`} class="text-sm font-medium whitespace-nowrap">
				{m.rhythm_tapping_tempo()}
			</label>
			<Slider
				id={`${testId}-tempo`}
				min={RHYTHM_TAPPING_MIN_TEMPO}
				max={RHYTHM_TAPPING_MAX_TEMPO}
				step="1"
				value={engine.tempo}
				oninput={handleTempoInput}
				class="min-w-32 flex-1"
				aria-label={m.rhythm_tapping_tempo()}
				data-testid={`${testId}-tempo`}
			/>
			<output class="font-mono text-sm font-semibold tabular-nums">
				{m.rhythm_tempo_bpm({ tempo: engine.tempo })}
			</output>
			<span class="text-xs text-muted-foreground tabular-nums">
				{m.rhythm_tapping_seconds_per_beat({ seconds: (60 / engine.tempo).toFixed(2) })}
			</span>
		</div>

		<div class="flex flex-wrap items-center gap-3 border-t pt-3">
			<Button size="sm" onclick={startOrStop} data-testid={`${testId}-start`}>
				{startLabel}
			</Button>
			<label class="flex items-center gap-2 text-xs font-medium">
				<Switch
					checked={engine.metronome}
					onCheckedChange={handleMetronome}
					aria-label={m.rhythm_tapping_metronome_label()}
					data-testid={`${testId}-metronome`}
				/>
				{m.rhythm_tapping_metronome()}
			</label>
			<div class="ml-auto flex flex-wrap items-center gap-3">
				<label class="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
					{m.rhythm_tapping_attempts()}
					<NativeSelect
						class="h-8 w-auto text-xs"
						value={engine.attemptsLimit}
						disabled={engine.playing}
						onchange={handleAttemptsChange}
						aria-label={m.rhythm_tapping_attempts_label()}
						data-testid={`${testId}-attempts`}
					>
						{#each RHYTHM_TAPPING_ATTEMPT_OPTIONS as option (option)}
							<option value={option}>{option}</option>
						{/each}
					</NativeSelect>
				</label>
				<div class="flex flex-wrap items-center gap-1.5">
					<span class="text-xs text-muted-foreground">{m.rhythm_tapping_precision()}</span>
					{#each RHYTHM_TAPPING_TOLERANCES as item (item.id)}
						<Button
							size="sm"
							variant={engine.toleranceId === item.id ? 'default' : 'outline'}
							aria-pressed={engine.toleranceId === item.id}
							disabled={engine.playing}
							onclick={() => handleTolerance(item.id)}
							data-testid={`${testId}-tolerance-${item.id}`}
						>
							{toleranceLabel(item.id)}
						</Button>
					{/each}
					<span class="text-xs text-muted-foreground tabular-nums">
						{m.rhythm_tapping_tolerance_ms({ ms: Math.round(engine.toleranceMs) })}
					</span>
				</div>
			</div>
		</div>
	</div>

	<div class="flex flex-wrap items-center justify-between gap-2">
		<p class="text-sm font-medium" data-testid={`${testId}-status`}>{statusText}</p>
		<p class="text-xs text-muted-foreground tabular-nums">
			{m.rhythm_tapping_phase({
				phase: Math.max(0, Math.min(RHYTHM_TAPPING_BEATS, engine.phase)).toFixed(2)
			})}
		</p>
	</div>

	<div class="rounded-xl border bg-card p-3">
		<RhythmTappingTimeline
			runs={engine.runs}
			currentAttempts={engine.attempts}
			currentExtraTaps={engine.extraTaps}
			phase={engine.phase}
			playing={engine.playing}
			finished={engine.finished}
			toleranceBeats={engine.toleranceBeats}
			testId={`${testId}-timeline`}
		/>
	</div>

	<div class="grid gap-4 lg:grid-cols-[19rem_1fr]">
		<Card.Root class="gap-0 py-0">
			<Card.Header class="p-4 pb-2">
				<Card.Title class="text-base">
					{m.rhythm_tapping_pad_title({
						index: displayedRunNumber,
						total: engine.attemptsLimit
					})}
				</Card.Title>
				<Card.Description>
					{m.rhythm_tapping_pad_description()}
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-3 p-4 pt-2">
				<button
					type="button"
					class="flex min-h-36 w-full touch-manipulation flex-col items-center justify-center gap-1 rounded-2xl border-2 border-primary/40 bg-primary/10 px-3 py-5 text-center transition-transform select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-[0.98]"
					aria-label={m.rhythm_tapping_pad_label()}
					data-testid={`${testId}-pad`}
					onpointerdown={(event) => {
						event.preventDefault();
						tapOnce();
					}}
					onkeydown={(event) => {
						if (event.key === ' ' || event.key === 'Enter') {
							event.preventDefault();
							tapOnce();
						}
					}}
				>
					<span class="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
						{m.rhythm_tapping_pad_action()}
					</span>
					<span class="text-3xl font-semibold tabular-nums">
						{countdown > 0 ? countdown : 'J'}
					</span>
					<span class="text-[11px] text-muted-foreground">{padHint()}</span>
				</button>

				<p class="text-xs text-muted-foreground" data-testid={`${testId}-last-tap`}>
					{m.rhythm_tapping_last_tap()} :
					<span class="font-medium text-foreground">{lastTapText}</span>
				</p>

				{#if engine.finished}
					<div
						class="space-y-1 rounded-lg border bg-muted/20 p-3 text-center"
						data-testid={`${testId}-result`}
					>
						<h2 class="text-sm font-semibold">{m.rhythm_tapping_result_title()}</h2>
						<p class="text-3xl font-semibold tabular-nums" data-testid={`${testId}-total-score`}>
							{m.rhythm_tapping_score({ score: totalScore })}
						</p>
						<p class="text-xs text-muted-foreground" data-testid={`${testId}-result-detail`}>
							{m.rhythm_tapping_result_in_window({
								hit: inWindowCount,
								total: totalTargets,
								missed: missedCount
							})}
						</p>
						{#if bestRun && bestScore !== null}
							<p class="text-xs font-medium" data-testid={`${testId}-best`}>
								{m.rhythm_tapping_best_score()} :
								{m.rhythm_tapping_best_score_value({
									score: bestScore,
									index: bestRun.index
								})}
							</p>
						{/if}
					</div>
				{/if}
			</Card.Content>
		</Card.Root>

		<Card.Root class="gap-0 py-0">
			<Card.Header class="p-4 pb-2">
				<Card.Title class="text-base">{m.rhythm_tapping_curve_title()}</Card.Title>
				<Card.Description>
					{m.rhythm_tapping_curve_description()}
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-4 p-4 pt-2">
				<RhythmTappingCurve
					attempts={engine.attempts}
					extraTaps={engine.extraTaps}
					toleranceBeats={engine.toleranceBeats}
					toleranceMs={engine.toleranceMs}
					testId={`${testId}-curve`}
				/>

				<div
					class="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-2 text-xs"
				>
					<span class="text-muted-foreground">{m.rhythm_tapping_trend_title()}</span>
					<span class="font-medium" data-testid={`${testId}-trend`}>{trendText}</span>
				</div>

				<div
					class="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-2 text-xs"
				>
					<span class="text-muted-foreground">{m.rhythm_tapping_best_score()}</span>
					<span class="font-medium" data-testid={`${testId}-best-score`}>
						{#if bestScore !== null && bestRun}
							{m.rhythm_tapping_best_score_value({ score: bestScore, index: bestRun.index })}
						{:else}
							{m.rhythm_tapping_best_none()}
						{/if}
					</span>
				</div>

				{#if engine.runs.length > 0}
					<div class="space-y-1.5">
						<p class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
							{m.rhythm_tapping_runs_title()}
						</p>
						{#each engine.runs as run (run.index)}
							<div
								class={[
									'flex flex-wrap items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-xs',
									run.score === bestScore ? 'border-emerald-600/50 bg-emerald-500/10' : 'bg-card'
								]}
								data-testid={`${testId}-run-${run.index}`}
							>
								<span class="flex items-center gap-2">
									<span class="font-medium">
										{m.rhythm_tapping_attempt_lane({ index: run.index })}
									</span>
									{#if run.score === bestScore}
										<span
											class="rounded bg-emerald-600/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
										>
											{m.rhythm_tapping_best_badge()}
										</span>
									{/if}
								</span>
								<span class="text-muted-foreground">
									{m.rhythm_tapping_run_summary({
										inWindow: run.inWindowCount,
										total: run.attempts.length,
										score: run.score
									})}
								</span>
							</div>
						{/each}
					</div>
				{/if}

				{#if engine.runs.length > 0}
					<p class="text-[11px] text-muted-foreground tabular-nums">
						{m.rhythm_tapping_summary({
							attempts: summary.attempts,
							successes: summary.successes
						})}
					</p>
				{/if}
			</Card.Content>
		</Card.Root>
	</div>
</div>
