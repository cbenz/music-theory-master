<script lang="ts">
	import UiCard from '#lib/components/ui/card/card.svelte';
	import { cn, type WithElementRef } from '#lib/utils.ts';
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		size = 'default',
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		size?: 'default' | 'sm';
		children?: Snippet;
	} = $props();
</script>

<UiCard bind:ref {size} class={cn('border shadow-sm ring-0', className)} {...restProps}>
	{@render children?.()}
</UiCard>
