<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';

	let {
		href,
		label,
		testId = 'page-back'
	}: {
		href: string;
		label: string;
		testId?: string;
	} = $props();
</script>

<Button {href} variant="ghost" size="sm" class="w-fit no-underline" data-testid={testId}>
	← {label}
</Button>
