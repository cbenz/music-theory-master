<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import EnvelopeCanvas from './EnvelopeCanvas.svelte';
	import HearingRange from './HearingRange.svelte';
	import LabCanvas from './LabCanvas.svelte';
	import LabViewToggle from './LabViewToggle.svelte';
	import LoopSwitch from './LoopSwitch.svelte';
	import OscillatorRow from './OscillatorRow.svelte';
	import PropertiesCanvas from './PropertiesCanvas.svelte';
	import ScaffoldReadout from './ScaffoldReadout.svelte';
	import { EnvelopeState, LabState, PropertiesState } from './demo-states.svelte.ts';
	import {
		ENVELOPE_PRESETS,
		formatHz,
		formatPercent,
		formatSeconds,
		frequencyRegion,
		frequencyToSlider,
		sliderToFrequency,
		type LabView,
		type Oscillator,
		type ReadoutState
	} from './types.ts';

	type Mode = 'properties' | 'envelope' | 'lab';

	const properties = new PropertiesState();
	const envelope = new EnvelopeState();
	const lab = new LabState();
	let mode = $state<Mode>('properties');

	onMount(() => () => {
		properties.dispose();
		envelope.dispose();
		lab.dispose();
	});

	function setMode(next: Mode) {
		if (next === mode) return;
		properties.stop();
		envelope.stop();
		lab.playing = false;
		lab.stopVoices();
		mode = next;
	}

	const readout = $derived<ReadoutState>({
		frequency: properties.frequency,
		amplitude: properties.amplitude,
		oscillators: lab.oscillators,
		envelope: { ...envelope.env },
		view: `${mode} · ${lab.view}`,
		playing: properties.playing || envelope.playing || lab.playing,
		loop: envelope.loop
	});

	const pitchPresets = [
		{ label: 'Infrasons', value: 10 },
		{ label: 'Grave', value: 80 },
		{ label: 'La 440', value: 440 },
		{ label: 'Aigu', value: 4000 },
		{ label: 'Ultrasons', value: 21000 }
	];
</script>

