<script lang="ts">
	import { Ellipsis } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';
	import type { ProgressStatus } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	let {
		topicId,
		canMarkDone
	}: {
		topicId: string;
		canMarkDone: boolean;
	} = $props();

	async function setStatus(status: ProgressStatus) {
		await userDataStore.setTopicStatus(topicId, status);
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button
				{...props}
				variant="ghost"
				size="icon-sm"
				class="h-7 w-7 cursor-default text-muted-foreground"
				aria-label={m.status_menu_label()}
				data-testid={`status-menu-${topicId}`}
				onclick={(event: MouseEvent) => {
					event.stopPropagation();
					(props as { onclick?: (event: MouseEvent) => void }).onclick?.(event);
				}}
			>
				<Ellipsis class="h-4 w-4" aria-hidden="true" />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content side="bottom" align="end" sideOffset={4}>
		<DropdownMenu.Item
			disabled={!canMarkDone}
			onSelect={() => void setStatus('done')}
			data-testid={`status-done-${topicId}`}
		>
			{m.status_done()}
		</DropdownMenu.Item>
		<DropdownMenu.Item onSelect={() => void setStatus('in-progress')}>
			{m.status_in_progress()}
		</DropdownMenu.Item>
		<DropdownMenu.Item onSelect={() => void setStatus('not-started')}>
			{m.status_todo()}
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
