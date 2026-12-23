<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.ts';

	let { class: className, children }: { class?: string; children: Snippet } = $props();
</script>

<ol
	class={cn(
		'relative flex flex-col before:absolute before:top-0 before:bottom-0 before:left-[11.5px] before:w-px before:bg-border',
		className
	)}
>
	{@render children()}
</ol>
