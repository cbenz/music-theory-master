<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.ts';

	let {
		class: className,
		children,
		...restProps
	}: HTMLAnchorAttributes & { class?: string; children?: Snippet } = $props();
</script>

<a
	data-slot="breadcrumb-link"
	class={cn('no-underline transition-colors hover:text-foreground', className)}
	{...restProps}
>
	{@render children?.()}
</a>
