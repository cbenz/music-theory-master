<script lang="ts">
	import type { Layer } from '#lib/domain/index.ts';
	import { layerLabel } from '#lib/i18n/labels.ts';

	let { layer, class: className = '' }: { layer: Layer; class?: string } = $props();
</script>

<span
	class={[
		'rounded-full border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground',
		className
	]}
	data-layer={layer}
>
	{layerLabel(layer)}
</span>
