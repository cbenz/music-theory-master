<script lang="ts">
	import UiCardHeader from '#lib/components/ui/card/card-header.svelte';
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

<UiCardHeader bind:ref class={cn('px-4 py-3', className)} {...restProps}>
	{@render children?.()}
</UiCardHeader>
