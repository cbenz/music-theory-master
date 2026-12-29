<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';

	let {
		onsets,
		blockTestId,
		targetTestIdPrefix
	}: {
		onsets: readonly number[];
		blockTestId: string;
		targetTestIdPrefix: string;
	} = $props();
</script>

<div class="flex flex-col gap-2 rounded-lg border border-dashed p-3" data-testid={blockTestId}>
	<p class="text-sm font-medium">{m.dictation_feedback_expected_onsets()}</p>
	<ol class="flex flex-wrap gap-2 text-xs">
		{#each onsets as onset, index (index)}
			<li
				class="rounded-full bg-muted px-2 py-0.5"
				data-testid={`${targetTestIdPrefix}-${index}`}
				data-onset={onset}
			>
				{m.dictation_feedback_target({ index: index + 1 })} · {onset}
			</li>
		{/each}
	</ol>
</div>
