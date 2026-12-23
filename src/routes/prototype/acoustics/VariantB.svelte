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

	type Tab = 'properties' | 'envelope' | 'lab';

	const properties = new PropertiesState();
	const envelope = new EnvelopeState();
	const lab = new LabState();
	let tab = $state<Tab>('properties');

	onMount(() => () => {
		properties.dispose();
		envelope.dispose();
		lab.dispose();
	});

	function setTab(next: Tab) {
		if (next === tab) return;
		properties.stop();
		envelope.stop();
		lab.playing = false;
		lab.stopVoices();
		tab = next;
	}

	const readout = $derived<ReadoutState>({
		frequency: properties.frequency,
		amplitude: properties.amplitude,
		oscillators: lab.oscillators,
		envelope: { ...envelope.env },
		view: `${tab} · ${lab.view}`,
		playing: properties.playing || envelope.playing || lab.playing,
		loop: envelope.loop
	});
</script>

<div class="flex flex-col gap-4 pb-24" data-testid="variant-b">
	<header class="flex flex-wrap items-end justify-between gap-2">
		<div class="flex flex-col gap-1">
			<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
				Prototype · route jetable
			</p>
			<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">Son et acoustique — atelier</h1>
		</div>
		<p class="max-w-md text-sm text-muted-foreground">
			Variante B : un grand plan de travail, des onglets pour changer de notion, et la liste des
			oscillateurs toujours dans le panneau latéral.
		</p>
	</header>

	<div class="overflow-hidden rounded-xl border bg-card shadow-sm">
		<div
			class="flex flex-wrap items-center justify-between gap-2 border-b bg-secondary/30 px-3 py-2"
		>
			<div
				class="flex flex-wrap items-center gap-1"
				role="tablist"
				aria-label="Notions acoustiques"
			>
				<Button
					variant={tab === 'properties' ? 'default' : 'ghost'}
					size="sm"
					class="h-8 text-xs"
					role="tab"
					aria-selected={tab === 'properties'}
					onclick={() => setTab('properties')}
				>
					Propriétés
				</Button>
				<Button
					variant={tab === 'envelope' ? 'default' : 'ghost'}
					size="sm"
					class="h-8 text-xs"
					role="tab"
					aria-selected={tab === 'envelope'}
					onclick={() => setTab('envelope')}
				>
					Enveloppe ADSR
				</Button>
				<Button
					variant={tab === 'lab' ? 'default' : 'ghost'}
					size="sm"
					class="h-8 text-xs"
					role="tab"
					aria-selected={tab === 'lab'}
					onclick={() => setTab('lab')}
				>
					Multi-oscillateurs
				</Button>
			</div>
			<span class="text-[11px] text-muted-foreground">
				{lab.oscillators.length} oscillateur{lab.oscillators.length > 1 ? 's' : ''} · {lab.view}
			</span>
		</div>

		<div class="grid lg:grid-cols-[minmax(0,1fr)_300px]">
			<section class="flex min-w-0 flex-col gap-3 p-3 sm:p-4">
				{#if tab === 'properties'}
					<div class="rounded-lg border bg-secondary/30 p-2">
						<PropertiesCanvas
							frequency={properties.frequency}
							amplitude={properties.amplitude}
							playing={properties.playing}
						/>
					</div>

					<div class="grid gap-3 sm:grid-cols-2">
						<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
							<span class="flex justify-between">
								Fréquence
								<span class="text-sm font-semibold text-foreground tabular-nums">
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
								<span class="text-sm font-semibold text-foreground tabular-nums">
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
					</div>

					<div class="flex flex-wrap gap-1.5">
						{#each [10, 80, 440, 4000, 21000] as preset (preset)}
							<Button
								variant="outline"
								size="sm"
								class="h-7 rounded-full px-2.5 text-[11px]"
								onclick={() => properties.setFrequency(preset)}
							>
								{formatHz(preset)}
							</Button>
						{/each}
					</div>

					<HearingRange frequency={properties.frequency} />

					<div
						class="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-secondary/20 px-3 py-2 text-xs"
					>
						<div class="max-w-xl">
							{#if frequencyRegion(properties.frequency) === 'infrason'}
								<span class="font-medium text-amber-700 dark:text-amber-400">
									Infrasons : clics séparés, pas une tonalité grave.
								</span>
							{:else if frequencyRegion(properties.frequency) === 'ultrason'}
								<span class="font-medium text-violet-700 dark:text-violet-400">
									Ultrasons : inaudibles, non synthétisés.
								</span>
							{:else}
								<span class="font-medium text-sky-700 dark:text-sky-400">
									Plage audible : la sinusoïde peut être jouée.
								</span>
							{/if}
						</div>
						<div class="flex flex-wrap gap-2">
							{#if frequencyRegion(properties.frequency) === 'infrason'}
								<Button
									variant="outline"
									size="sm"
									class="h-7 text-xs"
									onclick={() => properties.playClicks()}
								>
									Clics séparés
								</Button>
							{/if}
							<Button
								variant="default"
								size="sm"
								class="h-7 text-xs"
								disabled={!properties.audible}
								onclick={() => properties.togglePlay()}
							>
								{properties.playing ? 'Arrêter' : 'Écouter'}
							</Button>
						</div>
					</div>
				{:else if tab === 'envelope'}
					<div class="rounded-lg border bg-secondary/20 p-2">
						<EnvelopeCanvas env={envelope.env} progress={envelope.progress} />
					</div>

					<div class="flex flex-wrap items-center gap-1.5">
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

					<p class="text-[11px] leading-snug text-muted-foreground">
						A, D et R règlent des durées (axe horizontal) ; S règle la hauteur du plateau de
						maintien (axe vertical), pas sa durée.
					</p>

					<div class="grid gap-3 sm:grid-cols-2">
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

					<div class="flex flex-wrap items-center gap-2">
						<Button variant="default" size="sm" onclick={() => envelope.play()}>
							{envelope.playing ? 'Relancer' : 'Écouter l’enveloppe'}
						</Button>
						{#if envelope.playing}
							<Button variant="outline" size="sm" onclick={() => envelope.stop()}>Arrêter</Button>
						{/if}
						<LoopSwitch
							checked={envelope.loop}
							onChange={(next: boolean) => envelope.setLoop(next)}
						/>
						<span class="text-[11px] text-muted-foreground">
							Maintien fixe de 0,5 s · pause de boucle 0,3 s · son WebAudio optionnel
						</span>
					</div>
				{:else}
					<div class="flex flex-wrap items-center justify-between gap-2">
						<LabViewToggle view={lab.view} onView={(view: LabView) => lab.setView(view)} />
						<Button
							variant="default"
							size="sm"
							class="h-8 text-xs"
							onclick={() => lab.togglePlay()}
						>
							{lab.playing ? 'Arrêter le labo' : 'Écouter le labo'}
						</Button>
					</div>

					<div class="rounded-lg border bg-slate-950 p-1">
						<LabCanvas oscillators={lab.oscillators} view={lab.view} />
					</div>

					<div class="rounded-lg border bg-secondary/25 p-2.5 text-xs leading-relaxed">
						{#if lab.beatDelta !== null}
							<p class="font-medium text-sky-700 dark:text-sky-400">
								Battement Δf = {lab.beatDelta.toLocaleString('fr-FR', {
									maximumFractionDigits: 2
								})} Hz · période {(1 / lab.beatDelta).toLocaleString('fr-FR', {
									maximumFractionDigits: 2
								})} s
							</p>
							<p class="mt-1 text-muted-foreground">
								La somme de deux fréquences proches module lentement l’amplitude : c’est le
								battement.
							</p>
						{:else if lab.hasRichWaveform}
							<p class="font-medium text-emerald-700 dark:text-emerald-400">
								Harmoniques et timbre
							</p>
							<p class="mt-1 text-muted-foreground">
								Une forme d’onde riche contient plusieurs harmoniques : le spectre montre plusieurs
								pics, à des multiples de la fondamentale.
							</p>
						{:else}
							<p class="text-muted-foreground">
								Ajoutez ou modifiez des oscillateurs dans le panneau de droite, puis passez en
								Spectre pour lire les harmoniques.
							</p>
						{/if}
					</div>
				{/if}
			</section>

			<aside class="flex flex-col gap-3 border-t bg-secondary/25 p-3 lg:border-t-0 lg:border-l">
				<div class="flex items-center justify-between gap-2">
					<h2 class="text-sm font-semibold">Oscillateurs</h2>
					<Button
						variant="outline"
						size="sm"
						class="h-7 text-xs"
						disabled={!lab.canAdd}
						onclick={() => lab.addOscillator()}
					>
						+ Ajouter ({lab.oscillators.length}/4)
					</Button>
				</div>

				<div class="flex flex-col gap-2">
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

				<div class="flex flex-col gap-1.5 border-t pt-3">
					<span class="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
						Raccourcis
					</span>
					<div class="flex flex-wrap gap-1.5">
						<Button
							variant="outline"
							size="sm"
							class="h-7 text-[11px]"
							onclick={() => lab.useBeatDemo(2)}
						>
							Battement 2 Hz
						</Button>
						<Button
							variant="outline"
							size="sm"
							class="h-7 text-[11px]"
							onclick={() => lab.useBeatDemo(4)}
						>
							Battement 4 Hz
						</Button>
						<Button
							variant="outline"
							size="sm"
							class="h-7 text-[11px]"
							onclick={() => lab.useHarmonicsDemo()}
						>
							Scie 220 Hz
						</Button>
					</div>
					<p class="text-[11px] leading-relaxed text-muted-foreground">
						Le panneau reste visible sur les trois onglets : les oscillateurs sont la matière
						première du labo.
					</p>
				</div>
			</aside>
		</div>
	</div>

	<ScaffoldReadout state={readout} variant="B" />
</div>
