<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import PrototypeSwitcher from '#lib/components/PrototypeSwitcher.svelte';
	import VariantA from './VariantA.svelte';
	import VariantB from './VariantB.svelte';
	import VariantC from './VariantC.svelte';

	// Prototype: three variants of the new tree + mixed-activity UI, switchable
	// via ?variant=A|B|C, on the existing app shell at /prototype/tree.

	const variants = [
		{ key: 'A', name: 'Cartes de section' },
		{ key: 'B', name: 'Plan dense' },
		{ key: 'C', name: 'Arbre + espace de travail' }
	];

	const keys = variants.map((variant) => variant.key);

	const current = $derived.by(() => {
		const raw = page.url.searchParams.get('variant') ?? 'A';
		return keys.includes(raw) ? raw : 'A';
	});

	function setVariant(key: string) {
		if (key === current) return;
		void goto(resolve(`/prototype/tree?variant=${key}`), { replace: true, reset: false });
	}

	function step(direction: number) {
		const index = keys.indexOf(current);
		const next = keys[(index + direction + keys.length) % keys.length];
		setVariant(next);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		const target = event.target;
		if (target instanceof HTMLElement) {
			const tag = target.tagName.toLowerCase();
			if (tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable) {
				return;
			}
		}
		event.preventDefault();
		step(event.key === 'ArrowLeft' ? -1 : 1);
	}
</script>

<svelte:head>
	<title>Prototype · Arbre et activités mixtes</title>
</svelte:head>

<svelte:window onkeydown={handleKeydown} />

<div class="mb-6 space-y-1">
	<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
		Prototype UI · Arbre et activités mixtes
	</p>
	<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">
		Arbre des savoirs et aperçu de sujet
	</h1>
	<p class="max-w-2xl text-sm text-muted-foreground">
		Trois variantes structurelles, commutables avec le sélecteur en bas ou
		<code class="rounded bg-muted px-1 py-0.5 text-xs">?variant=A|B|C</code>. État en mémoire
		uniquement, aucune persistance.
	</p>
</div>

{#if current === 'A'}
	<VariantA />
{:else if current === 'B'}
	<VariantB />
{:else}
	<VariantC />
{/if}

<PrototypeSwitcher {variants} {current} onchange={setVariant} />
