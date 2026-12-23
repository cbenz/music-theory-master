<script lang="ts">
	import { QUANTIZATIONS, type QuantizationId } from './rhythm.ts';

	let {
		value,
		onchange,
		label
	}: {
		value: QuantizationId;
		onchange: (quantization: QuantizationId) => void;
		label: string;
	} = $props();

	function handleChange(event: Event): void {
		onchange((event.currentTarget as HTMLSelectElement).value as QuantizationId);
	}
</script>

<label class="inline-flex min-w-0 items-center">
	<span class="sr-only">{label}</span>
	<select
		class="h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
		{value}
		onchange={handleChange}
		aria-label={label}
	>
		{#each QUANTIZATIONS as quantization (quantization.id)}
			<option value={quantization.id}>{quantization.label}</option>
		{/each}
	</select>
</label>
