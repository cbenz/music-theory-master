<script lang="ts">
	import { dev } from '$app/env';

	const variants = [
		{ key: 'A', name: 'Cartes guidées' },
		{ key: 'B', name: 'Atelier' },
		{ key: 'C', name: 'Terrain de jeu' }
	] as const;

	let {
		current,
		onCycle
	}: {
		current: 'A' | 'B' | 'C';
		onCycle: (next: 'A' | 'B' | 'C') => void;
	} = $props();

	const currentIndex = $derived(variants.findIndex((variant) => variant.key === current));
	const currentVariant = $derived(variants[currentIndex] ?? variants[0]);

	function cycle(step: number) {
		const nextIndex = (currentIndex + step + variants.length) % variants.length;
		const next = variants[nextIndex];
		if (next) onCycle(next.key);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!dev) return;
		if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
		const target = event.target;
		if (target instanceof HTMLElement) {
			const tag = target.tagName;
			if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
				return;
			}
		}
		if (event.key === 'ArrowLeft') {
			event.preventDefault();
			cycle(-1);
		} else if (event.key === 'ArrowRight') {
			event.preventDefault();
			cycle(1);
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if dev}
	<div
		class="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-slate-950/95 p-1 text-white shadow-xl backdrop-blur"
		role="group"
		aria-label="Prototype variant switcher"
		data-testid="prototype-switcher"
	>
		<button
			type="button"
			class="flex h-8 w-8 items-center justify-center rounded-full text-base transition-colors hover:bg-white/15"
			aria-label="Variante précédente"
			onclick={() => cycle(-1)}
		>
			←
		</button>
		<span class="min-w-44 px-2 text-center text-xs font-semibold tracking-wide">
			{currentVariant?.key} · {currentVariant?.name}
		</span>
		<button
			type="button"
			class="flex h-8 w-8 items-center justify-center rounded-full text-base transition-colors hover:bg-white/15"
			aria-label="Variante suivante"
			onclick={() => cycle(1)}
		>
			→
		</button>
	</div>
{/if}
