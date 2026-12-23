<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.ts';

	let { class: className, children }: { class?: string; children: Snippet } = $props();
</script>

<p class={cn('mb-0.5 text-xs text-muted-foreground', className)}>
	{@render children()}
</p>
