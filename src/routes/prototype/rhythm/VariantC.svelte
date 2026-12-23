<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import LaneScene from './LaneScene.svelte';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import TempoControl from './TempoControl.svelte';
	import TimbreSelect from './TimbreSelect.svelte';
	import { RhythmEngine } from './rhythm-engine.svelte.ts';
	import {
		BEATS,
		QUANTIZATIONS,
		formatBeatDuration,
		formatBeats,
		formatTempoSeconds,
		layerActiveLabel,
		timbreById,
		type LaneView,
		type QuantizationId,
		type TimbreId
	} from './rhythm.ts';

	// Variant C — Lanes that curl into concentric circles. Ligne and Cercle are
	// independent view toggles (at least one stays on, both stack vertically);
	// the morph animation only runs when moving between single line and single
	// circle views. Lanes and points are directly editable.
	const engine = new RhythmEngine();
	let wrapRaf: number | undefined;
	$effect(() => () => {
		engine.dispose();
		stopMorph();
	});

	let showLine = $state(true);
	let showCircle = $state(true);
	let wrapT = $state(1);

	const secondsPerMeasure = $derived(formatTempoSeconds(engine.tempo));
	const beatSeconds = $derived(formatBeatDuration(engine.tempo));
	const quantizationLabel = $derived(
		QUANTIZATIONS.find((quantization) => quantization.id === engine.quantization)?.label ?? ''
	);
	const baseHitsLabel = $derived(
		engine.baseHits.length === 0
			? 'aucune frappe'
			: engine.baseHits.map((hit) => formatBeats(hit)).join(' · ')
	);
	const singleView = $derived(
		showLine !== showCircle ? (showLine ? ('line' as const) : ('circle' as const)) : null
	);
	const wrapModeLabel = $derived(
		showLine && showCircle
			? 'ligne + cercle (empilés)'
			: showLine
				? 'ligne'
				: 'cercle (concentrique)'
	);

	const lanes = $derived.by<LaneView[]>(() => {
		const list: LaneView[] = [
			{
				id: 'base',
				label: 'Piste 1',
				timbre: engine.baseTimbre,
				hits: engine.baseHits
			}
		];
		if (engine.layerTwo) {
			list.push({
				id: 'two',
				label: 'Piste 2',
				timbre: engine.twoTimbre,
				hits: engine.twoHits
			});
		}
		if (engine.layerThree) {
			list.push({
				id: 'three',
				label: 'Piste 3',
				timbre: engine.threeTimbre,
				hits: engine.threeHits
			});
		}
		if (engine.taps.length > 0) {
			list.push({
				id: 'taps',
				label: 'Frappes',
				timbre: 'bell',
				hits: engine.taps.map((tap) => tap.position),
				editable: false
			});
		}
		return list;
	});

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

	function toggleLine(): void {
		if (showLine && !showCircle) return;
		showLine = !showLine;
		stopMorph();
		if (!showLine && showCircle) wrapT = 1;
		else if (showLine && !showCircle) wrapT = 0;
	}

	function toggleCircle(): void {
		if (showCircle && !showLine) return;
		showCircle = !showCircle;
		stopMorph();
		if (!showLine && showCircle) wrapT = 1;
		else if (showLine && !showCircle) wrapT = 0;
	}

	function morphTo(target: 'line' | 'circle'): void {
		if (target === 'circle') {
			showLine = false;
			showCircle = true;
			animateWrap(1);
		} else {
			showLine = true;
			showCircle = false;
			animateWrap(0);
		}
	}

	function toggleClass(active: boolean): string {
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
		if (event.code === 'Space' || key === ' ') {
			event.preventDefault();
			engine.tap('right');
		} else if (key === 'f') {
			engine.tap('left');
		} else if (key === 'j') {
			engine.tap('right');
		}
	}

	function setTempo(value: number): void {
		engine.tempo = value;
	}

	function setQuantization(quantization: QuantizationId): void {
		engine.quantization = quantization;
	}

	function setBaseTimbre(timbre: TimbreId): void {
		engine.baseTimbre = timbre;
	}

	function setTwoTimbre(timbre: TimbreId): void {
		engine.twoTimbre = timbre;
	}

	function setThreeTimbre(timbre: TimbreId): void {
		engine.threeTimbre = timbre;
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

<svelte:window onkeydown={handleKeydown} />

<div class="space-y-5" data-testid="variant-c">
	<PrototypeReadout
		variant="C"
		patternLabel={`${baseHitsLabel} · grille ${quantizationLabel}`}
		tempo={engine.tempo}
		layerLabel={layerActiveLabel(engine.layerTwo, engine.layerThree)}
		wrapMode={wrapModeLabel}
		lastTap={engine.lastTap}
		extra={`${engine.playing ? 'en cours' : 'arrêtée'} · ${engine.phase
			.toFixed(2)
			.replace('.', ',')} temps · ${lanes.length} piste${lanes.length > 1 ? 's' : ''}`}
	/>

	<header class="space-y-1">
		<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
			Variante C · Lignes et cercles
		</p>
		<h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">
			Les pistes s'enroulent en cercles concentriques
		</h2>
		<p class="max-w-2xl text-sm text-muted-foreground">
			Chaque piste est une voie avec ses frappes (points) et ses durées (segments entre deux
			points). Activez Ligne, Cercle ou les deux ; le passage entre ligne et cercle en vue unique
			anime le recourbement.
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
				<span class="text-xs text-muted-foreground">Grille</span>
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

	<div class="space-y-2 rounded-xl border bg-card px-3 py-2.5">
		<div class="flex flex-wrap items-center gap-2">
			<span class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
				Vues
			</span>
			<Button
				size="sm"
				variant="outline"
				class={toggleClass(showLine)}
				aria-pressed={showLine}
				aria-disabled={showLine && !showCircle ? 'true' : undefined}
				title={showLine && !showCircle ? 'Au moins une vue doit rester active' : undefined}
				onclick={toggleLine}
			>
				<span
					class={[
						'h-2 w-2 rounded-full border',
						showLine ? 'border-foreground bg-foreground' : 'border-muted-foreground/60'
					]}
				></span>
				Ligne
			</Button>
			<Button
				size="sm"
				variant="outline"
				class={toggleClass(showCircle)}
				aria-pressed={showCircle}
				aria-disabled={showCircle && !showLine ? 'true' : undefined}
				title={showCircle && !showLine ? 'Au moins une vue doit rester active' : undefined}
				onclick={toggleCircle}
			>
				<span
					class={[
						'h-2 w-2 rounded-full border',
						showCircle ? 'border-foreground bg-foreground' : 'border-muted-foreground/60'
					]}
				></span>
				Cercle
			</Button>
			{#if singleView}
				<Button
					size="sm"
					variant="outline"
					onclick={() => morphTo(singleView === 'line' ? 'circle' : 'line')}
				>
					{singleView === 'line' ? 'Passer au cercle' : 'Passer à la ligne'}
				</Button>
			{/if}
			<span class="ml-auto text-xs text-muted-foreground"> Activer Ligne, Cercle ou les deux </span>
		</div>
	</div>

	{#if showLine && showCircle}
		<div class="space-y-4">
			<div class="rounded-xl border bg-card p-3">
				<div class="mb-1 flex items-center justify-between text-xs text-muted-foreground">
					<span class="font-semibold text-foreground">Ligne</span>
					<span>pistes superposées</span>
				</div>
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
				<div class="mb-1 flex items-center justify-between text-xs text-muted-foreground">
					<span class="font-semibold text-foreground">Cercle</span>
					<span>une piste par anneau</span>
				</div>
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
			<div class="mb-1 flex items-center justify-between text-xs text-muted-foreground">
				<span class="font-semibold text-foreground">
					{showLine ? 'Ligne' : 'Cercle'}
				</span>
				<span>{showLine ? 'pistes superposées' : 'une piste par anneau'}</span>
			</div>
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
				label={showLine
					? 'Pistes rythmiques en lignes'
					: 'Pistes rythmiques en cercles concentriques'}
			/>
		</div>
	{/if}

	<div
		class="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border bg-muted/20 px-3 py-2 text-[11px] text-muted-foreground"
	>
		{#each lanes as lane (lane.id)}
			<span class="inline-flex items-center gap-1.5">
				<span class={['h-2.5 w-2.5 rounded-full', timbreById(lane.timbre).bgClass]}></span>
				{lane.label} · {timbreById(lane.timbre).label}
			</span>
		{/each}
		<span>
			Cliquer une piste ajoute une frappe · cliquer un point la retire · glisser le déplace
		</span>
	</div>

	<div class="grid gap-4 md:grid-cols-2">
		<Card.Root>
			<Card.Header class="p-4 pb-2">
				<Card.Title class="text-base">Pistes</Card.Title>
				<Card.Description>
					Chaque piste a son timbre de percussion. Les pistes 2 et 3 ajoutent respectivement 2 et 3
					frappes sur la mesure.
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-3 p-4 pt-2">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="inline-flex items-center gap-1.5 text-xs font-medium">
						<span class={['h-2.5 w-2.5 rounded-full', timbreById(engine.baseTimbre).bgClass]}>
						</span>
						Piste 1 · éditable
					</span>
					<TimbreSelect
						value={engine.baseTimbre}
						onchange={setBaseTimbre}
						label="Timbre de la piste 1"
					/>
				</div>
				<div class="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
					<Button
						size="sm"
						variant="outline"
						class={toggleClass(engine.layerTwo)}
						aria-pressed={engine.layerTwo}
						onclick={() => engine.toggleLayer('two')}
					>
						Piste 2 · 2 frappes
					</Button>
					{#if engine.layerTwo}
						<TimbreSelect
							value={engine.twoTimbre}
							onchange={setTwoTimbre}
							label="Timbre de la piste 2"
						/>
					{/if}
				</div>
				<div class="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
					<Button
						size="sm"
						variant="outline"
						class={toggleClass(engine.layerThree)}
						aria-pressed={engine.layerThree}
						onclick={() => engine.toggleLayer('three')}
					>
						Piste 3 · 3 frappes
					</Button>
					{#if engine.layerThree}
						<TimbreSelect
							value={engine.threeTimbre}
							onchange={setThreeTimbre}
							label="Timbre de la piste 3"
						/>
					{/if}
				</div>
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header class="p-4 pb-2">
				<Card.Title class="text-base">Frappes libres</Card.Title>
				<Card.Description>
					Pads tactiles ou clavier : <kbd class="rounded border px-1 text-[10px]">F</kbd> main
					gauche, <kbd class="rounded border px-1 text-[10px]">J</kbd> ou
					<kbd class="rounded border px-1 text-[10px]">Espace</kbd> main droite. En lecture, les frappes
					rejoignent la voie « Frappes » et y restent. Piste Explorer / quiz : taper puis quantiser, ou
					comparer à un oracle (hors périmètre ici).
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-3 p-4 pt-2">
				<div class="grid grid-cols-2 gap-3">
					<button
						type="button"
						class="flex min-h-24 touch-manipulation flex-col items-center justify-center gap-1 rounded-2xl border-2 border-primary/40 bg-primary/10 px-3 py-4 text-center transition-transform select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-[0.97]"
						aria-label="Frapper main gauche, touche F"
						onpointerdown={() => engine.tap('left')}
					>
						<span class="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
							Main gauche
						</span>
						<span class="text-2xl font-semibold">F</span>
						<span class="text-[11px] text-muted-foreground">toucher / clic</span>
					</button>
					<button
						type="button"
						class="flex min-h-24 touch-manipulation flex-col items-center justify-center gap-1 rounded-2xl border-2 border-amber-500/40 bg-amber-500/10 px-3 py-4 text-center transition-transform select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-[0.97]"
						aria-label="Frapper main droite, touche J ou Espace"
						onpointerdown={() => engine.tap('right')}
					>
						<span class="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
							Main droite
						</span>
						<span class="text-2xl font-semibold">J</span>
						<span class="text-[11px] text-muted-foreground">ou Espace</span>
					</button>
				</div>

				<div class="flex flex-wrap items-center gap-1.5">
					<Button
						variant="outline"
						size="sm"
						disabled={engine.taps.length === 0}
						onclick={() => engine.quantizeTaps()}
					>
						Quantiser les frappes
					</Button>
					<Button
						variant="ghost"
						size="sm"
						disabled={engine.taps.length === 0}
						onclick={() => engine.clearTaps()}
					>
						Effacer les frappes
					</Button>
				</div>

				<p class="text-xs text-muted-foreground">
					Dernière frappe :
					<span class="font-medium text-foreground">{engine.lastTap}</span>
					· {engine.taps.length} frappe(s) conservée(s)
				</p>
			</Card.Content>
		</Card.Root>
	</div>
</div>
