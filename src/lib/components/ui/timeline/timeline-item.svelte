<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.ts';

	let { class: className, children }: { class?: string; children: Snippet } = $props();
</script>

<li class={cn('group relative flex items-start pb-8 last:pb-0', className)}>
	{@render children()}
</li>
