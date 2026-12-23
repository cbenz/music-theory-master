<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.ts';

	let {
		class: className,
		children,
		...restProps
	}: HTMLAttributes<HTMLElement> & { class?: string; children?: Snippet } = $props();
</script>

<nav
	data-slot="breadcrumb"
	aria-label="Fil d’Ariane"
	class={cn('text-sm text-muted-foreground', className)}
	{...restProps}
>
	{@render children?.()}
</nav>
