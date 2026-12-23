<script lang="ts">
	let {
		checked,
		onchange,
		label
	}: {
		checked: boolean;
		onchange: (checked: boolean) => void;
		label: string;
	} = $props();
</script>

<button
	type="button"
	role="switch"
	aria-checked={checked}
	aria-label={label}
	class={[
		'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none',
		checked ? 'border-foreground/50 bg-foreground' : 'border-input bg-muted'
	]}
	onclick={() => onchange(!checked)}
>
	<span
		class={[
			'inline-block h-3.5 w-3.5 rounded-full bg-background shadow transition-transform',
			checked ? 'translate-x-[1.1rem]' : 'translate-x-0.5'
		]}
	></span>
</button>
