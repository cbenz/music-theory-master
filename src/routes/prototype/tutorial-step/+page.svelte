<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import PrototypeSwitcher from './PrototypeSwitcher.svelte';
	import SkipDialog from './SkipDialog.svelte';
	import { TutorialPrototypeState } from './prototype-state.svelte';
	import { isVariantKey, VARIANTS, type VariantKey } from './variants';
	import VariantA from './VariantA.svelte';
	import VariantB from './VariantB.svelte';
	import VariantC from './VariantC.svelte';

	// Throwaway UI prototype: three variants of the tutorial Step experience,
	// switchable via ?variant=A|B|C on /prototype/tutorial-step.

	const prototype = new TutorialPrototypeState();

	const initialVariant = page.url.searchParams.get('variant');
	let variant = $state<VariantKey>(isVariantKey(initialVariant) ? initialVariant : 'A');

	function gotoVariant(next: VariantKey) {
		variant = next;
		void goto(resolve(`/prototype/tutorial-step?variant=${next}`), {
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
		if (event.key === 'Escape') {
			if (prototype.confirmSkipOpen) {
				prototype.cancelSkip();
				return;
			}
			if (prototype.helpOpen) {
				prototype.closeHelp();
				return;
			}
		}

		if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
			if (import.meta.env.PROD) return;
			if (isTypingTarget(event.target)) return;
			if (prototype.confirmSkipOpen || prototype.helpOpen) return;
			event.preventDefault();
			cycleVariant(event.key === 'ArrowLeft' ? -1 : 1);
			return;
		}

		if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
			if (isTypingTarget(event.target)) return;
			if (event.metaKey || event.ctrlKey || event.altKey) return;
			if (prototype.confirmSkipOpen || prototype.helpOpen) return;
			event.preventDefault();
			prototype.triggerRelative(event.key === 'ArrowUp' ? 1 : -1);
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="pb-20" data-testid="tutorial-step-prototype">
	<PrototypeReadout state={prototype} {variant} />

	{#if variant === 'A'}
		<VariantA state={prototype} />
	{:else if variant === 'B'}
		<VariantB state={prototype} />
	{:else}
		<VariantC state={prototype} />
	{/if}
</div>

<SkipDialog state={prototype} />
<PrototypeSwitcher current={variant} onchange={gotoVariant} />
