<script lang="ts">
	import { dev } from '$app/env';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { variants, variantMeta, type VariantKey } from './variants.ts';

	let { current }: { current: VariantKey } = $props();

	const meta = $derived(variantMeta(current));

	function goTo(key: VariantKey) {
		if (!dev) return;
		void goto(resolve(`/prototype/home?variant=${key}`), { replace: true, reset: false });
	}

	function cycle(delta: number) {
		const index = variants.findIndex((variant) => variant.key === current);
		const next = variants[(index + delta + variants.length) % variants.length];
		goTo(next.key);
	}

	function isEditable(element: Element | null): boolean {
		if (!element || !(element instanceof HTMLElement)) return false;
		if (element.isContentEditable) return true;
		const tag = element.tagName;
		return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!dev) return;
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		const target = event.target instanceof Element ? event.target : null;
		const active = document.activeElement;
		if (isEditable(target) || isEditable(active)) return;
		event.preventDefault();
		cycle(event.key === 'ArrowLeft' ? -1 : 1);
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if dev}
	<div
		class="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full border border-amber-950/30 bg-amber-950 px-1.5 py-1.5 text-amber-50 shadow-lg shadow-amber-950/25 dark:bg-amber-100 dark:text-amber-950"
		role="group"
		aria-label="Prototype switcher"
		data-testid="prototype-switcher"
	>
		<button
			type="button"
			class="inline-flex h-7 w-7 items-center justify-center rounded-full text-sm transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:outline-none dark:hover:bg-amber-950/10"
			aria-label="Variante précédente"
			onclick={() => cycle(-1)}
		>
			←
		</button>
		<span class="min-w-44 px-2 text-center text-xs font-semibold whitespace-nowrap">
			{current} · {meta.name}
		</span>
		<button
			type="button"
			class="inline-flex h-7 w-7 items-center justify-center rounded-full text-sm transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:outline-none dark:hover:bg-amber-950/10"
			aria-label="Variante suivante"
			onclick={() => cycle(1)}
		>
			→
		</button>
	</div>
{/if}
