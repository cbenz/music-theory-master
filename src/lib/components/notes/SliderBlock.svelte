<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		testId,
		header,
		slider,
		footer
	}: {
		testId?: string;
		header?: Snippet;
		slider?: Snippet;
		footer?: Snippet;
	} = $props();
</script>

<div
	class="flex flex-col gap-4 rounded-lg border bg-secondary/30 p-4"
	data-testid={testId}
	data-slider-block="true"
>
	{@render header?.()}
	{@render slider?.()}
	{@render footer?.()}
</div>
