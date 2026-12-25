<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLLiAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.ts';

	let {
		class: className,
		children,
		...restProps
	}: HTMLLiAttributes & { class?: string; children?: Snippet } = $props();
</script>

<li data-slot="breadcrumb-item" class={cn('inline-flex items-center', className)} {...restProps}>
	{@render children?.()}
</li>
