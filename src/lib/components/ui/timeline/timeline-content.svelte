<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.ts';

	let { class: className, children }: { class?: string; children: Snippet } = $props();
</script>

<div class={cn('mt-0.5 ml-4 flex flex-1 flex-col gap-1', className)}>
	{@render children()}
</div>
