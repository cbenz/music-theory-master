<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLOlAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.ts';

	let {
		class: className,
		children,
		...restProps
	}: HTMLOlAttributes & { class?: string; children?: Snippet } = $props();
</script>

<ol
	data-slot="breadcrumb-list"
	class={cn('flex flex-wrap items-center gap-1.5 wrap-break-word sm:gap-2', className)}
	{...restProps}
>
	{@render children?.()}
</ol>
