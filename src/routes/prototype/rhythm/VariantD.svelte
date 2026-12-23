<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import TempoControl from './TempoControl.svelte';
	import TimbreSelect from './TimbreSelect.svelte';
	import { LayerEngine } from './layer-engine.svelte.ts';
	import {
		BEATS,
		QUANTIZATIONS,
		formatBeatDuration,
		formatBeats,
		formatTempoSeconds,
		segmentsFromHits,
		timbreById,
		type QuantizationId,
		type TimbreId
	} from './rhythm.ts';

	// Variant D — One manipulation surface: each layer is a lane of hits.
	// Click an empty cell to add a quantized hit, click a hit to remove it,
	// drag a hit to move it on the grid. Segments show the distance between
	// consecutive hits. Layers can be added and removed freely.
	type DragState = {
		layerId: string;
		original: number;
		current: number;
		moved: boolean;
		startX: number;
	};

	const engine = new LayerEngine();
	let drag = $state<DragState | null>(null);
	$effect(() => () => engine.dispose());

	const phasePercent = $derived((engine.phase / BEATS) * 100);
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

	const gridTicks = $derived(Array.from({ length: engine.divisions + 1 }, (_, index) => index));
	const laneRows = $derived(
		engine.layers.map((layer) => ({
			layer,
			timbre: timbreById(layer.timbre),
			segments: segmentsFromHits(layer.hits),
			setTimbre: (timbre: TimbreId) => engine.setTimbre(layer.id, timbre)
		}))
	);

	function isNear(position: number, threshold = 0.14): boolean {
		if (!engine.playing) return false;
		const direct = Math.abs(engine.phase - position);
		return Math.min(direct, BEATS - direct) < threshold;
	}

	function trackRect(layerId: string): DOMRect | null {
		const element = document.querySelector<HTMLElement>(`[data-track="${layerId}"]`);
		return element ? element.getBoundingClientRect() : null;
	}

	function positionFromPointer(layerId: string, clientX: number): number | null {
		const rect = trackRect(layerId);
		if (!rect || rect.width === 0) return null;
		const fraction = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
		return fraction * BEATS;
	}

	function handleTrackPointerDown(event: PointerEvent, layerId: string): void {
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		const target = event.currentTarget as HTMLElement;
		if (event.target !== target) return;
		const position = positionFromPointer(layerId, event.clientX);
		if (position !== null) engine.addHit(layerId, position);
	}

	function startDrag(event: PointerEvent, layerId: string, hit: number): void {
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		event.stopPropagation();
		event.preventDefault();
		drag = {
			layerId,
			original: hit,
			current: hit,
			moved: false,
			startX: event.clientX
		};
	}

	function handlePointerMove(event: PointerEvent): void {
		if (!drag) return;
		if (!drag.moved && Math.abs(event.clientX - drag.startX) < 4) return;
		drag.moved = true;
		const position = positionFromPointer(drag.layerId, event.clientX);
		if (position === null) return;
		const next = engine.moveHit(drag.layerId, drag.current, position);
		if (Math.abs(next - drag.current) > 0.0001) drag.current = next;
	}

	function handlePointerUp(): void {
		if (!drag) return;
		const finished = drag;
		drag = null;
		if (!finished.moved) {
			engine.removeHit(finished.layerId, finished.original);
		} else {
			engine.previewLayer(finished.layerId);
		}
	}

	function setQuantization(quantization: QuantizationId): void {
		engine.quantization = quantization;
		engine.lastAction = `quantisation ${QUANTIZATIONS.find((item) => item.id === quantization)?.label}`;
	}

	function setTempo(value: number): void {
		engine.tempo = value;
	}
</script>

<svelte:window
	onpointermove={handlePointerMove}
	onpointerup={handlePointerUp}
	onpointercancel={handlePointerUp}
/>

