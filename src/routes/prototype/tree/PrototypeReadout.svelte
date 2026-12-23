<script lang="ts">
	let {
		lastAction,
		filters,
		class: className = ''
	}: {
		lastAction: string;
		filters: string;
		class?: string;
	} = $props();
</script>

<p
	role="status"
	class={[
		'inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-md border border-dashed border-amber-600/60 bg-amber-500/10 px-2 py-1 text-[0.7rem] text-foreground',
		className
	]}
>
	<span
		class="rounded-sm bg-amber-500/20 px-1.5 py-0.5 font-mono text-[0.6rem] font-semibold tracking-wide text-amber-900 uppercase dark:text-amber-200"
	>
		Scaffold prototype
	</span>
	<span>
		Dernière action simulée :
		<span class="font-semibold">{lastAction}</span>
	</span>
	<span class="opacity-50" aria-hidden="true">·</span>
	<span>
		Filtres de couches :
		<span class="font-semibold">{filters}</span>
	</span>
</p>
