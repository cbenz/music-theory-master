<script lang="ts">
	import VariantA from './VariantA.svelte';

	// Prototype: retained Variant A (section cards) for the new tree and
	// mixed-activity UI on the existing app shell at /prototype/tree.
</script>

<svelte:head>
	<title>Prototype · Arbre et activités mixtes</title>
</svelte:head>

<div class="mb-6 space-y-1">
	<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
		Prototype UI · Arbre et activités mixtes
	</p>
	<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">
		Arbre des savoirs et activités mixtes
	</h1>
	<p class="max-w-2xl text-sm text-muted-foreground">
		Cartes de section avec lignes Topic et accès à la page du sujet. État en mémoire uniquement,
		aucune persistance.
	</p>
</div>

<VariantA />
