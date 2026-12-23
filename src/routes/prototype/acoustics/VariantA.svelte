<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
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

	const properties = new PropertiesState();
	const envelope = new EnvelopeState();
	const lab = new LabState();

	onMount(() => () => {
		properties.dispose();
		envelope.dispose();
		lab.dispose();
	});

	const readout = $derived<ReadoutState>({
		frequency: properties.frequency,
		amplitude: properties.amplitude,
		oscillators: lab.oscillators,
		envelope: { ...envelope.env },
		view: `carte · ${lab.view}`,
		playing: properties.playing || envelope.playing || lab.playing,
		loop: envelope.loop
	});

	const frequencyPresets = [
		{ label: 'Infrasons 10 Hz', value: 10 },
		{ label: 'Grave 80 Hz', value: 80 },
		{ label: 'La 440 Hz', value: 440 },
		{ label: 'Aigu 4 kHz', value: 4000 },
		{ label: 'Ultrasons 21 kHz', value: 21000 }
	];
</script>

<div class="flex flex-col gap-6 pb-24" data-testid="variant-a">
	<header class="flex flex-col gap-1.5">
		<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
			Prototype · route jetable
		</p>
		<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">
			Son et acoustique — cartes guidées
		</h1>
		<p class="max-w-3xl text-sm text-muted-foreground">
			Variante A : chaque notion dans sa propre carte, avec des réglages compacts et un schéma
			animé. Le laboratoire multi-oscillateurs est en bas.
		</p>
	</header>

	<Card.Root>
		<Card.Header>
			<Card.Title>1 · Hauteur et volume</Card.Title>
			<Card.Description>
				La fréquence donne la hauteur perçue, l’amplitude donne le volume. Le schéma montre le
				haut-parleur, le déplacement de l’air et l’onde de pression.
			</Card.Description>
		</Card.Header>
		<Card.Content class="grid gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
			<div class="flex flex-col gap-3">
				<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
					<span class="flex items-center justify-between gap-2">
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

				<div class="flex flex-wrap gap-1.5">
					{#each frequencyPresets as preset (preset.value)}
						<button
							type="button"
							class="rounded-full border bg-card px-2 py-1 text-[11px] font-medium transition-colors hover:bg-accent"
							onclick={() => properties.setFrequency(preset.value)}
						>
							{preset.label}
						</button>
					{/each}
				</div>

				<HearingRange frequency={properties.frequency} />

				<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
					<span class="flex items-center justify-between gap-2">
						Amplitude (volume)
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

				<div class="rounded-lg border bg-secondary/30 p-2.5 text-xs leading-relaxed">
					{#if frequencyRegion(properties.frequency) === 'infrason'}
						<p class="font-medium text-amber-700 dark:text-amber-400">
							Infrasons (&lt; 20 Hz) — non synthétisés comme tonalité.
						</p>
						<p class="mt-1 text-muted-foreground">
							Sous 20 Hz, l’oreille ne perçoit pas un grave continu : elle entend des clics séparés,
							un par compression.
						</p>
						<Button
							variant="outline"
							size="sm"
							class="mt-2 h-7 text-xs"
							onclick={() => properties.playClicks()}
						>
							Écouter des clics séparés
						</Button>
					{:else if frequencyRegion(properties.frequency) === 'ultrason'}
						<p class="font-medium text-violet-700 dark:text-violet-400">
							Ultrasons (&gt; 20 kHz) — inaudibles, non synthétisés.
						</p>
						<p class="mt-1 text-muted-foreground">
							Le schéma reste affiché, mais aucun son n’est joué au-dessus de 20 kHz.
						</p>
					{:else}
						<p class="font-medium text-sky-700 dark:text-sky-400">Plage audible (20 Hz – 20 kHz)</p>
						<p class="mt-1 text-muted-foreground">
							La tonalité de démonstration est une sinusoïde pure ; le son est optionnel.
						</p>
					{/if}
				</div>

				<Button
					variant="default"
					size="sm"
					class="self-start"
					disabled={!properties.audible}
					onclick={() => properties.togglePlay()}
				>
					{properties.playing ? 'Arrêter le son' : 'Écouter la sinusoïde'}
				</Button>
			</div>

			<div class="flex flex-col gap-2">
				<div class="rounded-lg border bg-secondary/30 p-2">
					<PropertiesCanvas
						frequency={properties.frequency}
						amplitude={properties.amplitude}
						playing={properties.playing}
					/>
				</div>
				<p class="text-[11px] text-muted-foreground">
					Diagramme simplifié : l’échelle du temps est compressée pour rendre les cycles visibles.
					Quand la fréquence monte, les cycles se resserrent ; quand l’amplitude monte, le cône et
					l’air se déplacent plus fort.
				</p>
			</div>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title>2 · Enveloppe ADSR</Card.Title>
			<Card.Description>
				Attaque, décroissance, maintien et relâchement façonnent le volume dans le temps. La lecture
				joue une enveloppe et déplace la tête de lecture sur la courbe.
			</Card.Description>
		</Card.Header>
		<Card.Content class="grid gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
			<div class="flex flex-col gap-3">
				<div class="flex flex-wrap gap-1.5">
					{#each ENVELOPE_PRESETS as preset (preset.name)}
						<button
							type="button"
							class="rounded-full border bg-card px-2.5 py-1 text-[11px] font-medium transition-colors hover:bg-accent"
							onclick={() => envelope.applyPreset(preset.env)}
						>
							{preset.name}
						</button>
					{/each}
				</div>

				<p class="text-[11px] leading-snug text-muted-foreground">
					A, D et R règlent des durées (axe horizontal) ; S règle la hauteur du plateau de maintien
					(axe vertical), pas sa durée.
				</p>

				<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
					<span class="flex justify-between">
						Attaque (A)
						<span class="text-foreground tabular-nums">{formatSeconds(envelope.env.attack)}</span>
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
						Décroissance (D)
						<span class="text-foreground tabular-nums">{formatSeconds(envelope.env.decay)}</span>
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
						Relâchement (R)
						<span class="text-foreground tabular-nums">{formatSeconds(envelope.env.release)}</span>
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

				<div class="flex flex-wrap items-center gap-2">
					<Button variant="default" size="sm" onclick={() => envelope.play()}>
						{envelope.playing ? 'Relancer l’enveloppe' : 'Écouter l’enveloppe'}
					</Button>
					{#if envelope.playing}
						<Button variant="outline" size="sm" onclick={() => envelope.stop()}>Arrêter</Button>
					{/if}
					<LoopSwitch
						checked={envelope.loop}
						onChange={(next: boolean) => envelope.setLoop(next)}
					/>
					<span class="text-[11px] text-muted-foreground">
						Maintien fixe : 0,5 s · boucle avec pause de 0,3 s.
					</span>
				</div>
			</div>

			<div class="flex flex-col gap-2">
				<div class="rounded-lg border bg-secondary/20 p-2">
					<EnvelopeCanvas env={envelope.env} progress={envelope.progress} />
				</div>
				<p class="text-[11px] text-muted-foreground">
					Le son suit exactement cette courbe de gain (WebAudio, si disponible). Sans audio, la
					courbe et la tête de lecture restent animées.
				</p>
			</div>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title>3 · Laboratoire multi-oscillateurs</Card.Title>
			<Card.Description>
				Jusqu’à quatre oscillateurs : fréquence, amplitude et forme d’onde. Basculez entre forme
				d’onde, spectre et spectrogramme pour voir battements et harmoniques.
			</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-4">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<LabViewToggle view={lab.view} onView={(view: LabView) => lab.setView(view)} />
				<div class="flex flex-wrap items-center gap-2">
					<Button
						variant="outline"
						size="sm"
						class="h-7 text-xs"
						onclick={() => lab.useBeatDemo(4)}
					>
						Battement 4 Hz
					</Button>
					<Button
						variant="outline"
						size="sm"
						class="h-7 text-xs"
						onclick={() => lab.useBeatDemo(8)}
					>
						Battement 8 Hz
					</Button>
					<Button
						variant="outline"
						size="sm"
						class="h-7 text-xs"
						onclick={() => lab.useHarmonicsDemo()}
					>
						Harmoniques (scie 220 Hz)
					</Button>
					<Button
						variant="outline"
						size="sm"
						class="h-7 text-xs"
						disabled={!lab.canAdd}
						onclick={() => lab.addOscillator()}
					>
						Ajouter ({lab.oscillators.length}/4)
					</Button>
					<Button variant="default" size="sm" class="h-7 text-xs" onclick={() => lab.togglePlay()}>
						{lab.playing ? 'Arrêter' : 'Écouter'}
					</Button>
				</div>
			</div>

			<div class="rounded-lg border bg-secondary/30 p-2.5 text-xs leading-relaxed">
				{#if lab.beatDelta !== null}
					<p class="font-medium text-sky-700 dark:text-sky-400">
						Battement : Δf = {lab.beatDelta.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
						Hz, soit une modulation d’amplitude lente de période {(
							1 / lab.beatDelta
						).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} s.
					</p>
					<p class="mt-1 text-muted-foreground">
						Deux fréquences proches se superposent : le son se renforce puis s’affaiblit, comme les
						lignes pointillées de l’enveloppe sur la forme d’onde.
					</p>
				{:else if lab.hasRichWaveform}
					<p class="font-medium text-emerald-700 dark:text-emerald-400">
						Timbre : une forme riche ajoute des harmoniques.
					</p>
					<p class="mt-1 text-muted-foreground">
						Passez en vue Spectre : la sinusoïde n’a qu’un pic, la dent de scie et la carrée en
						ajoutent plusieurs, à des multiples de la fréquence fondamentale.
					</p>
				{:else}
					<p class="text-muted-foreground">
						Deux sinusoïdes proches (440 et 444 Hz) créent un battement. Pour explorer le timbre,
						choisissez une forme « Dent de scie » sur un oscillateur puis ouvrez le Spectre.
					</p>
				{/if}
			</div>

			<div class="grid gap-2 sm:grid-cols-2">
				{#each lab.oscillators as oscillator, index (oscillator.id)}
					<OscillatorRow
						{oscillator}
						{index}
						canRemove={lab.canRemove}
						onUpdate={(patch: Partial<Omit<Oscillator, 'id'>>) =>
							lab.updateOscillator(oscillator.id, patch)}
						onRemove={() => lab.removeOscillator(oscillator.id)}
					/>
				{/each}
			</div>

			<div class="rounded-lg border bg-slate-950 p-1">
				<LabCanvas oscillators={lab.oscillators} view={lab.view} />
			</div>
		</Card.Content>
	</Card.Root>

	<ScaffoldReadout state={readout} variant="A" />
</div>
