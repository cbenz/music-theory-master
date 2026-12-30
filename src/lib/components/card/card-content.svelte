<script lang="ts">
	import UiCardContent from '#lib/components/ui/card/card-content.svelte';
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

<UiCardContent bind:ref class={cn('px-4 pb-4', className)} {...restProps}>
	{@render children?.()}
</UiCardContent>
