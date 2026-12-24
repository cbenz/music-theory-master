<script lang="ts">
	import { cn } from '#lib/utils.ts';
	import type { Snippet } from 'svelte';

	let { class: className, children }: { class?: string; children: Snippet } = $props();
</script>

<h3
	class={cn('text-sm leading-none font-semibold tracking-tight', className)}
	data-slot="timeline-title"
>
	{@render children()}
</h3>