<div class="space-y-5" data-testid="variant-d">
	<PrototypeReadout
		variant="D"
		patternLabel={`${engine.layers.length} couche(s) · ${totalHits} frappe(s) · grille ${quantizationLabel}`}
		tempo={engine.tempo}
		layerLabel={hasPolyrhythm ? '3:2 présent' : `${engine.layers.length} couche(s)`}
		wrapMode="linéaire (pas de cercle)"
		lastTap={engine.lastAction}
		lastLabel="dernière action"
		extra={`${engine.playing ? 'en cours' : 'arrêtée'} · ${engine.phase
			.toFixed(2)
			.replace('.', ',')} temps`}
	/>

	<header class="space-y-1">
		<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
			Variante D · Couches et frappes
		</p>
		<h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">
			Une seule surface, autant de couches que nécessaire
		</h2>
		<p class="max-w-2xl text-sm text-muted-foreground">
			Chaque couche est une voie de frappes quantisées sur la grille choisie. Les segments relient
			les frappes : leur longueur est la distance entre deux points. Cliquer ajoute ou retire une
			frappe, glisser la déplace.
		</p>
	</header>

	<TempoControl tempo={engine.tempo} onchange={setTempo} {secondsPerMeasure} {beatSeconds} />

	<div class="flex flex-col gap-3 rounded-xl border bg-card px-3 py-2.5">
		<div class="flex flex-wrap items-center gap-2">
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
						variant={engine.quantization === quantization.id ? 'default' : 'outline'}
						aria-pressed={engine.quantization === quantization.id}
						onclick={() => setQuantization(quantization.id)}
					>
						{quantization.label}
					</Button>
				{/each}
			</div>
		</div>
		<div class="flex flex-wrap items-center gap-1.5 border-t pt-2">
			<Button variant="outline" size="sm" onclick={() => engine.resetPolyrhythm()}>
				Exemple 3:2
			</Button>
			<Button variant="ghost" size="sm" onclick={() => engine.resetDefault()}>Réinitialiser</Button>
			<span class="ml-auto text-xs text-muted-foreground">
				4 temps · {engine.divisions} cases par mesure
			</span>
		</div>
	</div>

	<section class="space-y-3 rounded-xl border bg-card p-3" data-testid="layer-surface">
		<div class="grid grid-cols-[7.5rem_1fr] items-center gap-2 sm:grid-cols-[11rem_1fr]">
			<span class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
				Mesure · 4 temps
			</span>
			<div class="relative h-6">
				{#each [0, 1, 2, 3, 4] as boundary (boundary)}
					<div
						class="absolute top-2 h-3 w-px -translate-x-1/2 bg-border"
						style:left={`${(boundary / BEATS) * 100}%`}
					></div>
				{/each}
				{#each [0, 1, 2, 3] as beat (beat)}
					<span
						class="absolute top-0 -translate-x-1/2 text-[10px] tracking-wider text-muted-foreground uppercase"
						style:left={`${((beat + 0.5) / BEATS) * 100}%`}
					>
						temps {beat + 1}
					</span>
				{/each}
			</div>
		</div>

		{#each laneRows as row (row.layer.id)}
			<div class="grid grid-cols-[7.5rem_1fr] items-center gap-2 sm:grid-cols-[11rem_1fr]">
				<div class="space-y-1">
					<div class="flex items-center gap-1.5">
						<span class={['h-2.5 w-2.5 rounded-full', row.timbre.bgClass]}></span>
						<span class="truncate text-xs font-semibold">{row.layer.label}</span>
						<span class="text-[10px] text-muted-foreground">
							{row.layer.hits.length} frappe{row.layer.hits.length > 1 ? 's' : ''}
						</span>
					</div>
					<div class="flex items-center gap-1">
						<TimbreSelect
							value={row.layer.timbre}
							onchange={row.setTimbre}
							label={`Timbre de ${row.layer.label}`}
						/>
						{#if engine.layers.length > 1}
							<button
								type="button"
								class="flex h-8 w-8 items-center justify-center rounded-md border border-input text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
								aria-label={`Supprimer ${row.layer.label}`}
								onclick={() => engine.removeLayer(row.layer.id)}
							>
								×
							</button>
						{/if}
					</div>
				</div>

				<div
					class="relative h-16 touch-none rounded-lg border bg-muted/20 select-none"
					data-track={row.layer.id}
					role="group"
					aria-label={`${row.layer.label} · grille de frappes`}
					onpointerdown={(event) => handleTrackPointerDown(event, row.layer.id)}
				>
					{#each gridTicks as tick (tick)}
						<div
							class={[
								'pointer-events-none absolute inset-y-0 w-px',
								tick % (engine.divisions / BEATS) === 0 ? 'bg-border' : 'bg-border/50'
							]}
							style:left={`${(tick / engine.divisions) * 100}%`}
						></div>
					{/each}

					{#each row.segments as segment (`${row.layer.id}-${segment.id}`)}
						<div
							class={[
								'pointer-events-none absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full opacity-45',
								row.timbre.bgClass
							]}
							style:left={`${(segment.start / BEATS) * 100}%`}
							style:width={`${(segment.length / BEATS) * 100}%`}
						></div>
					{/each}

					{#each row.layer.hits as hit (`${row.layer.id}-hit-${hit}`)}
						<button
							type="button"
							class={[
								'absolute top-1/2 z-10 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center rounded-full border-2 border-background shadow transition-transform active:cursor-grabbing',
								row.timbre.bgClass,
								isNear(hit) ? 'scale-125' : ''
							]}
							style:left={`${(hit / BEATS) * 100}%`}
							aria-label={`${row.layer.label} · frappe à ${formatBeats(hit)} (cliquer pour retirer, glisser pour déplacer)`}
							onpointerdown={(event) => startDrag(event, row.layer.id, hit)}
						>
							<span class="sr-only">{formatBeats(hit)}</span>
						</button>
					{/each}

					<div
						class="pointer-events-none absolute inset-y-0 z-20 w-px bg-destructive/80"
						style:left={`${phasePercent}%`}
					></div>
				</div>
			</div>
		{/each}

		<div class="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
			<Button size="sm" variant="outline" onclick={() => engine.addLayer()}>
				+ Ajouter une couche
			</Button>
			<span class="text-xs text-muted-foreground">
				Cliquer vide = ajouter · cliquer un point = retirer · glisser un point = déplacer
			</span>
		</div>
	</section>
</div>
