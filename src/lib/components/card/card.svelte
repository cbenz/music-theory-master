<script lang="ts">
	import UiCard from '#lib/components/ui/card/card.svelte';
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & { children?: Snippet } = $props();
</script>

<UiCard bind:ref class={cn('gap-0 border py-0 shadow-sm ring-0', className)} {...restProps}>
	{@render children?.()}
</UiCard>
