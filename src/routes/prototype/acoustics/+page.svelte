<script lang="ts">
	// Prototype: three variants of the Sound & acoustics learning surface, switchable via ?variant=A|B|C.
	import { replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import PrototypeSwitcher from './PrototypeSwitcher.svelte';
	import VariantA from './VariantA.svelte';
	import VariantB from './VariantB.svelte';
	import VariantC from './VariantC.svelte';

	type VariantKey = 'A' | 'B' | 'C';

	function normalizeVariant(value: string | null): VariantKey {
		const upper = value?.toUpperCase();
		return upper === 'B' || upper === 'C' ? upper : 'A';
	}

	let variant = $state<VariantKey>(normalizeVariant(page.url.searchParams.get('variant')));

	function selectVariant(next: VariantKey) {
		if (next === variant) return;
		variant = next;
		void replaceState(resolve(`/prototype/acoustics?variant=${next}`), page.state);
	}
</script>

<svelte:head>
	<title>Prototype — Son et acoustique · Music Theory Master</title>
</svelte:head>

{#if variant === 'A'}
	<VariantA />
{:else if variant === 'B'}
	<VariantB />
{:else}
	<VariantC />
{/if}

<PrototypeSwitcher current={variant} onCycle={selectVariant} />
