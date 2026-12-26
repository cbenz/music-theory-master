<script lang="ts">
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
	<svg
		xmlns="http://www.w3.org/2000/svg"
		width="16"
		height="16"
		viewBox="0 0 24 24"
		fill={active ? 'currentColor' : 'none'}
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		<path
			d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.61-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"
		/>
	</svg>
</button>
