<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import { RhythmEngine } from './rhythm-engine.svelte.ts';
	import {
		BEATS,
		POLYRHYTHM,
		PRESETS,
		formatBeatDuration,
		formatBeats,
		formatTempoSeconds,
		noteForSegment
	} from './rhythm.ts';

	// Variant B — The measure is one large rectangle; notes are nested rectangles
	// sized by their duration, built by clicking a 2-column-per-beat cell grid.
	const engine = new RhythmEngine();
	$effect(() => () => engine.dispose());

	const phasePercent = $derived((engine.phase / BEATS) * 100);
	const activeBeat = $derived(Math.floor(engine.phase) % BEATS);
	const secondsPerMeasure = $derived(formatTempoSeconds(engine.tempo));
	const beatSeconds = $derived(formatBeatDuration(engine.tempo));
	const pendulumAngle = $derived(
		engine.playing ? Math.sin((engine.phase % 1) * Math.PI * 2) * 32 : 0
	);

	const beatCells = $derived(
		[0, 1, 2, 3].map((beat) => ({
			id: `beat-${beat}`,
			beat,
			slots: [0, 1].map((offset) => {
				const index = beat * 2 + offset;
				return {
					id: `slot-${index}`,
					index,
					active: engine.pattern[index]
				};
			})
		}))
	);

	function isNear(position: number, threshold = 0.16): boolean {
		if (!engine.playing) return false;
		const direct = Math.abs(engine.phase - position);
		return Math.min(direct, BEATS - direct) < threshold;
	}

	function applyPreset(preset: readonly boolean[]): void {
		engine.setPattern(preset);
	}
</script>

