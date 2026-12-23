<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { Surface } from './variants.ts';

	let {
		value,
		onChange
	}: {
		value: Surface;
		onChange: (next: Surface) => void;
	} = $props();
</script>

<div
	class="inline-flex items-center rounded-lg border bg-card p-0.5"
	role="group"
	aria-label="Choisir la vue"
>
	<Button
		variant={value === 'path' ? 'default' : 'ghost'}
		size="sm"
		class="h-7 px-2.5 text-xs"
		aria-pressed={value === 'path'}
		onclick={() => onChange('path')}
	>
		Parcours
	</Button>
	<Button
		variant={value === 'tree' ? 'default' : 'ghost'}
		size="sm"
		class="h-7 px-2.5 text-xs"
		aria-pressed={value === 'tree'}
		onclick={() => onChange('tree')}
	>
		Arbre des sujets
	</Button>
</div>
