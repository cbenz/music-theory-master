<script lang="ts">
	import { Popover } from 'bits-ui';
	import { statusLabels, type Status, type Topic } from './mock-data.ts';
	import type { PrototypeState } from './state.svelte.ts';

	let {
		topic,
		status,
		state: proto
	}: {
		topic: Topic;
		status: Status;
		state: PrototypeState;
	} = $props();

	let open = $state(false);
	const options: Status[] = ['done', 'in-progress', 'not-started'];

	function selectStatus(next: Status) {
		proto.setTutorialStatus(topic.id, next);
		open = false;
	}
</script>

<Popover.Root bind:open>
	<Popover.Trigger>
		{#snippet child({ props })}
			<button
				{...props}
				type="button"
				class="inline-flex h-7 w-7 items-center justify-center rounded-md border border-input bg-card text-sm font-semibold text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
				aria-label={`Changer le statut du tutoriel « ${topic.title} »`}
				title="Changer le statut du tutoriel"
			>
				<span aria-hidden="true">⋯</span>
			</button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Portal>
		<Popover.Content
			side="bottom"
			align="end"
			sideOffset={6}
			collisionPadding={8}
			class="z-50 w-52 rounded-lg border bg-popover p-1 text-popover-foreground shadow-md outline-hidden"
		>
			<p
				class="px-2 py-1.5 text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase"
			>
				Statut du tutoriel
			</p>
			{#each options as option (option)}
				<button
					type="button"
					class={[
						'flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-xs transition-colors hover:bg-accent hover:text-accent-foreground',
						option === status ? 'font-semibold text-foreground' : ''
					]}
					onclick={() => selectStatus(option)}
				>
					<span>{statusLabels[option]}</span>
					{#if option === status}
						<span aria-hidden="true">✓</span>
					{/if}
				</button>
			{/each}
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>
