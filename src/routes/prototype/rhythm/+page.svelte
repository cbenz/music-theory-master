<script lang="ts">
	import { page } from '$app/state';
	import PrototypeSwitcher from './PrototypeSwitcher.svelte';
	import VariantA from './VariantA.svelte';
	import VariantB from './VariantB.svelte';
	import VariantC from './VariantC.svelte';
	import VariantD from './VariantD.svelte';

	// Throwaway UI prototype: four variants of Rhythm & meter representation
	// on the existing app shell at /prototype/rhythm?variant=A|B|C|D.

	type VariantKey = 'A' | 'B' | 'C' | 'D';

	const variant = $derived.by<VariantKey>(() => {
		const raw = page.url.searchParams.get('variant');
		return raw === 'B' || raw === 'C' || raw === 'D' ? raw : 'A';
	});
</script>

<svelte:head>
	<title>Prototype · Rythme et mesure</title>
</svelte:head>

<div class="pb-24" data-testid="rhythm-prototype">
	<div class="mb-5 space-y-1">
		<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
			Prototype UI · Rythme et mesure
		</p>
		<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">
			Représenter et manipuler le rythme
		</h1>
		<p class="max-w-2xl text-sm text-muted-foreground">
			Quatre variantes structurelles pour la section Rythme et mesure : segments linéaires,
			rectangles imbriqués, voies enroulées en cercles concentriques, et surface de couches de
			frappes quantisées et déplaçables. Données factices en mémoire, aucune persistance.
		</p>
	</div>

	{#if variant === 'A'}
		<VariantA />
	{:else if variant === 'B'}
		<VariantB />
	{:else if variant === 'C'}
		<VariantC />
	{:else}
		<VariantD />
	{/if}
</div>

<PrototypeSwitcher current={variant} />
