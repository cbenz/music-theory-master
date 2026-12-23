<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import AppSwitch from './AppSwitch.svelte';
	import LaneScene from './LaneScene.svelte';
	import PrecisionCurve from './PrecisionCurve.svelte';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import TempoControl from './TempoControl.svelte';
	import {
		QUIZ_ATTEMPT_OPTIONS,
		QUIZ_TARGET,
		QUIZ_TOLERANCES,
		QuizEngine,
		type QuizAttempt,
		type QuizRun,
		type QuizToleranceId
	} from './quiz-engine.svelte.ts';
	import {
		BEATS,
		formatBeatDuration,
		formatBeats,
		formatTempoSeconds,
		type LanePoint,
		type LaneView
	} from './rhythm.ts';

	// Variant E — Quiz: 4-beat countdown, target rhythm displayed on the line or
	// circle and never played. Tap J; points are colored by proximity to the
	// target within the required precision, and the Gaussian curve summarizes
	// the attempt.
	const quiz = new QuizEngine();
	let wrapRaf: number | undefined;
	$effect(() => () => {
		quiz.dispose();
		if (wrapRaf !== undefined) cancelAnimationFrame(wrapRaf);
	});

	let view = $state<'line' | 'circle'>('line');
	let wrapT = $state(0);

	const secondsPerMeasure = $derived(formatTempoSeconds(quiz.tempo));
	const beatSeconds = $derived(formatBeatDuration(quiz.tempo));
	const displayPhase = $derived(quiz.phase < 0 ? quiz.phase + BEATS : Math.min(BEATS, quiz.phase));
	const countdown = $derived(quiz.playing && quiz.phase < 0 ? Math.ceil(-quiz.phase) : 0);
	const totalScore = $derived(
		quiz.attempts.length === 0
			? 0
			: Math.round(
					quiz.attempts.reduce((sum, attempt) => sum + attempt.score, 0) / quiz.attempts.length
				)
	);
	const inWindowCount = $derived(
		quiz.attempts.filter(
			(attempt) =>
				attempt.status === 'hit' || attempt.status === 'early' || attempt.status === 'late'
		).length
	);
	const missedCount = $derived(
		quiz.attempts.filter((attempt) => attempt.status === 'missed').length
	);

	const recordedErrors = $derived(
		quiz.attempts
			.filter((attempt) => attempt.errorMs !== null)
			.map((attempt) => attempt.errorMs as number)
	);
	const averageErrorMs = $derived(
		recordedErrors.length === 0
			? null
			: recordedErrors.reduce((sum, error) => sum + error, 0) / recordedErrors.length
	);
	const tendencyLabel = $derived.by(() => {
		if (averageErrorMs === null) return null;
		const threshold = Math.max(8, quiz.toleranceMs * 0.08);
		if (Math.abs(averageErrorMs) < threshold) return 'plutôt à l’heure';
		if (averageErrorMs < 0) {
			return `tendance à être en avance (${Math.round(Math.abs(averageErrorMs))} ms en moyenne)`;
		}
		return `tendance à être en retard (${Math.round(averageErrorMs)} ms en moyenne)`;
	});

	const bestRun = $derived(
		quiz.runs.length === 0
			? null
			: quiz.runs.reduce((best, run) => (run.score > best.score ? run : best), quiz.runs[0])
	);
	const bestScore = $derived(bestRun?.score ?? null);
	const displayedRunNumber = $derived(
		quiz.playing
			? Math.min(quiz.runs.length + 1, quiz.attemptsLimit)
			: Math.max(1, quiz.runs.length)
	);
	const startLabel = $derived(
		quiz.playing
			? 'Arrêter'
			: quiz.sessionComplete
				? 'Rejouer le quiz'
				: `Démarrer l’essai ${Math.min(quiz.runs.length + 1, quiz.attemptsLimit)}/${quiz.attemptsLimit}`
	);
	const readoutStatus = $derived(
		countdown > 0
			? `countdown ${countdown}/${BEATS}`
			: quiz.sessionComplete
				? `meilleur ${bestScore ?? 0}/100`
				: quiz.finished
					? `score ${totalScore}/100`
					: quiz.playing
						? 'essai en cours'
						: 'prêt'
	);

	const lanes = $derived.by<LaneView[]>(() => {
		const list: LaneView[] = [
			{
				id: 'target',
				label: 'Rythme cible',
				timbre: 'wood',
				hits: [...QUIZ_TARGET],
				editable: false,
				toleranceBeats: quiz.toleranceBeats
			}
		];

		function pointsForAttempt(attempts: QuizAttempt[], extras: number[]): LanePoint[] {
			const points: LanePoint[] = [];
			for (const attempt of attempts) {
				if (attempt.tap === null) continue;
				points.push({
					hit: attempt.tap,
					colorClass:
						attempt.status === 'hit'
							? 'text-emerald-600'
							: attempt.status === 'early'
								? 'text-amber-500'
								: 'text-destructive'
				});
			}
			for (const tap of extras) {
				points.push({ hit: tap, colorClass: 'text-muted-foreground' });
			}
			return points;
		}

		function addAttemptLane(
			id: string,
			label: string,
			attempts: QuizAttempt[],
			extras: number[]
		): void {
			const points = pointsForAttempt(attempts, extras);
			list.push({
				id,
				label,
				timbre: 'bell',
				hits: points.map((point) => point.hit),
				points,
				editable: false
			});
		}

		for (const run of quiz.runs) {
			addAttemptLane(`attempt-${run.index}`, `Essai ${run.index}`, run.attempts, run.extraTaps);
		}
		if (!quiz.finished) {
			const currentIndex = quiz.runs.length + 1;
			addAttemptLane(
				`attempt-${currentIndex}`,
				`Essai ${currentIndex}`,
				quiz.attempts,
				quiz.extraTaps
			);
		}
		return list;
	});

	function setTempo(value: number): void {
		quiz.tempo = value;
	}

	function setTolerance(id: QuizToleranceId): void {
		quiz.setTolerance(id);
	}

	function setMetronome(metronome: boolean): void {
		quiz.metronome = metronome;
	}

	function setAttemptsLimit(event: Event): void {
		const value = Number((event.currentTarget as HTMLSelectElement).value);
		quiz.setAttemptsLimit(value);
	}

	function tendencyFor(run: QuizRun): string {
		const errorMs = run.averageErrorMs;
		if (errorMs === null) return 'aucune frappe';
		const threshold = Math.max(8, quiz.toleranceMs * 0.08);
		if (Math.abs(errorMs) < threshold) return 'plutôt à l’heure';
		return errorMs < 0
			? `en avance (${Math.round(Math.abs(errorMs))} ms)`
			: `en retard (${Math.round(errorMs)} ms)`;
	}

	function toggleToleranceClass(active: boolean): string {
		return active
			? 'border-foreground/40 bg-accent text-accent-foreground shadow-inner hover:bg-accent/80'
			: 'text-muted-foreground';
	}

	function animateWrap(target: number): void {
		if (wrapRaf !== undefined) cancelAnimationFrame(wrapRaf);
		const from = wrapT;
		const start = performance.now();
		const duration = 620;
		const tick = (now: number) => {
			const ratio = Math.min(1, (now - start) / duration);
			const eased = ratio * ratio * (3 - 2 * ratio);
			wrapT = from + (target - from) * eased;
			if (ratio < 1) {
				wrapRaf = requestAnimationFrame(tick);
			} else {
				wrapRaf = undefined;
			}
		};
		wrapRaf = requestAnimationFrame(tick);
	}

	function selectView(tab: 'line' | 'circle'): void {
		if (tab === view) return;
		view = tab;
		animateWrap(tab === 'circle' ? 1 : 0);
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
			quiz.tap();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="space-y-5" data-testid="variant-e">
	<PrototypeReadout
		variant="E"
		patternLabel={`cible ${QUIZ_TARGET.map((hit) => formatBeats(hit)).join(' · ')}`}
		tempo={quiz.tempo}
		layerLabel={`${quiz.attempts.length} frappes cibles`}
		wrapMode={view === 'line' ? 'ligne' : 'cercle (concentrique)'}
		lastTap={quiz.lastTap}
		extra={`essai ${displayedRunNumber}/${quiz.attemptsLimit} · ${readoutStatus} · ${displayPhase
			.toFixed(2)
			.replace('.', ',')} temps · métronome ${quiz.metronome ? 'activé' : 'coupé'}`}
	/>

	<header class="space-y-1">
		<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
			Variante E · Quiz de frappe
		</p>
		<h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">
			Taper un rythme visible, sans l'entendre
		</h2>
		<p class="max-w-2xl text-sm text-muted-foreground">
			Le countdown initial de 4 temps annonce le tempo, puis les essais s'enchaînent sans pause.
			Chaque essai garde sa ligne de frappes sur la timeline. Appuyez sur J ou touchez le pad quand
			le curseur passe sur chaque point ; la couleur de vos frappes et la courbe Gaussienne
			indiquent leur précision.
		</p>
	</header>

	<div class="space-y-2.5 rounded-xl border bg-card px-3 py-2.5">
		<TempoControl tempo={quiz.tempo} onchange={setTempo} {secondsPerMeasure} {beatSeconds} />

		<div class="flex flex-wrap items-center gap-2 border-t pt-2.5">
			<Button size="sm" onclick={() => (quiz.playing ? quiz.stop() : quiz.start())}>
				{startLabel}
			</Button>
			<div class="flex items-center gap-2">
				<AppSwitch
					checked={quiz.metronome}
					onchange={setMetronome}
					label="Métronome pendant le countdown et l'essai"
				/>
				<span class="text-xs font-medium">Métronome</span>
			</div>
			<div class="ml-auto flex flex-wrap items-center gap-2">
				<label class="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
					Essais
					<select
						class="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
						value={quiz.attemptsLimit}
						disabled={quiz.playing}
						onchange={setAttemptsLimit}
						aria-label="Nombre d'essais"
					>
						{#each QUIZ_ATTEMPT_OPTIONS as option (option)}
							<option value={option}>{option}</option>
						{/each}
					</select>
				</label>
				<div class="flex flex-wrap items-center gap-1.5">
					<span class="text-xs text-muted-foreground">Précision requise</span>
					{#each QUIZ_TOLERANCES as tolerance (tolerance.id)}
						<Button
							size="sm"
							variant="outline"
							class={toggleToleranceClass(quiz.toleranceId === tolerance.id)}
							aria-pressed={quiz.toleranceId === tolerance.id}
							disabled={quiz.playing}
							onclick={() => setTolerance(tolerance.id)}
						>
							{tolerance.label}
						</Button>
					{/each}
					<span class="text-xs text-muted-foreground tabular-nums">
						±{Math.round(quiz.toleranceMs)} ms
					</span>
				</div>
			</div>
		</div>
	</div>

	<div class="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-3 py-2.5">
		<span class="text-xs font-medium text-muted-foreground">Afficher la cible</span>
		<div
			role="tablist"
			aria-label="Vue du rythme cible"
			class="inline-flex rounded-lg border bg-muted/40 p-0.5"
		>
			<button
				type="button"
				role="tab"
				aria-selected={view === 'line'}
				class={[
					'rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
					view === 'line'
						? 'bg-card text-foreground shadow-sm'
						: 'text-muted-foreground hover:text-foreground'
				]}
				onclick={() => selectView('line')}
			>
				Ligne
			</button>
			<button
				type="button"
				role="tab"
				aria-selected={view === 'circle'}
				class={[
					'rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
					view === 'circle'
						? 'bg-card text-foreground shadow-sm'
						: 'text-muted-foreground hover:text-foreground'
				]}
				onclick={() => selectView('circle')}
			>
				Cercle
			</button>
		</div>
	</div>

	<div class="rounded-xl border bg-card p-3">
		<LaneScene
			{lanes}
			phase={displayPhase}
			playing={quiz.playing}
			progress={wrapT}
			showSegments={false}
			label={view === 'line'
				? 'Rythme cible en lignes avec le curseur'
				: 'Rythme cible en cercles concentriques avec le rayon'}
		/>
	</div>

	<div class="grid gap-4 lg:grid-cols-[19rem_1fr]">
		<Card.Root>
			<Card.Header class="p-4 pb-2">
				<Card.Title class="text-base">
					Votre frappe · essai {displayedRunNumber}/{quiz.attemptsLimit}
				</Card.Title>
				<Card.Description>
					Pad tactile ou clavier : <kbd class="rounded border px-1 text-[10px]">J</kbd>. Le rythme
					cible n'est jamais joué.
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-3 p-4 pt-2">
				<button
					type="button"
					class="flex min-h-40 w-full touch-manipulation flex-col items-center justify-center gap-1 rounded-2xl border-2 border-primary/40 bg-primary/10 px-3 py-5 text-center transition-transform select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-[0.98]"
					aria-label="Frapper le rythme (touche J)"
					onpointerdown={() => quiz.tap()}
				>
					<span class="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
						Frapper
					</span>
					<span class="text-3xl font-semibold tabular-nums">
						{countdown > 0 ? countdown : 'J'}
					</span>
					<span class="text-[11px] text-muted-foreground">
						{countdown > 0
							? `countdown · ${countdown}/${BEATS} temps`
							: quiz.playing
								? 'au passage du curseur'
								: quiz.finished
									? 'essai terminé'
									: 'démarrer puis taper'}
					</span>
				</button>

				<p class="text-xs text-muted-foreground">
					Dernière frappe :
					<span class="font-medium text-foreground">{quiz.lastTap}</span>
				</p>

				{#if tendencyLabel}
					<p class="text-xs text-muted-foreground">
						Tendance : <span class="font-medium text-foreground">{tendencyLabel}</span>
					</p>
				{/if}

				{#if quiz.finished}
					<div class="space-y-1 rounded-lg border bg-muted/20 p-3 text-center">
						<p class="text-3xl font-semibold tabular-nums">
							{totalScore}
							<span class="text-sm font-normal text-muted-foreground"> / 100</span>
						</p>
						<p class="text-xs text-muted-foreground">
							{inWindowCount}/{quiz.attempts.length} frappes dans la précision requise ·
							{missedCount} ratée{missedCount > 1 ? 's' : ''}
						</p>
						{#if bestRun}
							<p class="text-xs font-medium">
								{quiz.sessionComplete ? 'Meilleur' : 'Meilleur actuel'} : {bestScore}/100 (essai
								{bestRun.index})
							</p>
						{/if}
					</div>
				{/if}
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header class="p-4 pb-2">
				<Card.Title class="text-base">Précision des frappes</Card.Title>
				<Card.Description>
					La note décroît selon une gaussienne autour de la cible ; la bande dégradée autour des
					points correspond à la précision requise.
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-4 p-4 pt-2">
				<PrecisionCurve
					attempts={quiz.attempts}
					extraTaps={quiz.extraTaps}
					toleranceBeats={quiz.toleranceBeats}
					toleranceMs={quiz.toleranceMs}
				/>

				{#if quiz.runs.length > 0}
					<div class="space-y-1.5">
						<p class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
							Essais
						</p>
						{#each quiz.runs as run (run.index)}
							<div
								class={[
									'flex flex-wrap items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-xs',
									run.score === bestScore ? 'border-emerald-600/50 bg-emerald-500/10' : 'bg-card'
								]}
							>
								<span class="flex items-center gap-2">
									<span class="font-medium">Essai {run.index}</span>
									{#if run.score === bestScore}
										<span
											class="rounded bg-emerald-600/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
										>
											Meilleur
										</span>
									{/if}
								</span>
								<span class="text-muted-foreground">
									{run.inWindowCount}/{run.attempts.length} dans la précision · {tendencyFor(run)}
								</span>
								<span class="font-semibold tabular-nums">{run.score}/100</span>
							</div>
						{/each}
					</div>
				{/if}
			</Card.Content>
		</Card.Root>
	</div>
</div>
