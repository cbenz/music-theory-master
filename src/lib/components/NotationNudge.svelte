<script lang="ts">
	import { resolve } from '$app/paths';
	import { NOTE_READING_TOPIC_ID } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let { visible }: { visible: boolean } = $props();
</script>

{#if visible}
	<aside
		role="note"
		class="flex flex-col gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:text-amber-200"
		data-testid="notation-nudge"
	>
		<p>{m.notation_nudge_message()}</p>
		<a
			href={resolve('/tutorials/[activityId]', { activityId: NOTE_READING_TOPIC_ID })}
			class="shrink-0 font-medium underline underline-offset-2"
			data-testid="notation-nudge-link"
		>
			{m.notation_nudge_link()}
		</a>
	</aside>
{/if}
