<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import TempoControl from './TempoControl.svelte';
	import TimbreSelect from './TimbreSelect.svelte';
	import { RhythmEngine } from './rhythm-engine.svelte.ts';
	import {
		BEATS,
		POLYRHYTHM,
		PRESETS,
		formatBeatDuration,
		formatBeats,
		formatTempoSeconds,
		layerActiveLabel,
		patternSummary,
		timbreById,
		type TimbreId
	} from './rhythm.ts';

	// Variant B — The measure is a large rectangle; inside it, four dashed beat
	// rectangles, and solid note rectangles that can cross the beat boundaries.
	const engine = new RhythmEngine();
	$effect(() => () => engine.dispose());

	const phasePercent = $derived((engine.phase / BEATS) * 100);
	const activeBeat = $derived(Math.floor(engine.phase) % BEATS);
	const secondsPerMeasure = $derived(formatTempoSeconds(engine.tempo));
	const beatSeconds = $derived(formatBeatDuration(engine.tempo));
	const baseTimbre = $derived(timbreById(engine.baseTimbre));
	const twoTimbre = $derived(timbreById(engine.twoTimbre));
	const threeTimbre = $derived(timbreById(engine.threeTimbre));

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

<div class="space-y-5" data-testid="variant-b">
	<PrototypeReadout
		variant="B"
		patternLabel={patternSummary(engine.pattern)}
		tempo={engine.tempo}
		layerLabel={layerActiveLabel(engine.layerTwo, engine.layerThree)}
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
		<h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">
			Mesure, temps, notes : trois niveaux de rectangles
		</h2>
		<p class="max-w-2xl text-sm text-muted-foreground">
			Le grand cadre est la mesure. Les quatre colonnes en pointillés sont les temps. Les rectangles
			pleins sont les notes et peuvent dépasser d'un temps ou le traverser.
		</p>
	</header>

	<TempoControl tempo={engine.tempo} onchange={setTempo} {secondsPerMeasure} {beatSeconds} />

	<div
		class="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-3 py-2.5"
	>
		<div class="flex items-center gap-2">
			<Button size="sm" onclick={() => engine.togglePlay()}>
				{engine.playing ? 'Pause' : 'Lire'}
			</Button>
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
								? 'scale-125 border-primary bg-primary'
								: 'border-border bg-muted'
						]}
					></span>
				{/each}
			</div>
		</div>
		<div class="flex items-center gap-2">
			<span class="text-xs text-muted-foreground">Timbre</span>
			<TimbreSelect value={engine.baseTimbre} onchange={setBaseTimbre} label="Timbre du motif" />
		</div>
	</div>

	<Card.Root>
		<Card.Content class="space-y-5 pt-6">
			<div>
				<div class="mb-2 flex items-center justify-between text-xs text-muted-foreground">
					<span class="font-semibold tracking-wider text-foreground uppercase">Mesure</span>
					<span>{secondsPerMeasure}</span>
				</div>

				<div class="rounded-2xl border-2 border-primary/35 bg-muted/20 p-3">
					<div class="relative h-32 sm:h-36">
						<div class="grid h-full grid-cols-4 gap-1">
							{#each [0, 1, 2, 3] as beat (beat)}
								<div
									class={[
										'relative rounded-lg border border-dashed transition-colors',
										engine.playing && beat === activeBeat
											? 'border-primary/60 bg-primary/5'
											: 'border-border bg-card/40'
									]}
								>
									<span
										class="absolute top-1.5 left-2 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase"
									>
										Temps {beat + 1}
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
										'flex h-full w-full items-center justify-center overflow-hidden rounded-lg border-2 px-1 shadow-sm transition-colors',
										baseTimbre.borderClass,
										isNear(segment.start, 0.22) ? baseTimbre.strongBgClass : baseTimbre.softBgClass
									]}
								>
									<span class="truncate text-xs font-semibold whitespace-nowrap text-foreground">
										{formatBeats(segment.length)}
									</span>
								</div>
							</div>
						{/each}

						<div
							class="pointer-events-none absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-destructive"
							style:left={`${phasePercent}%`}
						>
							<span class="absolute -top-1 -left-1 h-2.5 w-2.5 rounded-full bg-destructive"></span>
						</div>
					</div>
				</div>

				<div
					class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground"
				>
					<span class="inline-flex items-center gap-1.5">
						<span class="h-3 w-5 rounded border-2 border-primary/35"></span> mesure
					</span>
					<span class="inline-flex items-center gap-1.5">
						<span class="h-3 w-5 rounded border border-dashed border-border"></span> temps
					</span>
					<span class="inline-flex items-center gap-1.5">
						<span
							class={['h-3 w-5 rounded border-2', baseTimbre.borderClass, baseTimbre.softBgClass]}
						></span>
						note (peut traverser les temps)
					</span>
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
				<div class="flex flex-wrap items-center gap-2">
					<span class="text-sm font-medium">Polyrythmie 3:2</span>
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

				{#if engine.layerTwo || engine.layerThree}
					<div class="space-y-1.5 rounded-xl border bg-muted/20 p-2">
						{#if engine.layerTwo}
							<div class="grid grid-cols-[6.5rem_1fr] items-center gap-2">
								<span class="truncate text-xs text-muted-foreground">Couche 2 · 2 frappes</span>
								<div class="relative h-9 overflow-hidden rounded-md border bg-card">
									{#each POLYRHYTHM.two as position, index (position)}
										<div
											class={[
												'absolute inset-y-1 flex items-center justify-center rounded border text-[10px] font-semibold transition-colors',
												twoTimbre.borderClass,
												isNear(position) ? twoTimbre.strongBgClass : twoTimbre.softBgClass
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
								<span class="truncate text-xs text-muted-foreground">Couche 3 · 3 frappes</span>
								<div class="relative h-9 overflow-hidden rounded-md border bg-card">
									{#each POLYRHYTHM.three as position, index (position)}
										<div
											class={[
												'absolute inset-y-1 flex items-center justify-center rounded border text-[10px] font-semibold transition-colors',
												threeTimbre.borderClass,
												isNear(position) ? threeTimbre.strongBgClass : threeTimbre.softBgClass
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
				{/if}
			</div>
		</Card.Content>
	</Card.Root>
</div>
