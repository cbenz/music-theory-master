<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import LaneScene from './LaneScene.svelte';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import TempoControl from './TempoControl.svelte';
	import TrackEditor from './TrackEditor.svelte';
	import { LayerEngine } from './layer-engine.svelte.ts';
	import { BEATS, formatBeatDuration, formatTempoSeconds, type LaneView } from './rhythm.ts';

	// Variant D — Pistes are defined in an aside (add/remove up to 6, timbre,
	// per-track grid and tap key) while the main card is the single manipulation
	// surface that folds into concentric circles.
	const engine = new LayerEngine();
	let wrapRaf: number | undefined;
	$effect(() => () => {
		engine.dispose();
		if (wrapRaf !== undefined) cancelAnimationFrame(wrapRaf);
	});

	let wrapped = $state(false);
	let wrapT = $state(0);

	const secondsPerMeasure = $derived(formatTempoSeconds(engine.tempo));
	const beatSeconds = $derived(formatBeatDuration(engine.tempo));
	const totalHits = $derived(engine.layers.reduce((sum, layer) => sum + layer.hits.length, 0));
	const hasPolyrhythm = $derived(
		engine.layers.some((layer) => layer.hits.length === 2) &&
			engine.layers.some((layer) => layer.hits.length === 3)
	);

	const laneViews = $derived<LaneView[]>(
		engine.layers.map((layer) => ({
			id: layer.id,
			label: layer.label,
			timbre: layer.timbre,
			hits: layer.hits,
			editable: true
		}))
	);

	function setTempo(value: number): void {
		engine.tempo = value;
	}

	function toggleWrap(): void {
		wrapped = !wrapped;
		const target = wrapped ? 1 : 0;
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

	function handleAddHit(laneId: string, position: number): void {
		engine.addHit(laneId, position);
	}

	function handleRemoveHit(laneId: string, position: number): void {
		engine.removeHit(laneId, position);
	}

	function handleMoveHit(laneId: string, from: number, to: number): number {
		return engine.moveHit(laneId, from, to);
	}

	function handlePreviewHit(laneId: string): void {
		engine.previewLayer(laneId);
	}
</script>

<div class="space-y-5" data-testid="variant-d">
	<PrototypeReadout
		variant="D"
		patternLabel={`${engine.layers.length} piste${engine.layers.length > 1 ? 's' : ''} · ${totalHits} frappe${totalHits > 1 ? 's' : ''}`}
		tempo={engine.tempo}
		layerLabel={hasPolyrhythm
			? '3:2 présent'
			: `${engine.layers.length} piste${engine.layers.length > 1 ? 's' : ''}`}
		wrapMode={wrapped ? 'cercle (concentrique)' : 'ligne'}
		lastTap={engine.lastAction}
		lastLabel="dernière action"
		extra={`${engine.playing ? 'en cours' : 'arrêtée'} · ${engine.phase
			.toFixed(2)
			.replace('.', ',')} temps`}
	/>

	<header class="space-y-1">
		<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
			Variante D · Pistes et frappes
		</p>
		<h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">
			Les pistes se définissent à côté, la surface reste unique
		</h2>
		<p class="max-w-2xl text-sm text-muted-foreground">
			L'aside définit les pistes (timbre, grille, touche de frappe, ajout et suppression). La carte
			principale est la seule surface de manipulation : cliquer ajoute une frappe quantisée sur la
			grille de la piste, cliquer un point la retire, glisser le déplace, et la surface se recourbe
			en cercles concentriques.
		</p>
	</header>

	<div class="space-y-2.5 rounded-xl border bg-card px-3 py-2.5">
		<TempoControl tempo={engine.tempo} onchange={setTempo} {secondsPerMeasure} {beatSeconds} />

		<div class="flex flex-wrap items-center gap-2 border-t pt-2.5">
			<Button size="sm" onclick={() => engine.togglePlay()}>
				{engine.playing ? 'Pause' : 'Lire'}
			</Button>
			<div class="flex items-center gap-1.5" role="img" aria-label="Pulsation du métronome">
				{#each [0, 1, 2, 3] as beat (beat)}
					<span
						class={[
							'h-3 w-3 rounded-full border transition-all duration-75',
							engine.playing && Math.floor(engine.phase) % BEATS === beat
								? 'scale-125 border-primary bg-primary'
								: 'border-border bg-muted'
						]}
					></span>
				{/each}
			</div>
			<span class="ml-auto text-xs text-muted-foreground">
				Grille, timbre et frappe clavier par piste dans l'éditeur
			</span>
		</div>
	</div>

	<div class="grid items-start gap-4 lg:grid-cols-[17rem_1fr]">
		<aside
			class="rounded-xl border bg-card p-3"
			aria-label="Définition des pistes"
			data-testid="track-aside"
		>
			<TrackEditor {engine} title="Pistes" subtitle="Définition des voix · 6 pistes maximum" />
		</aside>

		<section class="space-y-3 rounded-xl border bg-card p-3" data-testid="layer-surface">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div class="space-y-0.5">
					<h3 class="text-sm font-semibold">Surface des pistes · 4 temps</h3>
					<p class="text-xs text-muted-foreground">
						Cliquer une piste ajoute une frappe · cliquer un point la retire · glisser le déplace
					</p>
				</div>
				<Button size="sm" variant="outline" onclick={toggleWrap}>
					{wrapped ? 'Dérouler en ligne' : 'Enrouler en cercle'}
				</Button>
			</div>

			<LaneScene
				lanes={laneViews}
				phase={engine.phase}
				playing={engine.playing}
				progress={wrapT}
				editable
				onAddHit={handleAddHit}
				onRemoveHit={handleRemoveHit}
				onMoveHit={handleMoveHit}
				onPreviewHit={handlePreviewHit}
				label={wrapped
					? 'Pistes rythmiques en cercles concentriques'
					: 'Pistes rythmiques en lignes'}
			/>
		</section>
	</div>
</div>
