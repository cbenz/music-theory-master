<script lang="ts">
	let {
		checked,
		onChange
	}: {
		checked: boolean;
		onChange: (next: boolean) => void;
	} = $props();
</script>

<button
	type="button"
	role="switch"
	aria-checked={checked}
	title="Lecture en boucle, avec une pause de 0,3 s entre chaque"
	class={[
		'inline-flex h-8 items-center gap-2 rounded-md border px-2.5 text-xs font-medium transition-colors',
		checked ? 'border-primary bg-primary/10' : 'bg-card hover:bg-accent'
	]}
	onclick={() => onChange(!checked)}
>
	<span
		class={[
			'relative inline-flex h-4 w-7 items-center rounded-full transition-colors',
			checked ? 'bg-primary' : 'bg-muted'
		]}
	>
		<span
			class={[
				'absolute h-3 w-3 rounded-full bg-card shadow-sm transition-transform',
				checked ? 'translate-x-3.5' : 'translate-x-0.5'
			]}
		></span>
	</span>
	Boucle
</button>
