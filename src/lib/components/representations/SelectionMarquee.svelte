<script lang="ts">
	import type { MarqueeBox } from './selection';

	let { box, testId }: { box: MarqueeBox; testId: string } = $props();
</script>

<div
	class="pointer-events-none absolute z-50 border border-dashed border-primary"
	style={`left: ${box.left}px; top: ${box.top}px; width: ${box.width}px; height: ${box.height}px;`}
	data-testid={testId}
	aria-hidden="true"
></div>
