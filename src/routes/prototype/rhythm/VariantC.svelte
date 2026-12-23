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
		noteForSegment,
		type Segment
	} from './rhythm.ts';

	// Variant C — Straight timeline and circle side by side, with a wrap/unwrap
	// mode switch, fold animation, and keyboard/pointer tapping for polyrhythm.
	type ViewMode = 'dual' | 'circle' | 'straight';

	const VIEWBOX = 360;
	const CENTER = 180;
	const RADIUS = 108;

	const engine = new RhythmEngine();
	$effect(() => () => engine.dispose());

	let view = $state<ViewMode>('dual');

	const phasePercent = $derived((engine.phase / BEATS) * 100);
	const secondsPerMeasure = $derived(formatTempoSeconds(engine.tempo));
	const beatSeconds = $derived(formatBeatDuration(engine.tempo));
	const viewLabel = $derived(
		view === 'dual'
			? 'double (ligne + cercle)'
			: view === 'circle'
				? 'enroulé (cercle)'
				: 'déroulé (ligne)'
	);

	const cells = $derived(
		engine.pattern.map((active, index) => ({ id: `slot-${index}`, active, index }))
	);

	function polar(beat: number, radius: number): { x: number; y: number } {
		const angle = (-90 + (beat / BEATS) * 360) * (Math.PI / 180);
		return { x: CENTER + Math.cos(angle) * radius, y: CENTER + Math.sin(angle) * radius };
	}

	function arcPath(segment: Segment): string {
		const start = polar(segment.start, RADIUS);
		const end = polar(segment.start + segment.length, RADIUS);
		const largeArc = segment.length > BEATS / 2 ? 1 : 0;
		return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
	}

	const arcs = $derived(
		engine.segments.map((segment) => {
			const label = polar(segment.start + segment.length / 2, 74);
			return {
				...segment,
				full: segment.length >= BEATS - 0.0001,
				path: arcPath(segment),
				note: noteForSegment(segment),
				labelX: label.x,
				labelY: label.y
			};
		})
	);

	const beatTicks = $derived(
		[0, 1, 2, 3].map((beat) => {
			const inner = polar(beat, RADIUS + 14);
			const outer = polar(beat, RADIUS + 24);
			const label = polar(beat, RADIUS + 34);
			return {
				beat,
				x1: inner.x,
				y1: inner.y,
				x2: outer.x,
				y2: outer.y,
				labelX: label.x,
				labelY: label.y
			};
		})
	);

	const rayEnd = $derived(polar(engine.phase, RADIUS + 10));

	const tapPoints = $derived(
		engine.taps.map((tap) => {
			const point = polar(tap.position, RADIUS);
			return { ...tap, x: point.x, y: point.y };
		})
	);

	const polyTwoPoints = $derived(
		engine.layerTwo
			? POLYRHYTHM.two.map((position, index) => ({
					id: `two-${index}`,
					...polar(position, 58)
				}))
			: []
	);

	const polyThreePoints = $derived(
		engine.layerThree
			? POLYRHYTHM.three.map((position, index) => ({
					id: `three-${index}`,
					...polar(position, 36)
				}))
			: []
	);

	function isSegmentActive(segment: Segment): boolean {
		if (!engine.playing) return false;
		if (segment.length >= BEATS - 0.0001) return true;
		return engine.phase >= segment.start && engine.phase < segment.start + segment.length;
	}

	function isNear(position: number, threshold = 0.16): boolean {
		if (!engine.playing) return false;
		const direct = Math.abs(engine.phase - position);
		return Math.min(direct, BEATS - direct) < threshold;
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
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="space-y-6" data-testid="variant-c">
	<PrototypeReadout
		variant="C"
		pattern={engine.pattern}
		tempo={engine.tempo}
		layerTwo={engine.layerTwo}
		layerThree={engine.layerThree}
		wrapMode={viewLabel}
		lastTap={engine.lastTap}
		extra={`${engine.playing ? 'en cours' : 'arrêtée'} · ${engine.phase
			.toFixed(2)
			.replace('.', ',')} temps`}
	/>

	<header class="space-y-1">
		<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
			Variante C · Cercle et double vue
		</p>
		<h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">La ligne se replie en cercle</h2>
		<p class="max-w-2xl text-sm text-muted-foreground">
			Lecture continue : le curseur de la ligne devient un rayon qui tourne. Enroulez ou déroulez la
			mesure, puis frappez par-dessus le motif avec les pads ou le clavier.
		</p>
	</header>

	<div class="flex flex-col gap-3 rounded-xl border bg-card px-3 py-3 sm:flex-row sm:items-center">
		<Button size="lg" class="h-11 min-w-28" onclick={() => engine.togglePlay()}>
			{engine.playing ? 'Pause' : 'Lire'}
		</Button>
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
			1 temps = {beatSeconds} · mesure = {secondsPerMeasure}
		</span>
	</div>

	<div class="flex flex-wrap items-center gap-2 rounded-xl border bg-card px-3 py-2">
		<span class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
			Enroulement
		</span>
		<div class="flex flex-wrap gap-1.5">
			<Button
				size="sm"
				variant={view === 'dual' ? 'default' : 'outline'}
				aria-pressed={view === 'dual'}
				onclick={() => (view = 'dual')}
			>
				Double vue
			</Button>
			<Button
				size="sm"
				variant={view === 'circle' ? 'default' : 'outline'}
				aria-pressed={view === 'circle'}
				onclick={() => (view = 'circle')}
			>
				Enrouler
			</Button>
			<Button
				size="sm"
				variant={view === 'straight' ? 'default' : 'outline'}
				aria-pressed={view === 'straight'}
				onclick={() => (view = 'straight')}
			>
				Dérouler
			</Button>
		</div>
		<span class="ml-auto hidden text-xs text-muted-foreground lg:inline">
			Pliage / dépliage animé
		</span>
	</div>

	<div class={['grid items-start gap-4', view === 'dual' ? 'md:grid-cols-2' : '']}>
		<div
			class={[
				'transition-all duration-500 ease-out',
				view === 'circle'
					? 'pointer-events-none max-h-0 scale-x-0 overflow-hidden opacity-0'
					: 'max-h-[520px] opacity-100'
			]}
			aria-hidden={view === 'circle'}
		>
			<div class="rounded-xl border bg-card p-3">
				<div class="mb-2 flex items-center justify-between text-xs text-muted-foreground">
					<span class="font-semibold text-foreground">Ligne · 4 temps</span>
					<span>{secondsPerMeasure}</span>
				</div>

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
							class={[
								'absolute top-1/2 flex h-12 -translate-y-1/2 items-center justify-center overflow-hidden rounded-md border border-primary/40 px-1 text-center text-xs font-medium text-primary shadow-sm transition-colors',
								isSegmentActive(segment) ? 'bg-primary/35' : 'bg-primary/15'
							]}
							style:left={`${(segment.start / BEATS) * 100}%`}
							style:width={`${(segment.length / BEATS) * 100}%`}
						>
							<span class="truncate">{noteForSegment(segment)}</span>
						</div>
					{/each}

					<div
						class="pointer-events-none absolute inset-y-0 z-10 w-px bg-destructive"
						style:left={`${phasePercent}%`}
					></div>
				</div>

				<div class="relative mt-1 h-5 text-[11px] text-muted-foreground">
					{#each [0, 1, 2, 3] as beat (beat)}
						<span class="absolute -translate-x-1/2" style:left={`${((beat + 0.5) / BEATS) * 100}%`}>
							temps {beat + 1}
						</span>
					{/each}
				</div>

				{#if engine.layerTwo || engine.layerThree || engine.taps.length > 0}
					<div class="relative mt-2 h-7 rounded-md border bg-muted/30">
						{#if engine.layerTwo}
							{#each POLYRHYTHM.two as position, index (position)}
								<span
									class={[
										'absolute top-1 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-emerald-600 transition-transform',
										isNear(position) ? 'scale-150' : ''
									]}
									style:left={`${(position / BEATS) * 100}%`}
									title={`Couche 2 · ${index + 1}`}
								></span>
							{/each}
						{/if}
						{#if engine.layerThree}
							{#each POLYRHYTHM.three as position, index (position)}
								<span
									class={[
										'absolute top-1 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-amber-500 transition-transform',
										isNear(position) ? 'scale-150' : ''
									]}
									style:left={`${(position / BEATS) * 100}%`}
									title={`Couche 3 · ${index + 1}`}
								></span>
							{/each}
						{/if}
						{#each engine.taps as tap (tap.id)}
							<span
								class={[
									'absolute top-4 h-2 w-2 -translate-x-1/2 rounded-full',
									tap.hand === 'left' ? 'bg-primary' : 'bg-destructive'
								]}
								style:left={`${(tap.position / BEATS) * 100}%`}
								title={`${tap.hand === 'left' ? 'Main gauche' : 'Main droite'} · ${formatBeats(
									tap.position
								)}`}
							></span>
						{/each}
					</div>
				{/if}
			</div>
		</div>

		<div
			class={[
				'flex justify-center transition-all duration-500 ease-out',
				view === 'straight'
					? 'pointer-events-none max-h-0 scale-50 -rotate-90 overflow-hidden opacity-0'
					: 'max-h-[640px] opacity-100'
			]}
			aria-hidden={view === 'straight'}
		>
			<div class="w-full max-w-[420px] rounded-xl border bg-card p-3">
				<div class="mb-1 flex items-center justify-between text-xs text-muted-foreground">
					<span class="font-semibold text-foreground">Cercle · 4 temps</span>
					<span>rayon = curseur</span>
				</div>

				<svg
					viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
					class="mx-auto h-auto w-full max-w-[360px]"
					role="img"
					aria-label="Cercle rythmique de 4 temps avec un rayon tournant"
				>
					<circle
						cx={CENTER}
						cy={CENTER}
						r={RADIUS}
						fill="none"
						stroke="var(--muted)"
						stroke-width="24"
					/>

					{#each arcs as arc (arc.id)}
						{#if arc.full}
							<circle
								cx={CENTER}
								cy={CENTER}
								r={RADIUS}
								fill="none"
								stroke="var(--primary)"
								stroke-width="24"
								opacity={isSegmentActive(arc) ? 0.85 : 0.4}
							/>
						{:else}
							<path
								d={arc.path}
								fill="none"
								stroke="var(--primary)"
								stroke-width="24"
								opacity={isSegmentActive(arc) ? 0.85 : 0.4}
							/>
						{/if}
					{/each}

					{#each beatTicks as tick (tick.beat)}
						<line
							x1={tick.x1}
							y1={tick.y1}
							x2={tick.x2}
							y2={tick.y2}
							stroke="var(--border)"
							stroke-width="2"
						/>
						<text
							x={tick.labelX}
							y={tick.labelY}
							text-anchor="middle"
							dominant-baseline="middle"
							class="fill-muted-foreground text-[11px] font-medium"
						>
							{tick.beat + 1}
						</text>
					{/each}

					{#each arcs as arc (arc.id)}
						<text
							x={arc.labelX}
							y={arc.labelY}
							text-anchor="middle"
							dominant-baseline="middle"
							class="fill-foreground text-[12px] font-semibold"
						>
							{arc.note}
						</text>
						<text
							x={arc.labelX}
							y={arc.labelY + 13}
							text-anchor="middle"
							dominant-baseline="middle"
							class="fill-muted-foreground text-[9px]"
						>
							{formatBeats(arc.length)}
						</text>
					{/each}

					{#if engine.layerTwo}
						<circle
							cx={CENTER}
							cy={CENTER}
							r="58"
							fill="none"
							stroke="var(--muted)"
							stroke-width="1"
							stroke-dasharray="3 4"
							opacity="0.7"
						/>
						{#each polyTwoPoints as point (point.id)}
							<circle cx={point.x} cy={point.y} r="5" class="fill-emerald-600" />
						{/each}
					{/if}

					{#if engine.layerThree}
						<circle
							cx={CENTER}
							cy={CENTER}
							r="36"
							fill="none"
							stroke="var(--muted)"
							stroke-width="1"
							stroke-dasharray="3 4"
							opacity="0.7"
						/>
						{#each polyThreePoints as point (point.id)}
							<circle cx={point.x} cy={point.y} r="5" class="fill-amber-500" />
						{/each}
					{/if}

					{#each tapPoints as tap (tap.id)}
						<circle
							cx={tap.x}
							cy={tap.y}
							r="6.5"
							fill="var(--card)"
							stroke={tap.hand === 'left' ? 'var(--primary)' : 'var(--destructive)'}
							stroke-width="3"
						/>
					{/each}

					<line
						x1={CENTER}
						y1={CENTER}
						x2={rayEnd.x}
						y2={rayEnd.y}
						stroke="var(--destructive)"
						stroke-width="2.5"
						stroke-linecap="round"
					/>
					<circle cx={CENTER} cy={CENTER} r="6" fill="var(--destructive)" />
					<circle
						cx={rayEnd.x}
						cy={rayEnd.y}
						r="4"
						fill="var(--destructive)"
						stroke="var(--card)"
						stroke-width="2"
					/>
				</svg>

				<div
					class="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground"
				>
					<span class="inline-flex items-center gap-1">
						<span class="h-2 w-2 rounded-full bg-primary"></span> motif
					</span>
					<span class="inline-flex items-center gap-1">
						<span class="h-2 w-2 rounded-full bg-emerald-600"></span> couche 2
					</span>
					<span class="inline-flex items-center gap-1">
						<span class="h-2 w-2 rounded-full bg-amber-500"></span> couche 3
					</span>
					<span class="inline-flex items-center gap-1">
						<span class="h-2 w-2 rounded-full bg-destructive"></span> rayon curseur
					</span>
				</div>
			</div>
		</div>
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
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header class="p-4 pb-2">
				<Card.Title class="text-base">Frappes en polyrythmie</Card.Title>
				<Card.Description>
					Pads tactiles ou clavier : <kbd class="rounded border px-1 text-[10px]">F</kbd> main
					gauche, <kbd class="rounded border px-1 text-[10px]">J</kbd> ou
					<kbd class="rounded border px-1 text-[10px]">Espace</kbd> main droite.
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
						class="flex min-h-24 touch-manipulation flex-col items-center justify-center gap-1 rounded-2xl border-2 border-destructive/40 bg-destructive/10 px-3 py-4 text-center transition-transform select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-[0.97]"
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

				<div class="flex flex-wrap items-center justify-between gap-2">
					<p class="text-xs text-muted-foreground">
						Dernière frappe :
						<span class="font-medium text-foreground">{engine.lastTap}</span>
					</p>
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
				<p class="text-xs text-muted-foreground">
					{engine.taps.length} frappe(s) enregistrée(s) dans le cycle courant. Activez les deux couches
					pour entendre le 3:2 sous votre motif.
				</p>
			</Card.Content>
		</Card.Root>
	</div>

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
