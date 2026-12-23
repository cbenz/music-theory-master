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

	// Variant A — Linear segments on a 4-beat ruler, with metronome LEDs,
	// toggleable nested-rectangle comparison and polyrhythm rows.
	const engine = new RhythmEngine();
	$effect(() => () => engine.dispose());

	let showNested = $state(false);

	const phasePercent = $derived((engine.phase / BEATS) * 100);
	const activeBeat = $derived(Math.floor(engine.phase) % BEATS);
	const beatFraction = $derived(engine.phase - Math.floor(engine.phase));
	const secondsPerMeasure = $derived(formatTempoSeconds(engine.tempo));
	const beatSeconds = $derived(formatBeatDuration(engine.tempo));
	const ledIntensity = $derived(engine.playing ? Math.max(0, 1 - beatFraction * 1.6) : 0);

	const cells = $derived(
		engine.pattern.map((active, index) => ({ id: `slot-${index}`, active, index }))
	);

	const layerRows = $derived.by(() => {
		const rows: {
			id: string;
			label: string;
			markerClass: string;
			hits: { id: string; position: number; label: string }[];
		}[] = [
			{
				id: 'base',
				label: 'Votre rythme',
				markerClass: 'bg-primary',
				hits: engine.segments.map((segment) => ({
					id: segment.id,
					position: segment.start,
					label: noteForSegment(segment)
				}))
			}
		];

		if (engine.layerTwo) {
			rows.push({
				id: 'two',
				label: 'Couche 2 (2 frappes)',
				markerClass: 'bg-emerald-600 dark:bg-emerald-400',
				hits: POLYRHYTHM.two.map((position, index) => ({
					id: `two-${index}`,
					position,
					label: `2·${index + 1}`
				}))
			});
		}

		if (engine.layerThree) {
			rows.push({
				id: 'three',
				label: 'Couche 3 (3 frappes)',
				markerClass: 'bg-amber-600 dark:bg-amber-400',
				hits: POLYRHYTHM.three.map((position, index) => ({
					id: `three-${index}`,
					position,
					label: `3·${index + 1}`
				}))
			});
		}

		return rows;
	});

	function isNear(position: number, threshold = 0.16): boolean {
		if (!engine.playing) return false;
		const direct = Math.abs(engine.phase - position);
		return Math.min(direct, BEATS - direct) < threshold;
	}

	function applyPreset(preset: readonly boolean[]): void {
		engine.setPattern(preset);
	}
</script>

