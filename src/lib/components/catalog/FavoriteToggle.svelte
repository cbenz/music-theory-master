<script lang="ts">
	import { Star } from '@lucide/svelte';

	let {
		active,
		label,
		testId,
		onToggle,
		class: className = ''
	}: {
		active: boolean;
		label: string;
		testId?: string;
		onToggle: () => void;
		class?: string;
	} = $props();
</script>

<button
	type="button"
	aria-pressed={active}
	aria-label={label}
	title={label}
	data-testid={testId}
	data-favorite={active ? 'true' : 'false'}
	class={[
		'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border bg-background shadow-xs transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
		active ? 'border-primary/40 text-primary' : 'text-muted-foreground',
		className
	].join(' ')}
	onclick={(event) => {
		event.stopPropagation();
		onToggle();
	}}
>
	<Star class="h-4 w-4" fill={active ? 'currentColor' : 'none'} aria-hidden="true" />
</button>
