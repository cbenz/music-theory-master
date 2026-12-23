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

	// Variant A — Linear timeline: measure/beat ticks on an axis, note segments
	// below it, a real-time playhead and a clickable half-beat builder.
	const engine = new RhythmEngine();
	$effect(() => () => engine.dispose());

	const phasePercent = $derived((engine.phase / BEATS) * 100);
	const activeBeat = $derived(Math.floor(engine.phase) % BEATS);
	const secondsPerMeasure = $derived(formatTempoSeconds(engine.tempo));
	const beatSeconds = $derived(formatBeatDuration(engine.tempo));
	const baseTimbre = $derived(timbreById(engine.baseTimbre));
	const twoTimbre = $derived(timbreById(engine.twoTimbre));
	const threeTimbre = $derived(timbreById(engine.threeTimbre));

	const cells = $derived(
		engine.pattern.map((active, index) => ({ id: `slot-${index}`, active, index }))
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

<div class="space-y-5" data-testid="variant-a">
	<PrototypeReadout
		variant="A"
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
			Variante A · Segments linéaires
		</p>
		<h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">Une timeline de 4 temps</h2>
		<p class="max-w-2xl text-sm text-muted-foreground">
			Les ticks marquent la mesure et les temps ; en dessous, chaque note est un segment dont la
			longueur vaut sa durée. Le curseur avance en temps réel.
		</p>
	</header>

	<TempoControl tempo={engine.tempo} onchange={setTempo} {secondsPerMeasure} {beatSeconds} />

	<Card.Root>
		<Card.Header>
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="space-y-1">
					<Card.Title class="text-lg">Mesure · {secondsPerMeasure}</Card.Title>
					<Card.Description>
						Les couleurs et les timbres sont des percussions, pas des notes.
					</Card.Description>
				</div>
				<div class="flex flex-wrap items-center gap-2">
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
					<TimbreSelect
						value={engine.baseTimbre}
						onchange={setBaseTimbre}
						label="Timbre du motif"
					/>
					<Button size="sm" onclick={() => engine.togglePlay()}>
						{engine.playing ? 'Pause' : 'Lire'}
					</Button>
				</div>
			</div>
		</Card.Header>
		<Card.Content class="space-y-5">
			<div class="relative h-24">
				<div class="absolute inset-x-0 top-4 h-px bg-border"></div>
				{#each [0, 1, 2, 3, 4] as boundary (boundary)}
					<div
						class="absolute top-1 h-6 w-px -translate-x-1/2 bg-border"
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

				{#each engine.segments as segment (segment.id)}
					<div
						class={[
							'absolute top-10 h-2 -translate-y-1/2 rounded-full',
							baseTimbre.bgClass,
							isNear(segment.start, 0.14) ? 'opacity-100' : 'opacity-75'
						]}
						style:left={`${(segment.start / BEATS) * 100}%`}
						style:width={`${(segment.length / BEATS) * 100}%`}
						title={formatBeats(segment.length)}
					></div>
					<div
						class="absolute top-12 flex justify-center overflow-hidden"
						style:left={`${(segment.start / BEATS) * 100}%`}
						style:width={`${(segment.length / BEATS) * 100}%`}
					>
						<span class="truncate text-[10px] whitespace-nowrap text-muted-foreground">
							{formatBeats(segment.length)}
						</span>
					</div>
				{/each}

				<div
					class="pointer-events-none absolute top-0 bottom-0 z-10 w-px bg-destructive"
					style:left={`${phasePercent}%`}
				>
					<span class="absolute -top-0.5 -left-1 h-2 w-2 rounded-full bg-destructive"></span>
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
					<div class="space-y-1.5">
						{#if engine.layerTwo}
							<div class="grid grid-cols-[7rem_1fr] items-center gap-2">
								<span class="truncate text-xs text-muted-foreground">Couche 2 · 2 frappes</span>
								<div class="relative h-7">
									<div class="absolute inset-x-0 top-1/2 h-px bg-border"></div>
									{#each POLYRHYTHM.two as hit, index (hit)}
										<span
											class={[
												'absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-background transition-transform duration-75',
												twoTimbre.bgClass,
												isNear(hit) ? 'scale-150' : ''
											]}
											style:left={`${(hit / BEATS) * 100}%`}
											title={`Frappe ${index + 1} · ${formatBeats(hit)}`}
										></span>
									{/each}
									<div
										class="absolute inset-y-0 w-px bg-destructive/70"
										style:left={`${phasePercent}%`}
									></div>
								</div>
							</div>
						{/if}
						{#if engine.layerThree}
							<div class="grid grid-cols-[7rem_1fr] items-center gap-2">
								<span class="truncate text-xs text-muted-foreground">Couche 3 · 3 frappes</span>
								<div class="relative h-7">
									<div class="absolute inset-x-0 top-1/2 h-px bg-border"></div>
									{#each POLYRHYTHM.three as hit, index (hit)}
										<span
											class={[
												'absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-background transition-transform duration-75',
												threeTimbre.bgClass,
												isNear(hit) ? 'scale-150' : ''
											]}
											style:left={`${(hit / BEATS) * 100}%`}
											title={`Frappe ${index + 1} · ${formatBeats(hit)}`}
										></span>
									{/each}
									<div
										class="absolute inset-y-0 w-px bg-destructive/70"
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
