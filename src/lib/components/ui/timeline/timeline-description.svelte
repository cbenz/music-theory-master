<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.ts';

	let { class: className, children }: { class?: string; children: Snippet } = $props();
</script>

<p class={cn('mt-1 text-sm text-muted-foreground', className)}>
	{@render children()}
</p>
