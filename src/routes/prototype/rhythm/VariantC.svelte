<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import AppSwitch from './AppSwitch.svelte';
	import LaneScene from './LaneScene.svelte';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import TempoControl from './TempoControl.svelte';
	import TrackEditor from './TrackEditor.svelte';
	import { LayerEngine } from './layer-engine.svelte.ts';
	import { BEATS, formatBeatDuration, formatTempoSeconds, type LaneView } from './rhythm.ts';

	// Variant C — Explorer: pistes in lines and concentric circles, with a switch
	// for side-by-side dual view and tabs for single view. Tracks are added in
	// the shared editor (max 6), each with its own grid, timbre and tap key.
	const engine = new LayerEngine();
	let wrapRaf: number | undefined;
	$effect(() => () => {
		engine.dispose();
		stopMorph();
	});

	let dual = $state(true);
	let activeTab = $state<'line' | 'circle'>('line');
	let wrapT = $state(0);

	const secondsPerMeasure = $derived(formatTempoSeconds(engine.tempo));
	const beatSeconds = $derived(formatBeatDuration(engine.tempo));
	const totalHits = $derived(engine.layers.reduce((sum, layer) => sum + layer.hits.length, 0));
	const lanes = $derived<LaneView[]>(
		engine.layers.map((layer) => ({
			id: layer.id,
			label: layer.label,
			timbre: layer.timbre,
			hits: layer.hits,
			editable: true
		}))
	);
	const wrapModeLabel = $derived(
		dual ? 'double (gauche / droite)' : activeTab === 'line' ? 'ligne' : 'cercle (concentrique)'
	);

	function stopMorph(): void {
		if (wrapRaf !== undefined) {
			cancelAnimationFrame(wrapRaf);
			wrapRaf = undefined;
		}
	}

	function animateWrap(target: number): void {
		stopMorph();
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

	function setDual(next: boolean): void {
		stopMorph();
		dual = next;
		if (!next) wrapT = activeTab === 'circle' ? 1 : 0;
	}

	function selectTab(tab: 'line' | 'circle'): void {
		if (tab === activeTab) return;
		activeTab = tab;
		animateWrap(tab === 'circle' ? 1 : 0);
	}

	function setTempo(value: number): void {
		engine.tempo = value;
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

<div class="space-y-5" data-testid="variant-c">
	<PrototypeReadout
		variant="C"
		patternLabel={`${engine.layers.length} piste${engine.layers.length > 1 ? 's' : ''} · ${totalHits} frappe${totalHits > 1 ? 's' : ''}`}
		tempo={engine.tempo}
		layerLabel={`${engine.layers.length} piste${engine.layers.length > 1 ? 's' : ''}`}
		wrapMode={wrapModeLabel}
		lastTap={engine.lastAction}
		lastLabel="dernière action"
		extra={`${engine.playing ? 'en cours' : 'arrêtée'} · ${engine.phase
			.toFixed(2)
			.replace('.', ',')} temps`}
	/>

	<header class="space-y-1">
		<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
			Variante C · Explorer, lignes et cercles
		</p>
		<h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">
			Les pistes s'enroulent en cercles concentriques
		</h2>
		<p class="max-w-2xl text-sm text-muted-foreground">
			Chaque piste est une voie avec ses frappes (points) et ses durées (segments entre deux
			points). Le switch affiche les deux vues côte à côte ; désactivé, les onglets passent d'une
			vue à l'autre avec le morphing.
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

	<div class="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-3 py-2.5">
		<div class="flex items-center gap-2">
			<AppSwitch checked={dual} onchange={setDual} label="Afficher les deux vues côte à côte" />
			<span class="text-xs font-medium">Deux vues</span>
		</div>

		{#if !dual}
			<div
				role="tablist"
				aria-label="Vue du rythme"
				class="inline-flex rounded-lg border bg-muted/40 p-0.5"
			>
				<button
					type="button"
					role="tab"
					aria-selected={activeTab === 'line'}
					class={[
						'rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
						activeTab === 'line'
							? 'bg-card text-foreground shadow-sm'
							: 'text-muted-foreground hover:text-foreground'
					]}
					onclick={() => selectTab('line')}
				>
					Ligne
				</button>
				<button
					type="button"
					role="tab"
					aria-selected={activeTab === 'circle'}
					class={[
						'rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
						activeTab === 'circle'
							? 'bg-card text-foreground shadow-sm'
							: 'text-muted-foreground hover:text-foreground'
					]}
					onclick={() => selectTab('circle')}
				>
					Cercle
				</button>
			</div>
		{/if}
	</div>

	{#if dual}
		<div class="grid items-start gap-4 md:grid-cols-2">
			<div class="rounded-xl border bg-card p-3">
				<LaneScene
					{lanes}
					phase={engine.phase}
					playing={engine.playing}
					progress={0}
					editable
					onAddHit={handleAddHit}
					onRemoveHit={handleRemoveHit}
					onMoveHit={handleMoveHit}
					onPreviewHit={handlePreviewHit}
					label="Pistes rythmiques en lignes"
				/>
			</div>
			<div class="rounded-xl border bg-card p-3">
				<LaneScene
					{lanes}
					phase={engine.phase}
					playing={engine.playing}
					progress={1}
					editable
					onAddHit={handleAddHit}
					onRemoveHit={handleRemoveHit}
					onMoveHit={handleMoveHit}
					onPreviewHit={handlePreviewHit}
					label="Pistes rythmiques en cercles concentriques"
				/>
			</div>
		</div>
	{:else}
		<div class="rounded-xl border bg-card p-3">
			<LaneScene
				{lanes}
				phase={engine.phase}
				playing={engine.playing}
				progress={wrapT}
				editable
				onAddHit={handleAddHit}
				onRemoveHit={handleRemoveHit}
				onMoveHit={handleMoveHit}
				onPreviewHit={handlePreviewHit}
				label={activeTab === 'line'
					? 'Pistes rythmiques en lignes'
					: 'Pistes rythmiques en cercles concentriques'}
			/>
		</div>
	{/if}

	<p class="text-xs text-muted-foreground">
		Cliquer une piste ajoute une frappe sur sa grille · cliquer un point la retire · glisser le
		déplace · utiliser la touche ou le bouton « Frapper » pour jouer dans la piste.
	</p>

	<section class="rounded-xl border bg-card p-3">
		<TrackEditor
			{engine}
			title="Pistes"
			subtitle="Timbre, grille et frappe clavier par piste · 6 pistes maximum"
		/>
	</section>
</div>
