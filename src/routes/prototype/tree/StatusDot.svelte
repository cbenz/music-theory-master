<script lang="ts">
	import { statusDotClass, statusLabels, type Status } from './mock-data.ts';

	let { status, class: className = '' }: { status: Status; class?: string } = $props();
</script>

<span
	role="img"
	aria-label={statusLabels[status]}
	title={statusLabels[status]}
	class={['inline-block h-2 w-2 shrink-0 rounded-full', statusDotClass(status), className]}
></span>
