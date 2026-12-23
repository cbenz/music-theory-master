<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.ts';

	let { class: className, children }: { class?: string; children: Snippet } = $props();
</script>

<p class={cn('text-sm leading-none font-semibold tracking-tight', className)}>
	{@render children()}
</p>
