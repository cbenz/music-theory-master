<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import PrototypeSwitcher from './PrototypeSwitcher.svelte';
	import { AnswerTypesPrototypeState } from './prototype-state.svelte';
	import { isVariantKey, VARIANTS, type VariantKey } from './variants';
	import VariantA from './VariantA.svelte';
	import VariantB from './VariantB.svelte';
	import VariantC from './VariantC.svelte';

	// Throwaway UI prototype: three variants of quiz answer inputs,
	// switchable via ?variant=A|B|C on /prototype/answer-types.

	const prototype = new AnswerTypesPrototypeState();

	const initialVariant = page.url.searchParams.get('variant');
	let variant = $state<VariantKey>(isVariantKey(initialVariant) ? initialVariant : 'A');

	function gotoVariant(next: VariantKey) {
		variant = next;
		void goto(resolve(`/prototype/answer-types?variant=${next}`), {
			replace: true,
			shallow: true,
			reset: false
		});
	}

	function cycleVariant(delta: number) {
		const currentIndex = VARIANTS.findIndex((item) => item.key === variant);
		const nextIndex = (currentIndex + delta + VARIANTS.length) % VARIANTS.length;
		gotoVariant(VARIANTS[nextIndex].key);
	}

	function isTypingTarget(target: EventTarget | null): boolean {
		if (!(target instanceof HTMLElement)) return false;
		if (target.isContentEditable) return true;
		return (
			target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT'
		);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (import.meta.env.PROD) return;
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		if (isTypingTarget(event.target)) return;
		event.preventDefault();
		cycleVariant(event.key === 'ArrowLeft' ? -1 : 1);
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<svelte:head>
	<title>Prototype — types de réponse · Music Theory Master</title>
</svelte:head>

<div class="pb-24" data-testid="answer-types-prototype">
	<PrototypeReadout state={prototype} {variant} />

	{#if variant === 'A'}
		<VariantA state={prototype} />
	{:else if variant === 'B'}
		<VariantB state={prototype} />
	{:else}
		<VariantC state={prototype} />
	{/if}
</div>

<PrototypeSwitcher current={variant} onchange={gotoVariant} />
