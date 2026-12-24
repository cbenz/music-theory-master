<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import TreeAction from './TreeAction.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';
	import type { Explore } from '#lib/domain/index.ts';
	import { v2ExploreLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		explorers,
		testId
	}: {
		explorers: Explore[];
		testId?: string;
	} = $props();

	function openExplorer(explore: Explore) {
		void goto(resolve('/explore/[activityId]', { activityId: explore.id }));
	}
</script>

{#if explorers.length === 1}
	<TreeAction
		title={v2ExploreLabel(explorers[0])}
		description={m.v2_explore_description()}
		ariaLabel={`${m.activity_kind_explore()} · ${v2ExploreLabel(explorers[0])}`}
		href={resolve('/explore/[activityId]', { activityId: explorers[0].id })}
		{testId}
		onclick={(event: MouseEvent) => event.stopPropagation()}
	>
		{m.activity_kind_explore()}
	</TreeAction>
{:else if explorers.length > 1}
	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					variant="outline"
					size="sm"
					class="h-7 cursor-default px-2.5 text-xs"
					aria-label={m.activity_kind_explore()}
					data-testid={testId}
					onclick={(event: MouseEvent) => {
						event.stopPropagation();
						(props as { onclick?: (event: MouseEvent) => void }).onclick?.(event);
					}}
				>
					{m.activity_kind_explore()}
					<span class="text-[0.6rem]" aria-hidden="true">▾</span>
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content side="bottom" align="end" sideOffset={6}>
			{#each explorers as explorer (explorer.id)}
				<DropdownMenu.Item
					onSelect={() => openExplorer(explorer)}
					data-testid={`explorer-option-${explorer.id}`}
				>
					{v2ExploreLabel(explorer)}
				</DropdownMenu.Item>
			{/each}
		</DropdownMenu.Content>
	</DropdownMenu.Root>
{/if}
