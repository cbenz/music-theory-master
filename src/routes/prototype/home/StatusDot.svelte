<script lang="ts">
	import { statusLabels, type Status } from './mock-data.ts';

	let { status, class: className = '' }: { status: Status; class?: string } = $props();

	function dotClass(value: Status): string {
		if (value === 'done') return 'bg-emerald-600';
		if (value === 'in-progress') return 'bg-amber-500';
		return 'bg-muted-foreground/35';
	}
</script>

<span
	role="img"
	aria-label={statusLabels[status]}
	title={statusLabels[status]}
	class={['inline-block h-2 w-2 shrink-0 rounded-full', dotClass(status), className]}
></span>
