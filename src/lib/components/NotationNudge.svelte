<script lang="ts">
	import { resolve } from '$app/paths';
	import { STAFF_READING_TOPIC_ID } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import HelpPopover from './HelpPopover.svelte';

	let { visible }: { visible: boolean } = $props();
</script>

{#if visible}
	<div class="flex justify-end" data-testid="notation-nudge">
		<HelpPopover label={m.notation_nudge_label()} testId="notation-nudge">
			<div class="flex flex-col gap-2">
				<p>{m.notation_nudge_message()}</p>
				<a
					href={resolve('/topics/[topicId]/tutorial', { topicId: STAFF_READING_TOPIC_ID })}
					class="font-medium text-foreground underline underline-offset-2"
					data-testid="notation-nudge-link"
				>
					{m.notation_nudge_link()}
				</a>
			</div>
		</HelpPopover>
	</div>
{/if}