<div class="space-y-6" data-testid="variant-b">
	<PrototypeReadout
		variant="B"
		pattern={engine.pattern}
		tempo={engine.tempo}
		layerTwo={engine.layerTwo}
		layerThree={engine.layerThree}
		wrapMode="linéaire (pas de cercle)"
		lastTap={engine.lastTap}
		extra={`${engine.playing ? 'en cours' : 'arrêtée'} · ${engine.phase
			.toFixed(2)
			.replace('.', ',')} temps`}
	/>

	<header class="space-y-1">
		<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
			Variante B · Rectangles imbriqués
		</p>
		<h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">La mesure comme une boîte</h2>
		<p class="max-w-2xl text-sm text-muted-foreground">
			La mesure est un grand rectangle découpé en 4 temps. Chaque note est un rectangle imbriqué
			dont la largeur suit sa durée ; on construit le motif en cliquant les cases.
		</p>
	</header>

	<div
		class="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3"
	>
		<div class="flex items-center gap-3">
			<div
				class="relative h-16 w-24 overflow-hidden rounded-lg border bg-muted/30"
				role="img"
				aria-label={`Métronome à balancier, temps ${activeBeat + 1}`}
			>
				<span
					class="absolute top-2 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-muted-foreground/50"
				>
				</span>
				<span
					class="absolute top-2 left-1/2 h-12 w-0.5 origin-top bg-primary"
					style:transform={`rotate(${pendulumAngle}deg)`}
				>
					<span class="absolute -bottom-1.5 -left-1.5 h-3.5 w-3.5 rounded-full bg-primary"></span>
				</span>
			</div>
			<div class="space-y-0.5">
				<p class="text-sm font-semibold">Métronome à balancier</p>
				<p class="text-xs text-muted-foreground">
					1 temps = {beatSeconds} · mesure = {secondsPerMeasure}
				</p>
			</div>
		</div>
		<Button size="sm" onclick={() => engine.togglePlay()}>
			{engine.playing ? 'Pause' : 'Lire'}
		</Button>
	</div>

	<Card.Root>
		<Card.Content class="space-y-5 pt-6">
			<div>
				<div class="relative mb-1 h-5 text-[11px] text-muted-foreground">
					{#each [0, 1, 2, 3, 4] as boundary (boundary)}
						<span
							class="absolute top-2 h-2.5 w-px bg-border"
							style:left={`${(boundary / BEATS) * 100}%`}
						></span>
					{/each}
					{#each [0, 1, 2, 3] as beat (beat)}
						<span
							class="absolute top-0 -translate-x-1/2"
							style:left={`${((beat + 0.5) / BEATS) * 100}%`}
						>
							temps {beat + 1}
						</span>
					{/each}
				</div>

				<div class="relative h-48 rounded-2xl border-2 border-primary/30 bg-muted/20 p-2 sm:h-56">
					<div class="relative h-full w-full">
						<div class="grid h-full grid-cols-4 gap-1">
							{#each [0, 1, 2, 3] as beat (beat)}
								<div
									class={[
										'relative rounded-xl border border-dashed transition-colors',
										engine.playing && beat === activeBeat
											? 'border-primary/60 bg-primary/5'
											: 'border-border'
									]}
								>
									<span
										class="absolute top-1.5 left-2 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase"
									>
										{beat + 1}
									</span>
								</div>
							{/each}
						</div>

						{#each engine.segments as segment (segment.id)}
							<div
								class="absolute top-9 bottom-3"
								style:left={`${(segment.start / BEATS) * 100}%`}
								style:width={`${(segment.length / BEATS) * 100}%`}
							>
								<div
									class={[
										'flex h-full w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 px-1 text-center shadow-sm transition-colors',
										isNear(segment.start, 0.22)
											? 'border-primary bg-primary/35'
											: 'border-primary/50 bg-primary/20'
									]}
								>
									<span class="text-xs font-semibold sm:text-sm">
										{formatBeats(segment.length)}
									</span>
									<span class="text-[10px] text-muted-foreground sm:text-xs">
										{noteForSegment(segment)}
									</span>
									<span class="hidden h-1.5 w-8 rounded-full bg-primary/40 sm:block"></span>
								</div>
							</div>
						{/each}

						<div
							class="pointer-events-none absolute inset-y-1 z-10 w-0.5 -translate-x-1/2 bg-destructive"
							style:left={`${phasePercent}%`}
						>
							<span class="absolute -top-1 -left-1 h-2.5 w-2.5 rounded-full bg-destructive"></span>
						</div>
					</div>
				</div>
			</div>

			<div class="space-y-2">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="text-sm font-medium">Constructeur · cliquer une case de ½ temps</span>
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
				</div>

				<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
					{#each beatCells as beatCell (beatCell.id)}
						<div
							class={[
								'rounded-xl border bg-card p-1.5 transition-colors',
								engine.playing && beatCell.beat === activeBeat ? 'border-primary' : 'border-border'
							]}
						>
							<div
								class="mb-1 text-center text-[10px] font-medium tracking-wider text-muted-foreground uppercase"
							>
								Temps {beatCell.beat + 1}
							</div>
							<div class="grid grid-cols-2 gap-1">
								{#each beatCell.slots as cell (cell.id)}
									<button
										type="button"
										class={[
											'flex h-12 items-center justify-center rounded-lg border text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
											cell.active
												? 'border-primary bg-primary text-primary-foreground'
												: 'border-border bg-muted/40 text-muted-foreground hover:bg-accent'
										]}
										aria-pressed={cell.active}
										aria-label={`Case ${cell.index + 1} de ½ temps`}
										onclick={() => engine.toggleSlot(cell.index)}
									>
										{cell.active ? '½' : '·'}
									</button>
								{/each}
							</div>
						</div>
					{/each}
				</div>
			</div>

			<div class="space-y-2">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="text-sm font-medium">Polyrythmie 3:2 · rectangles proportionnels</span>
					<div class="flex flex-wrap gap-1.5">
						<Button
							size="sm"
							variant={engine.layerTwo ? 'default' : 'outline'}
							aria-pressed={engine.layerTwo}
							onclick={() => engine.toggleLayer('two')}
						>
							Couche 2
						</Button>
						<Button
							size="sm"
							variant={engine.layerThree ? 'default' : 'outline'}
							aria-pressed={engine.layerThree}
							onclick={() => engine.toggleLayer('three')}
						>
							Couche 3
						</Button>
					</div>
				</div>

				<div class="space-y-1.5 rounded-xl border bg-muted/20 p-2">
					<div class="grid grid-cols-[6.5rem_1fr] items-center gap-2">
						<span class="truncate text-xs text-muted-foreground">Votre rythme</span>
						<div class="relative h-9 overflow-hidden rounded-md border bg-card">
							{#each engine.segments as segment (segment.id)}
								<div
									class={[
										'absolute inset-y-1 flex items-center justify-center overflow-hidden rounded border text-[10px] font-semibold transition-colors',
										isNear(segment.start)
											? 'border-primary bg-primary/35 text-primary'
											: 'border-primary/40 bg-primary/15 text-primary'
									]}
									style:left={`${(segment.start / BEATS) * 100}%`}
									style:width={`${(segment.length / BEATS) * 100}%`}
								>
									<span class="truncate px-1">{noteForSegment(segment)}</span>
								</div>
							{/each}
							<div
								class="absolute inset-y-0 w-px bg-destructive/80"
								style:left={`${phasePercent}%`}
							></div>
						</div>
					</div>

					{#if engine.layerTwo}
						<div class="grid grid-cols-[6.5rem_1fr] items-center gap-2">
							<span class="truncate text-xs text-muted-foreground">Couche 2</span>
							<div class="relative h-9 overflow-hidden rounded-md border bg-card">
								{#each POLYRHYTHM.two as position, index (position)}
									<div
										class={[
											'absolute inset-y-1 flex items-center justify-center rounded border text-[10px] font-semibold transition-colors',
											isNear(position)
												? 'border-emerald-600 bg-emerald-500/30 text-emerald-800 dark:text-emerald-200'
												: 'border-emerald-600/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
										]}
										style:left={`${(position / BEATS) * 100}%`}
										style:width={`${100 / POLYRHYTHM.two.length}%`}
									>
										{index + 1}
									</div>
								{/each}
								<div
									class="absolute inset-y-0 w-px bg-destructive/80"
									style:left={`${phasePercent}%`}
								></div>
							</div>
						</div>
					{/if}

					{#if engine.layerThree}
						<div class="grid grid-cols-[6.5rem_1fr] items-center gap-2">
							<span class="truncate text-xs text-muted-foreground">Couche 3</span>
							<div class="relative h-9 overflow-hidden rounded-md border bg-card">
								{#each POLYRHYTHM.three as position, index (position)}
									<div
										class={[
											'absolute inset-y-1 flex items-center justify-center rounded border text-[10px] font-semibold transition-colors',
											isNear(position)
												? 'border-amber-600 bg-amber-500/30 text-amber-900 dark:text-amber-100'
												: 'border-amber-600/40 bg-amber-500/15 text-amber-800 dark:text-amber-200'
										]}
										style:left={`${(position / BEATS) * 100}%`}
										style:width={`${100 / POLYRHYTHM.three.length}%`}
									>
										{index + 1}
									</div>
								{/each}
								<div
									class="absolute inset-y-0 w-px bg-destructive/80"
									style:left={`${phasePercent}%`}
								></div>
							</div>
						</div>
					{/if}
				</div>

				{#if !engine.layerTwo && !engine.layerThree}
					<p class="text-xs text-muted-foreground">
						Les couches s'empilent dans la même mesure : 2 blocs de 2 temps ou 3 blocs de 4/3 de
						temps.
					</p>
				{/if}
			</div>

			<div
				class="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3 sm:flex-row sm:items-center"
			>
				<label class="flex flex-1 items-center gap-3 text-sm">
					<span class="font-medium whitespace-nowrap">Tempo</span>
					<input
						type="range"
						min="40"
						max="180"
						step="1"
						class="w-full accent-[var(--primary)]"
						bind:value={engine.tempo}
					/>
					<span class="w-20 text-right font-mono text-sm tabular-nums">{engine.tempo} BPM</span>
				</label>
				<span class="text-xs text-muted-foreground">1 mesure = {secondsPerMeasure}</span>
			</div>
		</Card.Content>
	</Card.Root>

	<section class="space-y-2 rounded-lg border bg-muted/20 p-3">
		<p class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
			Notes (solfège)
		</p>
		{#if engine.segments.length === 0}
			<p class="text-sm text-muted-foreground">Aucune note active dans la mesure.</p>
		{:else}
			<div class="flex flex-wrap gap-2">
				{#each engine.segments as segment (segment.id)}
					<span class="rounded-md border bg-card px-2 py-1 text-sm">
						<span class="font-semibold">{noteForSegment(segment)}</span>
						<span class="text-muted-foreground"> · {formatBeats(segment.length)}</span>
					</span>
				{/each}
			</div>
		{/if}
	</section>
</div>
