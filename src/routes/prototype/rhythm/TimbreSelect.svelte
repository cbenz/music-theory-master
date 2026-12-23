<script lang="ts">
	import { TIMBRES, type TimbreId } from './rhythm.ts';

	let {
		value,
		onchange,
		label
	}: {
		value: TimbreId;
		onchange: (timbre: TimbreId) => void;
		label: string;
	} = $props();

	function handleChange(event: Event): void {
		onchange((event.currentTarget as HTMLSelectElement).value as TimbreId);
	}
</script>

<label class="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
	<span class="sr-only">{label}</span>
	<select
		class="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
		{value}
		onchange={handleChange}
		aria-label={label}
	>
		{#each TIMBRES as timbre (timbre.id)}
			<option value={timbre.id}>{timbre.label}</option>
		{/each}
	</select>
</label>
