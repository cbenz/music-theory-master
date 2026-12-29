<script lang="ts">
	/* eslint-disable @typescript-eslint/no-unsafe-assignment */
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.ts';

	let {
		class: className,
		value = $bindable<number | string | undefined>(undefined),
		min,
		max,
		step,
		...restProps
	}: HTMLInputAttributes & { class?: string } = $props();
</script>

<input
	type="range"
	bind:value
	{min}
	{max}
	{step}
	data-slot="slider"
	class={cn('h-2 w-full cursor-default accent-primary', className)}
	{...restProps}
/>