<div class="flex flex-col gap-4 pb-24" data-testid="variant-c">
	<header class="flex flex-wrap items-end justify-between gap-2">
		<div class="flex flex-col gap-1">
			<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
				Prototype · route jetable
			</p>
			<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">
				Son et acoustique — terrain de jeu
			</h1>
		</div>
		<p class="max-w-md text-sm text-muted-foreground">
			Variante C : la démonstration occupe l’essentiel de l’écran, les réglages et les préréglages
			sont rangés dans un panneau compact.
		</p>
	</header>

	<div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
		<section
			class="flex min-h-[460px] flex-col gap-3 rounded-xl border bg-card p-3 shadow-sm sm:p-4"
			aria-label="Terrain de jeu sonore"
		>
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div
					class="inline-flex rounded-lg border bg-secondary/40 p-0.5"
					role="group"
					aria-label="Mode"
				>
					<Button
						variant={mode === 'properties' ? 'default' : 'ghost'}
						size="sm"
						class="h-8 text-xs"
						aria-pressed={mode === 'properties'}
						onclick={() => setMode('properties')}
					>
						Hauteur & volume
					</Button>
					<Button
						variant={mode === 'envelope' ? 'default' : 'ghost'}
						size="sm"
						class="h-8 text-xs"
						aria-pressed={mode === 'envelope'}
						onclick={() => setMode('envelope')}
					>
						Enveloppe
					</Button>
					<Button
						variant={mode === 'lab' ? 'default' : 'ghost'}
						size="sm"
						class="h-8 text-xs"
						aria-pressed={mode === 'lab'}
						onclick={() => setMode('lab')}
					>
						Oscillateurs
					</Button>
				</div>

				<div class="flex flex-wrap items-center gap-2">
					{#if mode === 'lab'}
						<LabViewToggle view={lab.view} onView={(view: LabView) => lab.setView(view)} />
					{/if}
					{#if mode === 'properties'}
						<Button
							variant="default"
							size="sm"
							class="h-8 text-xs"
							disabled={!properties.audible}
							onclick={() => properties.togglePlay()}
						>
							{properties.playing ? 'Arrêter' : 'Écouter'}
						</Button>
					{:else if mode === 'envelope'}
						<Button variant="default" size="sm" class="h-8 text-xs" onclick={() => envelope.play()}>
							{envelope.playing ? 'Relancer' : 'Écouter'}
						</Button>
						{#if envelope.playing}
							<Button
								variant="outline"
								size="sm"
								class="h-8 text-xs"
								onclick={() => envelope.stop()}
							>
								Stop
							</Button>
						{/if}
						<LoopSwitch
							checked={envelope.loop}
							onChange={(next: boolean) => envelope.setLoop(next)}
						/>
					{:else}
						<Button
							variant="default"
							size="sm"
							class="h-8 text-xs"
							onclick={() => lab.togglePlay()}
						>
							{lab.playing ? 'Arrêter' : 'Écouter'}
						</Button>
					{/if}
				</div>
			</div>

			<div class="flex flex-1 items-center rounded-lg border bg-secondary/25 p-2">
				{#if mode === 'properties'}
					<PropertiesCanvas
						frequency={properties.frequency}
						amplitude={properties.amplitude}
						playing={properties.playing}
					/>
				{:else if mode === 'envelope'}
					<EnvelopeCanvas env={envelope.env} progress={envelope.progress} class="w-full" />
				{:else}
					<div class="w-full rounded-lg bg-slate-950 p-1">
						<LabCanvas oscillators={lab.oscillators} view={lab.view} />
					</div>
				{/if}
			</div>

			<p class="text-[11px] text-muted-foreground">
				{#if mode === 'properties'}
					Le haut-parleur pousse l’air : plus la fréquence est haute, plus les cycles sont resserrés
					; plus l’amplitude est haute, plus le mouvement est ample.
				{:else if mode === 'envelope'}
					La courbe montre le volume dans le temps ; la tête rouge suit la lecture. Le son suit la
					même enveloppe quand l’audio est disponible.
				{:else}
					Superposez jusqu’à quatre oscillateurs. Les fréquences proches font battre le son ; les
					formes riches ajoutent des harmoniques visibles au spectre.
				{/if}
			</p>
		</section>

		<aside class="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
			{#if mode === 'properties'}
				<div class="flex flex-col gap-3">
					<div>
						<h2 class="text-sm font-semibold">Explication</h2>
						<p class="mt-1 text-xs leading-relaxed text-muted-foreground">
							Fréquence = hauteur, amplitude = volume. La plage audible va de 20 Hz à 20 kHz ; en
							dessous ce sont des infrasons (perçus comme des clics séparés), au-dessus des
							ultrasons, non synthétisés ici.
						</p>
					</div>

					<div class="flex flex-col gap-1.5">
						<span class="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
							Préréglages de hauteur
						</span>
						<div class="flex flex-wrap gap-1.5">
							{#each pitchPresets as preset (preset.value)}
								<Button
									variant="outline"
									size="sm"
									class="h-7 rounded-full px-2.5 text-[11px]"
									onclick={() => properties.setFrequency(preset.value)}
								>
									{preset.label}
								</Button>
							{/each}
						</div>
					</div>

					<div class="flex flex-col gap-1.5">
						<span class="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
							Préréglages de volume
						</span>
						<div class="flex flex-wrap gap-1.5">
							{#each [{ label: 'pp 15 %', value: 0.15 }, { label: 'mf 50 %', value: 0.5 }, { label: 'ff 90 %', value: 0.9 }] as preset (preset.label)}
								<Button
									variant="outline"
									size="sm"
									class="h-7 rounded-full px-2.5 text-[11px]"
									onclick={() => properties.setAmplitude(preset.value)}
								>
									{preset.label}
								</Button>
							{/each}
						</div>
					</div>

					<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
						<span class="flex justify-between">
							Fréquence
							<span class="text-foreground tabular-nums">
								{formatHz(properties.frequency)}
							</span>
						</span>
						<input
							type="range"
							min="0"
							max="1"
							step="0.001"
							value={frequencyToSlider(properties.frequency)}
							oninput={(event) =>
								properties.setFrequency(sliderToFrequency(Number(event.currentTarget.value)))}
							class="h-2 w-full cursor-pointer accent-primary"
						/>
					</label>
					<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
						<span class="flex justify-between">
							Amplitude
							<span class="text-foreground tabular-nums">
								{formatPercent(properties.amplitude)}
							</span>
						</span>
						<input
							type="range"
							min="0"
							max="1"
							step="0.01"
							value={properties.amplitude}
							oninput={(event) => properties.setAmplitude(Number(event.currentTarget.value))}
							class="h-2 w-full cursor-pointer accent-primary"
						/>
					</label>

					<HearingRange frequency={properties.frequency} />

					{#if frequencyRegion(properties.frequency) === 'infrason'}
						<div class="rounded-lg border bg-amber-50/70 p-2.5 text-xs dark:bg-amber-950/20">
							<p class="font-medium text-amber-700 dark:text-amber-400">
								Infrasons : des clics séparés, pas un grave continu.
							</p>
							<Button
								variant="outline"
								size="sm"
								class="mt-2 h-7 text-xs"
								onclick={() => properties.playClicks()}
							>
								Écouter les clics
							</Button>
						</div>
					{:else if frequencyRegion(properties.frequency) === 'ultrason'}
						<p
							class="rounded-lg border bg-violet-50/70 p-2.5 text-xs text-violet-700 dark:bg-violet-950/20 dark:text-violet-400"
						>
							Ultrasons : inaudibles, aucun son n’est joué.
						</p>
					{:else}
						<p class="rounded-lg border bg-secondary/40 p-2.5 text-xs text-muted-foreground">
							Plage audible : 20 Hz – 20 kHz.
						</p>
					{/if}
				</div>
			{:else if mode === 'envelope'}
				<div class="flex flex-col gap-3">
					<div>
						<h2 class="text-sm font-semibold">Explication</h2>
						<p class="mt-1 text-xs leading-relaxed text-muted-foreground">
							L’attaque fait monter le son, la décroissance le stabilise au niveau de maintien, puis
							le relâchement l’éteint. A, D et R règlent des durées (axe horizontal) ; S règle la
							hauteur du plateau (axe vertical), pas sa durée.
						</p>
					</div>

					<div class="flex flex-wrap gap-1.5">
						{#each ENVELOPE_PRESETS as preset (preset.name)}
							<Button
								variant="outline"
								size="sm"
								class="h-7 rounded-full px-2.5 text-[11px]"
								onclick={() => envelope.applyPreset(preset.env)}
							>
								{preset.name}
							</Button>
						{/each}
					</div>

					<div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
						<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
							<span class="flex justify-between">
								Attaque
								<span class="text-foreground tabular-nums">
									{formatSeconds(envelope.env.attack)}
								</span>
							</span>
							<input
								type="range"
								min="0"
								max="2"
								step="0.01"
								value={envelope.env.attack}
								oninput={(event) => envelope.setParam('attack', Number(event.currentTarget.value))}
								class="h-2 w-full cursor-pointer accent-primary"
							/>
						</label>
						<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
							<span class="flex justify-between">
								Décroissance
								<span class="text-foreground tabular-nums">
									{formatSeconds(envelope.env.decay)}
								</span>
							</span>
							<input
								type="range"
								min="0"
								max="2"
								step="0.01"
								value={envelope.env.decay}
								oninput={(event) => envelope.setParam('decay', Number(event.currentTarget.value))}
								class="h-2 w-full cursor-pointer accent-primary"
							/>
						</label>
						<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
							<span class="flex justify-between">
								Maintien (S) — niveau (hauteur)
								<span class="text-foreground tabular-nums">
									{formatPercent(envelope.env.sustain)}
								</span>
							</span>
							<input
								type="range"
								min="0"
								max="1"
								step="0.01"
								value={envelope.env.sustain}
								oninput={(event) => envelope.setParam('sustain', Number(event.currentTarget.value))}
								class="h-2 w-full cursor-pointer accent-primary"
							/>
						</label>
						<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
							<span class="flex justify-between">
								Relâchement
								<span class="text-foreground tabular-nums">
									{formatSeconds(envelope.env.release)}
								</span>
							</span>
							<input
								type="range"
								min="0"
								max="3"
								step="0.01"
								value={envelope.env.release}
								oninput={(event) => envelope.setParam('release', Number(event.currentTarget.value))}
								class="h-2 w-full cursor-pointer accent-primary"
							/>
						</label>
					</div>
					<p class="text-[11px] leading-snug text-muted-foreground">
						Durée totale : {formatSeconds(envelope.duration)} · maintien fixe 0,5 s · boucle avec pause
						de 0,3 s entre chaque lecture.
					</p>
				</div>
			{:else}
				<div class="flex flex-col gap-3">
					<div>
						<h2 class="text-sm font-semibold">Explication</h2>
						<p class="mt-1 text-xs leading-relaxed text-muted-foreground">
							Deux fréquences proches produisent un battement : Δf donne le nombre de cycles par
							seconde. Une forme riche ajoute des harmoniques, ce qui change le timbre.
						</p>
					</div>

					{#if lab.beatDelta !== null}
						<div class="rounded-lg border bg-sky-50/70 p-2.5 text-xs dark:bg-sky-950/20">
							<p class="font-semibold text-sky-700 dark:text-sky-400">
								Δf = {lab.beatDelta.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} Hz
							</p>
							<p class="mt-0.5 text-muted-foreground">
								Période du battement : {(1 / lab.beatDelta).toLocaleString('fr-FR', {
									maximumFractionDigits: 2
								})} s
							</p>
						</div>
					{:else if lab.hasRichWaveform}
						<p
							class="rounded-lg border bg-emerald-50/70 p-2.5 text-xs text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400"
						>
							Des harmoniques sont présentes : ouvrez le Spectre pour voir les pics.
						</p>
					{/if}

					<div class="flex flex-col gap-1.5">
						<span class="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
							Préréglages de battement
						</span>
						<div class="flex flex-wrap gap-1.5">
							<Button
								variant="outline"
								size="sm"
								class="h-7 rounded-full px-2.5 text-[11px]"
								onclick={() => lab.useBeatDemo(2)}
							>
								Battement 2 Hz
							</Button>
							<Button
								variant="outline"
								size="sm"
								class="h-7 rounded-full px-2.5 text-[11px]"
								onclick={() => lab.useBeatDemo(4)}
							>
								Battement 4 Hz
							</Button>
							<Button
								variant="outline"
								size="sm"
								class="h-7 rounded-full px-2.5 text-[11px]"
								onclick={() => lab.useBeatDemo(8)}
							>
								Battement 8 Hz
							</Button>
							<Button
								variant="outline"
								size="sm"
								class="h-7 rounded-full px-2.5 text-[11px]"
								onclick={() => lab.useHarmonicsDemo()}
							>
								Timbre (scie)
							</Button>
						</div>
					</div>

					<div class="flex items-center justify-between gap-2">
						<span class="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
							Oscillateurs ({lab.oscillators.length}/4)
						</span>
						<Button
							variant="outline"
							size="sm"
							class="h-7 text-xs"
							disabled={!lab.canAdd}
							onclick={() => lab.addOscillator()}
						>
							+ Ajouter
						</Button>
					</div>
					<div class="flex max-h-[340px] flex-col gap-2 overflow-y-auto pr-1">
						{#each lab.oscillators as oscillator, index (oscillator.id)}
							<OscillatorRow
								{oscillator}
								{index}
								compact
								canRemove={lab.canRemove}
								onUpdate={(patch: Partial<Omit<Oscillator, 'id'>>) =>
									lab.updateOscillator(oscillator.id, patch)}
								onRemove={() => lab.removeOscillator(oscillator.id)}
							/>
						{/each}
					</div>
				</div>
			{/if}
		</aside>
	</div>

	<ScaffoldReadout state={readout} variant="C" />
</div>
