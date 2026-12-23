<script lang="ts">
	import { page } from '$app/state';
	import PrototypeSwitcher from './PrototypeSwitcher.svelte';
	import VariantC from './VariantC.svelte';
	import VariantD from './VariantD.svelte';

	// Throwaway UI prototype: two variants of Rhythm & meter representation
	// on the existing app shell at /prototype/rhythm?variant=C|D.

	type VariantKey = 'C' | 'D';

	const variant = $derived.by<VariantKey>(() => {
		const raw = page.url.searchParams.get('variant');
		return raw === 'D' ? 'D' : 'C';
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
			Deux variantes structurelles pour la section Rythme et mesure : pistes en lignes et cercles
			concentriques avec frappes libres, et surface unique de pistes quantisées et déplaçables qui
			se recourbe en cercles. Données factices en mémoire, aucune persistance.
		</p>
	</div>

	{#if variant === 'C'}
		<VariantC />
	{:else}
		<VariantD />
	{/if}
</div>

<PrototypeSwitcher current={variant} />
