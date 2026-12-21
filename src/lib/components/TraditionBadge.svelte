<script lang="ts">
	import { traditionLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let { tradition, class: className = '' }: { tradition: string; class?: string } = $props();
</script>

<span
	class={[
		'inline-flex items-center gap-1 rounded-full border border-dashed bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground',
		className
	]}
	data-tradition={tradition}
>
	<span class="text-muted-foreground/80">{m.tradition_label()}:</span>
	{traditionLabel(tradition)}
</span>
