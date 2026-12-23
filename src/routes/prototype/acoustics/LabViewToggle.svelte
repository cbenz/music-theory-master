<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { LabView } from './types.ts';

	let { view, onView }: { view: LabView; onView: (view: LabView) => void } = $props();

	const options: Array<{ value: LabView; label: string }> = [
		{ value: 'waveform', label: 'Forme d’onde' },
		{ value: 'spectrum', label: 'Spectre' },
		{ value: 'spectrogram', label: 'Spectrogramme' }
	];
</script>

<div
	class="inline-flex rounded-lg border bg-card p-0.5"
	role="group"
	aria-label="Vue du laboratoire"
>
	{#each options as option (option.value)}
		<Button
			variant={view === option.value ? 'default' : 'ghost'}
			size="sm"
			class="h-7 px-2.5 text-xs"
			aria-pressed={view === option.value}
			onclick={() => onView(option.value)}
		>
			{option.label}
		</Button>
	{/each}
</div>
