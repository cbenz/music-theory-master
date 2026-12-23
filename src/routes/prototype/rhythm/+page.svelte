<script lang="ts">
	import { page } from '$app/state';
	import PrototypeSwitcher from './PrototypeSwitcher.svelte';
	import VariantD from './VariantD.svelte';
	import VariantE from './VariantE.svelte';

	// Throwaway UI prototype: two variants of Rhythm & meter representation
	// on the existing app shell at /prototype/rhythm?variant=D|E.

	type VariantKey = 'D' | 'E';

	const variant = $derived.by<VariantKey>(() => {
		const raw = page.url.searchParams.get('variant');
		return raw === 'E' ? 'E' : 'D';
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
			Deux variantes structurelles pour la section Rythme et mesure : surface de pistes éditables en
			lignes ou cercles concentriques, et quiz de frappe avec countdown, précision requise et courbe
			de précision. Données factices en mémoire, aucune persistance.
		</p>
	</div>

	{#if variant === 'D'}
		<VariantD />
	{:else}
		<VariantE />
	{/if}
</div>

<PrototypeSwitcher current={variant} />
