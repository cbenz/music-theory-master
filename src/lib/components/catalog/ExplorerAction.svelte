<script lang="ts">
	import { ChevronDown } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import TreeAction from './TreeAction.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';
	import type { Explore } from '#lib/domain/index.ts';
	import { exploreLabel } from '#lib/i18n/labels.ts';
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
		title={exploreLabel(explorers[0])}
		description={m.explore_description()}
		ariaLabel={`${m.activity_kind_explore()} · ${exploreLabel(explorers[0])}`}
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
					<ChevronDown class="h-3.5 w-3.5" aria-hidden="true" />
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content side="bottom" align="end" sideOffset={6}>
			{#each explorers as explorer (explorer.id)}
				<DropdownMenu.Item
					onSelect={() => openExplorer(explorer)}
					data-testid={`explorer-option-${explorer.id}`}
				>
					{exploreLabel(explorer)}
				</DropdownMenu.Item>
			{/each}
		</DropdownMenu.Content>
	</DropdownMenu.Root>
{/if}
