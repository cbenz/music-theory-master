<script lang="ts">
	import { VARIANTS, type VariantKey } from './variants';

	let {
		current,
		onchange
	}: {
		current: VariantKey;
		onchange: (key: VariantKey) => void;
	} = $props();

	const currentIndex = $derived(VARIANTS.findIndex((variant) => variant.key === current));
	const currentVariant = $derived(VARIANTS[currentIndex] ?? VARIANTS[0]);

	function move(delta: number) {
		const nextIndex = (currentIndex + delta + VARIANTS.length) % VARIANTS.length;
		onchange(VARIANTS[nextIndex].key);
	}
</script>

{#if !import.meta.env.PROD}
	<div
		class="fixed bottom-4 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-slate-950/95 px-2 py-1.5 text-white shadow-2xl backdrop-blur"
		role="group"
		aria-label="Variantes du prototype"
		data-testid="prototype-switcher"
	>
		<button
			type="button"
			class="flex h-8 w-8 items-center justify-center rounded-full text-lg leading-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
			aria-label="Variante précédente"
			onclick={() => move(-1)}
		>
			←
		</button>
		<span
			class="min-w-[11.5rem] px-2 text-center text-xs font-medium tracking-wide sm:min-w-[13rem]"
			data-testid="prototype-variant-label"
		>
			<span class="font-bold">{currentVariant.key}</span> · {currentVariant.name}
		</span>
		<button
			type="button"
			class="flex h-8 w-8 items-center justify-center rounded-full text-lg leading-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
			aria-label="Variante suivante"
			onclick={() => move(1)}
		>
			→
		</button>
	</div>
{/if}
