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
	data-slot="popover-title"
	class={cn('text-sm leading-snug font-semibold', className)}
	{...restProps}
>
	{@render children?.()}
</div>
