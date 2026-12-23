<script lang="ts">
	import { page } from '$app/state';
	import { PrototypeState } from './state.svelte.ts';
	import { normalizeVariant } from './variants.ts';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import PrototypeSwitcher from './PrototypeSwitcher.svelte';
	import VariantA from './VariantA.svelte';
	import VariantB from './VariantB.svelte';
	import VariantC from './VariantC.svelte';

	// Throwaway UI prototype: home screen and guided path for the Section/Topic
	// model. Three structurally different variants switchable via ?variant=A|B|C
	// at /prototype/home. Question: should the first screen be the linear guided
	// path or the topic tree?
	const state = new PrototypeState();
	const variant = $derived(normalizeVariant(page.url.searchParams.get('variant')));
</script>

<svelte:head>
	<title>Prototype · Accueil et parcours guidé</title>
</svelte:head>

<div class="space-y-6 pb-24" data-testid="prototype-home">
	<header class="space-y-1">
		<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
			Prototype UI · Accueil et parcours guidé
		</p>
		<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">
			Accueil, parcours guidé et arbre des sujets
		</h1>
		<p class="max-w-3xl text-sm text-muted-foreground">
			Question testée : le premier écran doit-il être le parcours linéaire ou l’arbre des sujets ?
			Trois variantes structurelles, état en mémoire uniquement, aucune persistance.
		</p>
	</header>

	<PrototypeReadout {state} {variant} />

	{#if variant === 'A'}
		<VariantA {state} />
	{:else if variant === 'B'}
		<VariantB {state} />
	{:else}
		<VariantC {state} />
	{/if}
</div>

<PrototypeSwitcher current={variant} />