<div class="space-y-6" data-testid="variant-a">
	<PrototypeReadout
		variant="A"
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
			Variante A · Segments linéaires
		</p>
		<h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">Une règle de 4 temps</h2>
		<p class="max-w-2xl text-sm text-muted-foreground">
			Chaque note est un segment dont la largeur vaut sa durée. Le curseur avance en temps réel et
			les repères du métronome marquent les temps.
		</p>
	</header>

	<Card.Root>
		<Card.Header>
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="space-y-1">
					<Card.Title class="text-lg">Mesure · {secondsPerMeasure}</Card.Title>
					<Card.Description>
						1 temps = {beatSeconds} à {engine.tempo} BPM
					</Card.Description>
				</div>
				<div class="flex items-center gap-2">
					<div
						class="flex items-center gap-1.5"
						role="img"
						aria-label={`Métronome, temps ${activeBeat + 1}`}
					>
						{#each [0, 1, 2, 3] as beat (beat)}
							<span
								class={[
									'h-3 w-3 rounded-full border transition-all duration-75',
									beat === activeBeat && engine.playing
										? 'scale-125 border-primary'
										: 'border-border bg-muted'
								]}
								style:background-color={beat === activeBeat && engine.playing
									? `color-mix(in oklch, var(--primary) ${Math.round(
											45 + ledIntensity * 55
										)}%, var(--muted))`
									: undefined}
							></span>
						{/each}
					</div>
					<Button size="sm" onclick={() => engine.togglePlay()}>
						{engine.playing ? 'Pause' : 'Lire'}
					</Button>
				</div>
			</div>
		</Card.Header>
		<Card.Content class="space-y-5">
			<div>
				<div class="relative h-20 rounded-lg border bg-muted/40">
					{#each [0, 1, 2, 3] as beat (beat)}
						<div
							class="absolute inset-y-0 border-l border-border/70"
							style:left={`${(beat / BEATS) * 100}%`}
						></div>
					{/each}
					<div class="absolute inset-y-0 right-0 border-l border-border/70"></div>

					{#each engine.segments as segment (segment.id)}
						<div
							class="absolute top-1/2 flex h-12 -translate-y-1/2 items-center justify-center overflow-hidden rounded-md border border-primary/40 bg-primary/15 px-1 text-center text-xs font-medium text-primary shadow-sm"
							style:left={`${(segment.start / BEATS) * 100}%`}
							style:width={`${(segment.length / BEATS) * 100}%`}
						>
							<span class="truncate">{formatBeats(segment.length)}</span>
						</div>
					{/each}

					<div
						class="pointer-events-none absolute inset-y-0 z-10 w-px bg-destructive"
						style:left={`${phasePercent}%`}
					>
						<span class="absolute -top-1 -left-1.5 h-3 w-3 rounded-full bg-destructive shadow"
						></span>
					</div>
				</div>

				<div class="relative mt-1 h-5 text-[11px] text-muted-foreground">
					{#each [0, 1, 2, 3] as beat (beat)}
						<span
							class="absolute -translate-x-1/2 text-center"
							style:left={`${((beat + 0.5) / BEATS) * 100}%`}
						>
							temps {beat + 1}
						</span>
					{/each}
				</div>
			</div>

			<div class="space-y-2">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="text-sm font-medium">Construire le motif · cases de ½ temps</span>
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
				<div class="grid grid-cols-8 gap-1">
					{#each cells as cell (cell.id)}
						<button
							type="button"
							class={[
								'h-11 rounded-md border text-[11px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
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
			</div>

			<label class="flex items-center gap-2 text-sm">
				<input type="checkbox" class="h-4 w-4 accent-[var(--primary)]" bind:checked={showNested} />
				Afficher la comparaison en rectangles imbriqués (aperçu B)
			</label>

			{#if showNested}
				<div class="rounded-xl border-2 border-primary/25 bg-muted/20 p-2">
					<div class="grid h-24 grid-cols-4 gap-1">
						{#each [0, 1, 2, 3] as beat (beat)}
							<div class="relative rounded-lg border border-dashed border-border">
								<span
									class="absolute top-1 left-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase"
								>
									{beat + 1}
								</span>
							</div>
						{/each}
					</div>
					<div class="pointer-events-none relative -mt-24 h-24">
						{#each engine.segments as segment (segment.id)}
							<div
								class="absolute top-7 bottom-2 rounded-md border-2 border-primary/50 bg-primary/15"
								style:left={`${(segment.start / BEATS) * 100}%`}
								style:width={`${(segment.length / BEATS) * 100}%`}
							></div>
						{/each}
						<div
							class="absolute inset-y-0 z-10 w-px bg-destructive"
							style:left={`${phasePercent}%`}
						></div>
					</div>
				</div>
			{/if}

			<div class="space-y-3">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="text-sm font-medium">Polyrythmie 3:2 sur la même mesure</span>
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

				<div class="space-y-1.5">
					{#each layerRows as row (row.id)}
						<div class="grid grid-cols-[7.5rem_1fr] items-center gap-2">
							<span class="truncate text-xs text-muted-foreground">{row.label}</span>
							<div class="relative h-8 rounded-md border bg-muted/30">
								{#each row.hits as hit (hit.id)}
									<span
										class={[
											'absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-background transition-transform duration-75',
											row.markerClass,
											isNear(hit.position) ? 'scale-150' : ''
										]}
										style:left={`${(hit.position / BEATS) * 100}%`}
										title={`${hit.label} · ${formatBeats(hit.position)}`}
									></span>
								{/each}
								<div
									class="absolute inset-y-0 w-px bg-destructive/70"
									style:left={`${phasePercent}%`}
								></div>
							</div>
						</div>
					{/each}
				</div>
				{#if !engine.layerTwo && !engine.layerThree}
					<p class="text-xs text-muted-foreground">
						Activez une couche pour entendre 3 frappes contre 2 sur la mesure de 4 temps.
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
				<span class="text-xs text-muted-foreground">
					1 mesure = {secondsPerMeasure}
				</span>
			</div>
		</Card.Content>
	</Card.Root>

	<section class="space-y-2 rounded-lg border bg-muted/20 p-3">
		<p class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
			Notes (solfège)
		</p>
		{#if engine.segments.length === 0}
			<p class="text-sm text-muted-foreground">
				Aucune note active. Cliquez des cases pour créer un motif.
			</p>
		{:else}
			<div class="flex flex-wrap gap-2">
				{#each engine.segments as segment (segment.id)}
					<span class="rounded-md border bg-card px-2 py-1 text-sm">
						<span class="font-semibold">{noteForSegment(segment)}</span>
						<span class="text-muted-foreground"> · {formatBeats(segment.length)}</span>
					</span>
				{/each}
			</div>
			<p class="text-xs text-muted-foreground">
				Les notes suivent l'ordre des segments : Do, Ré, Mi… pour distinguer les hauteurs.
			</p>
		{/if}
	</section>
</div>
