<script lang="ts">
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
				aria-label={m.v2_status_menu_label()}
				data-testid={`status-menu-${topicId}`}
				onclick={(event: MouseEvent) => {
					event.stopPropagation();
					(props as { onclick?: (event: MouseEvent) => void }).onclick?.(event);
				}}
			>
				<span aria-hidden="true">⋯</span>
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content side="bottom" align="end" sideOffset={4}>
		<DropdownMenu.Item
			disabled={!canMarkDone}
			onSelect={() => void setStatus('done')}
			data-testid={`status-done-${topicId}`}
		>
			{m.v2_status_done()}
		</DropdownMenu.Item>
		<DropdownMenu.Item onSelect={() => void setStatus('in-progress')}>
			{m.v2_status_in_progress()}
		</DropdownMenu.Item>
		<DropdownMenu.Item onSelect={() => void setStatus('not-started')}>
			{m.v2_status_todo()}
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
