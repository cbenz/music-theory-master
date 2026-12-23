<script lang="ts">
	import { Progress as ProgressPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils.ts';

	// shadcn-svelte style Progress built on bits-ui, kept local to the prototype route.
	let {
		value = 0,
		max = 100,
		class: className,
		'aria-label': ariaLabel = 'Progression'
	}: { value?: number; max?: number; class?: string; 'aria-label'?: string } = $props();

	const percent = $derived(max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0);
</script>

<ProgressPrimitive.Root
	{value}
	{max}
	aria-label={ariaLabel}
	class={cn('relative h-2 w-full overflow-hidden rounded-full bg-primary/15', className)}
>
	<div
		class="h-full w-full flex-1 rounded-full bg-primary transition-transform duration-300"
		style:transform={`translateX(-${100 - percent}%)`}
	></div>
</ProgressPrimitive.Root>
