<script lang="ts">
	import { dev } from '$app/env';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	type VariantKey = 'A' | 'B' | 'C' | 'D';

	let { current }: { current: VariantKey } = $props();

	const variants: { key: VariantKey; label: string }[] = [
		{ key: 'A', label: 'Segments linéaires' },
		{ key: 'B', label: 'Rectangles imbriqués' },
		{ key: 'C', label: 'Cercle et double vue' },
		{ key: 'D', label: 'Couches et frappes' }
	];

	const currentLabel = $derived(
		variants.find((variant) => variant.key === current)?.label ?? 'Segments linéaires'
	);

	function goToVariant(key: VariantKey): void {
		void goto(resolve(`/prototype/rhythm?variant=${key}`), {
			replace: true,
			reset: false
		});
	}

	function step(direction: 1 | -1): void {
		const index = variants.findIndex((variant) => variant.key === current);
		const next = variants[(index + direction + variants.length) % variants.length];
		goToVariant(next.key);
	}

	function isTypingTarget(target: EventTarget | null): boolean {
		if (!(target instanceof HTMLElement)) return false;
		if (
			target.tagName === 'INPUT' ||
			target.tagName === 'TEXTAREA' ||
			target.tagName === 'SELECT'
		) {
			return true;
		}
		return target.isContentEditable || target.closest('[contenteditable]') !== null;
	}

	function handleKeydown(event: KeyboardEvent): void {
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		if (isTypingTarget(event.target)) return;
		event.preventDefault();
		step(event.key === 'ArrowRight' ? 1 : -1);
	}
</script>

<svelte:window onkeydown={dev ? handleKeydown : undefined} />

{#if dev}
	<div
		class="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4"
		data-testid="prototype-switcher"
	>
		<div
			class="pointer-events-auto flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900/95 p-1 text-zinc-100 shadow-xl backdrop-blur"
			role="group"
			aria-label="Sélecteur de variante prototype"
		>
			<button
				type="button"
				class="flex h-8 w-8 items-center justify-center rounded-full text-base transition-colors hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-300 focus-visible:outline-none"
				aria-label="Variante précédente"
				onclick={() => step(-1)}
			>
				←
			</button>
			<span class="min-w-0 px-2 text-xs font-medium whitespace-nowrap" aria-live="polite">
				<span class="font-mono font-semibold">{current}</span>
				<span class="text-zinc-300"> ({currentLabel})</span>
			</span>
			<button
				type="button"
				class="flex h-8 w-8 items-center justify-center rounded-full text-base transition-colors hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-300 focus-visible:outline-none"
				aria-label="Variante suivante"
				onclick={() => step(1)}
			>
				→
			</button>
		</div>
	</div>
{/if}
