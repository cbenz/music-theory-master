<script lang="ts">
	import type { ProgressStatus } from '#lib/domain/index.ts';
	import { v2StatusLabel } from '#lib/i18n/labels.ts';

	let {
		status,
		class: className = ''
	}: {
		status: ProgressStatus;
		class?: string;
	} = $props();

	const dotClass = $derived(
		status === 'done'
			? 'bg-emerald-600'
			: status === 'in-progress'
				? 'bg-amber-500'
				: 'bg-muted-foreground/35'
	);
	const label = $derived(v2StatusLabel(status));
</script>

<span
	role="img"
	aria-label={label}
	title={label}
	data-testid="topic-status-dot"
	data-status={status}
	class={['inline-block h-2 w-2 shrink-0 rounded-full', dotClass, className]}
></span>
