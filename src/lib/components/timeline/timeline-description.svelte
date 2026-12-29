<script lang="ts">
	import { cn } from '#lib/utils.ts';
	import type { Snippet } from 'svelte';

	let { class: className, children }: { class?: string; children: Snippet } = $props();
</script>

<p class={cn('mt-1 text-sm text-muted-foreground', className)} data-slot="timeline-description">
	{@render children()}
</p>
