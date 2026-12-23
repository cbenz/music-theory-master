<script lang="ts">
	import AppSwitch from './AppSwitch.svelte';
	import QuantizationSelect from './QuantizationSelect.svelte';
	import TimbreSelect from './TimbreSelect.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { MAX_TRACKS, TAP_KEYS, type LayerEngine } from './layer-engine.svelte.ts';
	import { timbreById, type QuantizationId, type TimbreId } from './rhythm.ts';

	let {
		engine,
		title = 'Pistes',
		subtitle = 'Définition des voix',
		showPresets = true
	}: {
		engine: LayerEngine;
		title?: string;
		subtitle?: string;
		showPresets?: boolean;
	} = $props();

	const rows = $derived(
		engine.layers.map((layer, index) => ({
			layer,
			timbre: timbreById(layer.timbre),
			keyLabel: (TAP_KEYS[index] ?? '?').toUpperCase(),
			setTimbre: (timbre: TimbreId) => engine.setTimbre(layer.id, timbre),
			setQuantization: (quantization: QuantizationId) =>
				engine.setQuantization(layer.id, quantization),
			setArmed: (armed: boolean) => engine.setArmed(layer.id, armed)
		}))
	);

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
		const index = TAP_KEYS.findIndex((tapKey) => tapKey === key);
		if (index < 0) return;
		const layer = engine.layers[index];
		if (!layer?.armed) return;
		event.preventDefault();
		engine.tapLayer(layer.id);
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="space-y-3">
	<div class="flex items-start justify-between gap-2">
		<div>
			<h3 class="text-sm font-semibold">{title}</h3>
			{#if subtitle}
				<p class="text-[11px] text-muted-foreground">{subtitle}</p>
			{/if}
		</div>
		<div class="flex shrink-0 items-center gap-2">
			<span class="text-[11px] text-muted-foreground tabular-nums">
				{engine.layers.length}/{MAX_TRACKS}
			</span>
			<Button
				size="sm"
				variant="outline"
				disabled={engine.layers.length >= MAX_TRACKS}
				title={engine.layers.length >= MAX_TRACKS
					? `Maximum ${MAX_TRACKS} pistes`
					: 'Ajouter une piste'}
				onclick={() => engine.addLayer()}
			>
				+ Ajouter
			</Button>
		</div>
	</div>

	<div
		class="max-h-[30rem] snap-y snap-proximity space-y-2 overflow-y-auto overscroll-contain pr-1"
		aria-label="Liste des pistes"
	>
		{#each rows as row (row.layer.id)}
			<div class="snap-start space-y-2 rounded-lg border bg-muted/20 p-2">
				<div class="flex items-center gap-1.5">
					<span class={['h-2.5 w-2.5 shrink-0 rounded-full', row.timbre.bgClass]}></span>
					<span class="min-w-0 flex-1 truncate text-xs font-semibold">{row.layer.label}</span>
					<span class="text-[10px] whitespace-nowrap text-muted-foreground">
						{row.layer.hits.length} frappe{row.layer.hits.length > 1 ? 's' : ''}
					</span>
					{#if engine.layers.length > 1}
						<button
							type="button"
							class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-input text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							aria-label={`Supprimer ${row.layer.label}`}
							onclick={() => engine.removeLayer(row.layer.id)}
						>
							×
						</button>
					{/if}
				</div>

				<div class="grid grid-cols-2 gap-1.5">
					<TimbreSelect
						value={row.layer.timbre}
						onchange={row.setTimbre}
						label={`Timbre de ${row.layer.label}`}
					/>
					<QuantizationSelect
						value={row.layer.quantization}
						onchange={row.setQuantization}
						label={`Quantisation de ${row.layer.label}`}
					/>
				</div>

				<div class="flex items-center justify-between gap-2">
					<div class="flex items-center gap-1.5">
						<AppSwitch
							checked={row.layer.armed}
							onchange={row.setArmed}
							label={`Frappe clavier ${row.keyLabel} pour ${row.layer.label}`}
						/>
						<span class="text-[11px] text-muted-foreground">
							Clavier
							<kbd
								class="ml-0.5 rounded border bg-background px-1 font-sans text-[10px] font-semibold"
							>
								{row.keyLabel}
							</kbd>
						</span>
					</div>
					<button
						type="button"
						class="inline-flex h-8 touch-manipulation items-center gap-1.5 rounded-md border border-input bg-card px-2.5 text-xs font-semibold shadow-sm transition-colors select-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-95"
						aria-label={`Frapper ${row.layer.label} (touche ${row.keyLabel})`}
						onpointerdown={() => engine.tapLayer(row.layer.id)}
					>
						<span class={['h-2 w-2 rounded-full', row.timbre.bgClass]}></span>
						Frapper
					</button>
				</div>
			</div>
		{/each}
	</div>

	{#if showPresets}
		<div class="flex flex-wrap gap-1.5 border-t pt-3">
			<Button variant="outline" size="sm" onclick={() => engine.resetPolyrhythm()}>
				Exemple 3:2
			</Button>
			<Button variant="ghost" size="sm" onclick={() => engine.resetDefault()}>Réinitialiser</Button>
		</div>
	{/if}
</div>
