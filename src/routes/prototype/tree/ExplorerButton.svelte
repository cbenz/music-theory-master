<script lang="ts">
	import PopoverButton from './PopoverButton.svelte';
	import type { ExploreEntry } from './mock-data.ts';

	type ActionVariant = 'secondary' | 'outline' | 'ghost';

	let {
		explorers,
		variant,
		menuId,
		open,
		onToggle,
		onSelect
	}: {
		explorers: ExploreEntry[];
		variant: ActionVariant;
		menuId: string;
		open: boolean;
		onToggle: (id: string) => void;
		onSelect: (entry: ExploreEntry) => void;
	} = $props();
</script>

{#if explorers.length === 1}
	<PopoverButton
		{variant}
		class="h-7 cursor-default px-2.5 text-xs"
		title={explorers[0].label}
		description="Explorer librement ce concept, sans score ni évaluation."
		ariaLabel={`Explorer · ${explorers[0].label}`}
		onclick={(event: MouseEvent) => {
			event.stopPropagation();
			onSelect(explorers[0]);
		}}
	>
		Explorer
	</PopoverButton>
{:else if explorers.length > 1}
	<div class="relative inline-flex">
		<PopoverButton
			{variant}
			class="h-7 cursor-default px-2.5 text-xs"
			title="Explorer"
			description={`Choisir un explorer : ${explorers.map((entry) => entry.label).join(', ')}.`}
			ariaLabel="Explorer"
			onclick={(event: MouseEvent) => {
				event.stopPropagation();
				onToggle(menuId);
			}}
		>
			Explorer
			<span class="text-[0.6rem]" aria-hidden="true">▾</span>
		</PopoverButton>
		{#if open}
			<div
				role="menu"
				tabindex="-1"
				class="absolute top-full right-0 z-20 mt-1 min-w-44 rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
			>
				{#each explorers as entry (entry.id)}
					<button
						type="button"
						role="menuitem"
						class="block w-full cursor-default rounded-sm px-2 py-1.5 text-left text-xs transition-colors hover:bg-accent hover:text-accent-foreground"
						onclick={(event) => {
							event.stopPropagation();
							onSelect(entry);
						}}
					>
						{entry.label}
					</button>
				{/each}
			</div>
		{/if}
	</div>
{/if}
