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
		POLYRHYTHM,
		PRESETS,
		formatBeatDuration,
		formatTempoSeconds,
		hitsFromPattern,
		layerActiveLabel,
		patternSummary,
		timbreById,
		type LaneView,
		type TimbreId
	} from './rhythm.ts';

	// Variant C — Lanes that fold into concentric circles. The same lanes are
	// rendered side by side (dual view) or morphed between straight lines and
	// circles when wrapping/unwrapping.
	type ViewMode = 'dual' | 'single';

	const engine = new RhythmEngine();
	let wrapRaf: number | undefined;
	$effect(() => () => {
		engine.dispose();
		if (wrapRaf !== undefined) cancelAnimationFrame(wrapRaf);
	});

	let mode = $state<ViewMode>('dual');
	let wrapped = $state(true);
	let wrapT = $state(1);

	const secondsPerMeasure = $derived(formatTempoSeconds(engine.tempo));
	const beatSeconds = $derived(formatBeatDuration(engine.tempo));
	const wrapModeLabel = $derived(
		mode === 'dual'
			? 'double (lignes + cercles)'
			: wrapped
				? 'enroulé (cercles concentriques)'
				: 'déroulé (lignes)'
	);

	const cells = $derived(
		engine.pattern.map((active, index) => ({ id: `slot-${index}`, active, index }))
	);

	const lanes = $derived.by<LaneView[]>(() => {
		const list: LaneView[] = [
			{
				id: 'base',
				label: 'Motif',
				timbre: engine.baseTimbre,
				hits: hitsFromPattern(engine.pattern)
			}
		];
		if (engine.layerTwo) {
			list.push({
				id: 'two',
				label: 'Couche 2',
				timbre: engine.twoTimbre,
				hits: [...POLYRHYTHM.two]
			});
		}
		if (engine.layerThree) {
			list.push({
				id: 'three',
				label: 'Couche 3',
				timbre: engine.threeTimbre,
				hits: [...POLYRHYTHM.three]
			});
		}
		if (engine.taps.length > 0) {
			list.push({
				id: 'taps',
				label: 'Frappes',
				timbre: 'bell',
				hits: engine.taps.map((tap) => tap.position)
			});
		}
		return list;
	});

	function animateWrap(target: number): void {
		if (wrapRaf !== undefined) cancelAnimationFrame(wrapRaf);
		const from = wrapT;
		const start = performance.now();
		const duration = 550;
		const tick = (now: number) => {
			const ratio = Math.min(1, (now - start) / duration);
			const eased = ratio * ratio * (3 - 2 * ratio);
			wrapT = from + (target - from) * eased;
			if (ratio < 1) wrapRaf = requestAnimationFrame(tick);
			else wrapRaf = undefined;
		};
		wrapRaf = requestAnimationFrame(tick);
	}

	function showDual(): void {
		mode = 'dual';
		if (wrapRaf !== undefined) {
			cancelAnimationFrame(wrapRaf);
			wrapRaf = undefined;
		}
	}

	function showSingle(nextWrapped: boolean): void {
		mode = 'single';
		wrapped = nextWrapped;
		animateWrap(nextWrapped ? 1 : 0);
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

	function applyPreset(preset: readonly boolean[]): void {
		engine.setPattern(preset);
	}

	function setTempo(value: number): void {
		engine.tempo = value;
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
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="space-y-5" data-testid="variant-c">
	<PrototypeReadout
		variant="C"
		patternLabel={patternSummary(engine.pattern)}
		tempo={engine.tempo}
		layerLabel={layerActiveLabel(engine.layerTwo, engine.layerThree)}
		wrapMode={wrapModeLabel}
		lastTap={engine.lastTap}
		extra={`${engine.playing ? 'en cours' : 'arrêtée'} · ${engine.phase
			.toFixed(2)
			.replace('.', ',')} temps · ${lanes.length} voie(s)`}
	/>

	<header class="space-y-1">
		<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
			Variante C · Cercle et double vue
		</p>
		<h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">
			Les voies s'enroulent en cercles concentriques
		</h2>
		<p class="max-w-2xl text-sm text-muted-foreground">
			Chaque couche est une voie avec ses frappes (points) et ses durées (segments entre deux
			points). Enrouler anime les voies vers des cercles concentriques ; le curseur devient un rayon
			tournant.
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
			<div class="ml-auto flex items-center gap-2">
				<span class="text-xs text-muted-foreground">Timbre du motif</span>
				<TimbreSelect value={engine.baseTimbre} onchange={setBaseTimbre} label="Timbre du motif" />
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2 border-t pt-2">
			<span class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
				Enroulement
			</span>
			<div class="flex flex-wrap gap-1.5">
				<Button
					size="sm"
					variant={mode === 'dual' ? 'default' : 'outline'}
					aria-pressed={mode === 'dual'}
					onclick={showDual}
				>
					Double vue
				</Button>
				<Button
					size="sm"
					variant={mode === 'single' && wrapped ? 'default' : 'outline'}
					aria-pressed={mode === 'single' && wrapped}
					onclick={() => showSingle(true)}
				>
					Enrouler
				</Button>
				<Button
					size="sm"
					variant={mode === 'single' && !wrapped ? 'default' : 'outline'}
					aria-pressed={mode === 'single' && !wrapped}
					onclick={() => showSingle(false)}
				>
					Dérouler
				</Button>
			</div>
			<span class="ml-auto hidden text-xs text-muted-foreground lg:inline">
				{lanes.length} voie{lanes.length > 1 ? 's' : ''} ·
				{lanes.length > 1 ? 'cercles concentriques' : 'cercle'}
			</span>
		</div>
	</div>

	{#if mode === 'dual'}
		<div class="grid items-start gap-4 md:grid-cols-2">
			<div class="rounded-xl border bg-card p-3">
				<div class="mb-1 flex items-center justify-between text-xs text-muted-foreground">
					<span class="font-semibold text-foreground">Lignes</span>
					<span>voies superposées</span>
				</div>
				<LaneScene
					{lanes}
					phase={engine.phase}
					playing={engine.playing}
					progress={0}
					label="Voies rythmiques en lignes"
				/>
			</div>
			<div class="rounded-xl border bg-card p-3">
				<div class="mb-1 flex items-center justify-between text-xs text-muted-foreground">
					<span class="font-semibold text-foreground">Cercles concentriques</span>
					<span>une voie par rayon</span>
				</div>
				<LaneScene
					{lanes}
					phase={engine.phase}
					playing={engine.playing}
					progress={1}
					label="Voies rythmiques en cercles concentriques"
				/>
			</div>
		</div>
	{:else}
		<div class="rounded-xl border bg-card p-3">
			<div class="mb-1 flex items-center justify-between text-xs text-muted-foreground">
				<span class="font-semibold text-foreground">
					{wrapped ? 'Cercles concentriques' : 'Lignes'}
				</span>
				<span>{wrapped ? 'enroulé' : 'déroulé'}</span>
			</div>
			<LaneScene
				{lanes}
				phase={engine.phase}
				playing={engine.playing}
				progress={wrapT}
				label="Voies rythmiques animées entre lignes et cercles"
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
		<span class="hidden sm:inline">
			point = frappe · segment = distance jusqu'à la frappe suivante
		</span>
	</div>

	<div class="grid gap-4 md:grid-cols-2">
		<Card.Root>
			<Card.Header class="p-4 pb-2">
				<Card.Title class="text-base">Motif de base · 4 temps</Card.Title>
				<Card.Description>
					Cliquez les 8 cases de ½ temps. Le motif boucle pendant que vous frappez par-dessus.
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-3 p-4 pt-2">
				<div class="grid grid-cols-8 gap-1">
					{#each cells as cell (cell.id)}
						<button
							type="button"
							class={[
								'h-10 rounded-md border text-[11px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
								cell.active
									? 'border-primary bg-primary text-primary-foreground'
									: 'border-border bg-card text-muted-foreground hover:bg-accent'
							]}
							aria-pressed={cell.active}
							aria-label={`Case ${cell.index + 1} de ½ temps`}
							onclick={() => engine.toggleSlot(cell.index)}
						>
							{cell.active ? '½' : '·'}
						</button>
					{/each}
				</div>
				<div class="flex flex-wrap gap-1.5">
					<Button variant="outline" size="sm" onclick={() => applyPreset(PRESETS.regular)}>
						Régulier
					</Button>
					<Button variant="outline" size="sm" onclick={() => applyPreset(PRESETS.varied)}>
						Varié
					</Button>
					<Button variant="ghost" size="sm" onclick={() => applyPreset(PRESETS.empty)}>
						Effacer
					</Button>
				</div>
				<div class="flex flex-wrap items-center gap-2 border-t pt-3">
					<Button
						size="sm"
						variant={engine.layerTwo ? 'default' : 'outline'}
						aria-pressed={engine.layerTwo}
						onclick={() => engine.toggleLayer('two')}
					>
						Couche 2
					</Button>
					{#if engine.layerTwo}
						<TimbreSelect
							value={engine.twoTimbre}
							onchange={setTwoTimbre}
							label="Timbre de la couche 2"
						/>
					{/if}
					<Button
						size="sm"
						variant={engine.layerThree ? 'default' : 'outline'}
						aria-pressed={engine.layerThree}
						onclick={() => engine.toggleLayer('three')}
					>
						Couche 3
					</Button>
					{#if engine.layerThree}
						<TimbreSelect
							value={engine.threeTimbre}
							onchange={setThreeTimbre}
							label="Timbre de la couche 3"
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
					rejoignent une voie « Frappes » sur le cercle.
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

				<p class="text-xs text-muted-foreground">
					Dernière frappe :
					<span class="font-medium text-foreground">{engine.lastTap}</span>
					· {engine.taps.length} frappe(s) dans le cycle courant
				</p>
			</Card.Content>
		</Card.Root>
	</div>
</div>
