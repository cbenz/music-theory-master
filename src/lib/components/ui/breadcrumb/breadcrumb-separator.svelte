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

<li
	data-slot="breadcrumb-separator"
	role="presentation"
	aria-hidden="true"
	class={cn('text-muted-foreground/60', className)}
	{...restProps}
>
	{#if children}
		{@render children()}
	{:else}
		<span aria-hidden="true">›</span>
	{/if}
</li>
