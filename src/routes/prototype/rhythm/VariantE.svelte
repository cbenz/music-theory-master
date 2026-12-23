<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import LaneScene from './LaneScene.svelte';
	import PrecisionCurve from './PrecisionCurve.svelte';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import TempoControl from './TempoControl.svelte';
	import {
		QUIZ_TARGET,
		QUIZ_TOLERANCES,
		QuizEngine,
		type AttemptStatus,
		type QuizToleranceId
	} from './quiz-engine.svelte.ts';
	import {
		BEATS,
		formatBeatDuration,
		formatBeats,
		formatTempoSeconds,
		type LaneView
	} from './rhythm.ts';

	// Variant E — Quiz: the target rhythm is displayed on the line or circle and
	// not played. Tap at the right moments; each tap is scored against the
	// target with a Gaussian precision curve and a configurable hit window.
	const quiz = new QuizEngine();
	$effect(() => () => quiz.dispose());

	let view = $state<'line' | 'circle'>('line');

	const secondsPerMeasure = $derived(formatTempoSeconds(quiz.tempo));
	const beatSeconds = $derived(formatBeatDuration(quiz.tempo));
	const displayPhase = $derived(Math.min(BEATS, Math.max(0, quiz.phase)));
	const countIn = $derived(quiz.playing && quiz.phase < 0);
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

	const lanes = $derived.by<LaneView[]>(() => {
		const list: LaneView[] = [
			{
				id: 'target',
				label: 'Rythme cible',
				timbre: 'wood',
				hits: [...QUIZ_TARGET],
				editable: false
			}
		];
		const taps = [
			...quiz.attempts
				.filter((attempt) => attempt.tap !== null)
				.map((attempt) => attempt.tap as number),
			...quiz.extraTaps
		];
		if (taps.length > 0) {
			list.push({
				id: 'taps',
				label: 'Vos frappes',
				timbre: 'bell',
				hits: taps,
				editable: false
			});
		}
		return list;
	});

	const statusLabels: Record<AttemptStatus, string> = {
		pending: 'en attente',
		hit: 'à l’heure',
		early: 'en avance',
		late: 'en retard',
		missed: 'ratée'
	};

	const statusClasses: Record<AttemptStatus, string> = {
		pending: 'text-muted-foreground',
		hit: 'text-emerald-700 dark:text-emerald-300',
		early: 'text-amber-700 dark:text-amber-300',
		late: 'text-destructive',
		missed: 'text-muted-foreground'
	};

	function setTempo(value: number): void {
		quiz.tempo = value;
	}

	function setTolerance(id: QuizToleranceId): void {
		quiz.setTolerance(id);
	}

	function toggleToleranceClass(active: boolean): string {
		return active
			? 'border-foreground/40 bg-accent text-accent-foreground shadow-inner hover:bg-accent/80'
			: 'text-muted-foreground';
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
		const key = event.key.toLowerCase();
		if (event.code === 'Space' || key === ' ' || key === 'j') {
			event.preventDefault();
			quiz.tap();
		}
	}

	function errorLabel(errorMs: number | null): string {
		if (errorMs === null) return '';
		const rounded = Math.round(errorMs);
		if (rounded === 0) return '0 ms';
		return `${rounded > 0 ? '+' : '−'}${Math.abs(rounded)} ms`;
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="space-y-5" data-testid="variant-e">
	<PrototypeReadout
		variant="E"
		patternLabel={`cible ${QUIZ_TARGET.map((hit) => formatBeats(hit)).join(' · ')}`}
		tempo={quiz.tempo}
		layerLabel={`${quiz.attempts.length} frappes cibles`}
		wrapMode={view === 'line' ? 'ligne (onglet)' : 'cercle (onglet)'}
		lastTap={quiz.lastTap}
		extra={`${
			quiz.finished ? `score ${totalScore}/100` : quiz.playing ? 'essai en cours' : 'prêt'
		} · ${displayPhase.toFixed(2).replace('.', ',')} temps`}
	/>

	<header class="space-y-1">
		<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
			Variante E · Quiz de frappe
		</p>
		<h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">
			Taper un rythme visible, sans l'entendre
		</h2>
		<p class="max-w-2xl text-sm text-muted-foreground">
			Le rythme cible est affiché sur la ligne ou le cercle et n'est pas joué. Tapez avec Espace ou
			le pad quand le curseur passe sur chaque point ; chaque frappe est notée selon une gaussienne
			centrée sur la cible.
		</p>
	</header>

	<div class="space-y-2.5 rounded-xl border bg-card px-3 py-2.5">
		<TempoControl tempo={quiz.tempo} onchange={setTempo} {secondsPerMeasure} {beatSeconds} />

		<div class="flex flex-wrap items-center gap-2 border-t pt-2.5">
			<Button size="sm" onclick={() => (quiz.playing ? quiz.stop() : quiz.start())}>
				{quiz.playing ? 'Arrêter' : quiz.finished ? 'Rejouer' : 'Démarrer l’essai'}
			</Button>
			<div class="ml-auto flex flex-wrap items-center gap-1.5">
				<span class="text-xs text-muted-foreground">Fenêtre de tir</span>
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
				onclick={() => (view = 'line')}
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
				onclick={() => (view = 'circle')}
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
			progress={view === 'line' ? 0 : 1}
			label={view === 'line'
				? 'Rythme cible en lignes avec le curseur'
				: 'Rythme cible en cercles concentriques avec le rayon'}
		/>
	</div>

	<div class="grid gap-4 lg:grid-cols-[19rem_1fr]">
		<Card.Root>
			<Card.Header class="p-4 pb-2">
				<Card.Title class="text-base">Votre frappe</Card.Title>
				<Card.Description>
					Pad tactile ou clavier : <kbd class="rounded border px-1 text-[10px]">Espace</kbd> ou
					<kbd class="rounded border px-1 text-[10px]">J</kbd>. Le rythme cible n'est jamais joué.
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-3 p-4 pt-2">
				<button
					type="button"
					class="flex min-h-40 w-full touch-manipulation flex-col items-center justify-center gap-1 rounded-2xl border-2 border-primary/40 bg-primary/10 px-3 py-5 text-center transition-transform select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-[0.98]"
					aria-label="Frapper le rythme (Espace)"
					onpointerdown={() => quiz.tap()}
				>
					<span class="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
						Frapper
					</span>
					<span class="text-3xl font-semibold">Espace</span>
					<span class="text-[11px] text-muted-foreground">
						{countIn
							? 'Préparez-vous…'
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

				{#if quiz.finished}
					<div class="rounded-lg border bg-muted/20 p-3 text-center">
						<p class="text-3xl font-semibold tabular-nums">
							{totalScore}
							<span class="text-sm font-normal text-muted-foreground"> / 100</span>
						</p>
						<p class="text-xs text-muted-foreground">
							{inWindowCount}/{quiz.attempts.length} frappes dans la fenêtre · {missedCount} ratée{missedCount >
							1
								? 's'
								: ''}
						</p>
					</div>
				{/if}
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header class="p-4 pb-2">
				<Card.Title class="text-base">Précision des frappes</Card.Title>
				<Card.Description>
					La note décroît selon une gaussienne autour de la cible ; la fenêtre de tir est réglable
					ci-dessus.
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-4 p-4 pt-2">
				<PrecisionCurve
					attempts={quiz.attempts}
					extraTaps={quiz.extraTaps}
					toleranceBeats={quiz.toleranceBeats}
					toleranceMs={quiz.toleranceMs}
				/>

				<div class="grid gap-1.5 sm:grid-cols-2">
					{#each quiz.attempts as attempt, index (attempt.target)}
						<div
							class="flex items-center justify-between gap-2 rounded-md border bg-card px-2 py-1.5 text-xs"
						>
							<span class="flex items-center gap-1.5">
								<span class="font-mono text-muted-foreground">{index + 1}</span>
								<span>cible {formatBeats(attempt.target)}</span>
							</span>
							<span class={['font-medium', statusClasses[attempt.status]]}>
								{statusLabels[attempt.status]}
								{#if attempt.status !== 'pending' && attempt.status !== 'missed'}
									· {attempt.score} %
									{#if attempt.errorMs !== null}
										· {errorLabel(attempt.errorMs)}
									{/if}
								{/if}
							</span>
						</div>
					{/each}
				</div>

				{#if quiz.extraTaps.length > 0}
					<p class="text-xs text-destructive">
						{quiz.extraTaps.length} frappe{quiz.extraTaps.length > 1 ? 's' : ''} hors fenêtre, non comptée{quiz
							.extraTaps.length > 1
							? 's'
							: ''}.
					</p>
				{/if}
			</Card.Content>
		</Card.Root>
	</div>
</div>
