<script lang="ts">
	import { cn } from '#lib/utils.ts';
	import type { Snippet } from 'svelte';

	let { class: className, children }: { class?: string; children: Snippet } = $props();
</script>

<p class={cn('mb-0.5 text-xs text-muted-foreground', className)} data-slot="timeline-date">
	{@render children()}
</p>
