<script lang="ts">
	/* eslint-disable @typescript-eslint/no-unsafe-assignment */
	import type { Snippet } from 'svelte';
	import type { HTMLSelectAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.ts';

	let {
		class: className,
		value = $bindable<string | number | undefined>(undefined),
		children,
		...restProps
	}: HTMLSelectAttributes & { class?: string; children?: Snippet } = $props();
</script>

<select
	bind:value
	data-slot="native-select"
	class={cn(
		'flex h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 py-1 text-sm text-foreground shadow-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</select>
