<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.ts';

	let {
		class: className,
		children,
		...restProps
	}: HTMLAttributes<HTMLDivElement> & { class?: string; children?: Snippet } = $props();
</script>

<div
	data-slot="popover-description"
	class={cn(
		'text-xs leading-relaxed break-words whitespace-normal text-muted-foreground',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>
