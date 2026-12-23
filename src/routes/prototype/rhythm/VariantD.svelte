<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import LaneScene from './LaneScene.svelte';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import TempoControl from './TempoControl.svelte';
	import TimbreSelect from './TimbreSelect.svelte';
	import { LayerEngine } from './layer-engine.svelte.ts';
	import {
		BEATS,
		QUANTIZATIONS,
		formatBeatDuration,
		formatTempoSeconds,
		timbreById,
		type LaneView,
		type QuantizationId,
		type TimbreId
	} from './rhythm.ts';

	// Variant D — Pistes are defined in an aside (label, timbre, removal) while
	// the main card is the single manipulation surface: click to add a quantized
	// hit, click a hit to remove it, drag a hit to move it, and fold the whole
	// set of lanes into concentric circles.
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
	const quantizationLabel = $derived(
		QUANTIZATIONS.find((quantization) => quantization.id === engine.quantization)?.label ?? ''
	);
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

	const laneRows = $derived(
		engine.layers.map((layer) => ({
			layer,
			timbre: timbreById(layer.timbre),
			setTimbre: (timbre: TimbreId) => engine.setTimbre(layer.id, timbre)
		}))
	);

	function setTempo(value: number): void {
		engine.tempo = value;
	}

	function setQuantization(quantization: QuantizationId): void {
		engine.quantization = quantization;
		engine.lastAction = `quantisation ${
			QUANTIZATIONS.find((item) => item.id === quantization)?.label ?? ''
		}`;
	}

	function toggleClass(active: boolean): string {
		return active
			? 'border-foreground/40 bg-accent text-accent-foreground shadow-inner hover:bg-accent/80'
			: 'text-muted-foreground';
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
		patternLabel={`${engine.layers.length} piste${engine.layers.length > 1 ? 's' : ''} · ${totalHits} frappe${totalHits > 1 ? 's' : ''} · grille ${quantizationLabel}`}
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
			L'aside définit les pistes (timbre, ajout, suppression). La carte principale est la seule
			surface de manipulation : cliquer ajoute une frappe quantisée, cliquer un point la retire,
			glisser le déplace, et la surface se recourbe en cercles concentriques.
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
			<div class="ml-auto flex flex-wrap items-center gap-1.5">
				<span class="text-xs text-muted-foreground">Quantisation</span>
				{#each QUANTIZATIONS as quantization (quantization.id)}
					<Button
						size="sm"
						variant="outline"
						class={toggleClass(engine.quantization === quantization.id)}
						aria-pressed={engine.quantization === quantization.id}
						onclick={() => setQuantization(quantization.id)}
					>
						{quantization.label}
					</Button>
				{/each}
			</div>
		</div>
	</div>

	<div class="grid items-start gap-4 lg:grid-cols-[17rem_1fr]">
		<aside
			class="space-y-3 rounded-xl border bg-card p-3"
			aria-label="Définition des pistes"
			data-testid="track-aside"
		>
			<div class="flex items-center justify-between gap-2">
				<div>
					<h3 class="text-sm font-semibold">Pistes</h3>
					<p class="text-[11px] text-muted-foreground">Définition des voix</p>
				</div>
				<Button size="sm" variant="outline" onclick={() => engine.addLayer()}>+ Ajouter</Button>
			</div>

			<div class="space-y-2">
				{#each laneRows as row (row.layer.id)}
					<div class="space-y-2 rounded-lg border bg-muted/20 p-2">
						<div class="flex items-center gap-1.5">
							<span class={['h-2.5 w-2.5 shrink-0 rounded-full', row.timbre.bgClass]}></span>
							<span class="min-w-0 flex-1 truncate text-xs font-semibold">
								{row.layer.label}
							</span>
							<span class="text-[10px] whitespace-nowrap text-muted-foreground">
								{row.layer.hits.length} frappe{row.layer.hits.length > 1 ? 's' : ''}
							</span>
							{#if engine.layers.length > 1}
								<button
									type="button"
									class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-input text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
									aria-label={`Supprimer ${row.layer.label}`}
									onclick={() => engine.removeLayer(row.layer.id)}
								>
									×
								</button>
							{/if}
						</div>
						<TimbreSelect
							value={row.layer.timbre}
							onchange={row.setTimbre}
							label={`Timbre de ${row.layer.label}`}
						/>
					</div>
				{/each}
			</div>

			<div class="flex flex-wrap gap-1.5 border-t pt-3">
				<Button variant="outline" size="sm" onclick={() => engine.resetPolyrhythm()}>
					Exemple 3:2
				</Button>
				<Button variant="ghost" size="sm" onclick={() => engine.resetDefault()}>
					Réinitialiser
				</Button>
			</div>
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
