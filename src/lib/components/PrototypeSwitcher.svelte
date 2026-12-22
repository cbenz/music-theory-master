<script lang="ts">
	import { dev } from '$app/env';

	let {
		variants,
		current,
		onchange
	}: {
		variants: { key: string; name: string }[];
		current: string;
		onchange: (key: string) => void;
	} = $props();

	const index = $derived(variants.findIndex((variant) => variant.key === current));
	const active = $derived(variants[index] ?? variants[0]);

	function step(direction: number) {
		if (variants.length === 0) return;
		const next = variants[(index + direction + variants.length) % variants.length];
		onchange(next.key);
	}
</script>

{#if dev && active}
	<nav
		aria-label="Sélecteur de variante du prototype"
		class="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full border border-background/20 bg-foreground px-1.5 py-1.5 text-background shadow-xl"
	>
		<button
			type="button"
			class="flex h-8 w-8 items-center justify-center rounded-full text-base transition-colors hover:bg-background/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
			aria-label="Variante précédente"
			onclick={() => step(-1)}
		>
			←
		</button>
		<span class="min-w-44 px-2 text-center text-xs font-semibold tracking-wide sm:min-w-56">
			<span class="font-mono">{active.key}</span>
			<span class="mx-1 opacity-50">·</span>
			{active.name}
		</span>
		<button
			type="button"
			class="flex h-8 w-8 items-center justify-center rounded-full text-base transition-colors hover:bg-background/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
			aria-label="Variante suivante"
			onclick={() => step(1)}
		>
			→
		</button>
	</nav>
{/if}
