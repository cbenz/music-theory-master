<script lang="ts">
	import { Music } from '@lucide/svelte';

	let { class: className = 'h-8 w-8' }: { class?: string } = $props();
</script>

<span
	class={[
		'inline-flex shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground',
		className
	]}
	aria-hidden="true"
	data-testid="brand-icon"
>
	<Music class="h-[60%] w-[60%]" />
</span>
