<script lang="ts">
	import { ChevronRight } from '@lucide/svelte';
	import * as Card from '#lib/components/ui/card/index.ts';
	import type { Snippet } from 'svelte';

	let {
		id,
		title,
		expanded,
		onToggle,
		actions,
		children
	}: {
		id: string;
		title: string;
		expanded: boolean;
		onToggle: () => void;
		actions?: Snippet;
		children?: Snippet;
	} = $props();
</script>

<Card.Root class="flex flex-col" data-testid={id} data-expanded={expanded ? 'true' : 'false'}>
	<Card.Header class="flex-row flex-wrap items-center gap-2 space-y-0 px-4 py-3">
		<div class="flex min-w-0 flex-1 items-center gap-2">
			<button
				type="button"
				class="inline-flex h-7 w-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted"
				aria-expanded={expanded}
				aria-label={title}
				data-testid={`${id}-toggle`}
				onclick={onToggle}
			>
				<ChevronRight
					class={[
						'h-4 w-4 text-muted-foreground transition-transform duration-200',
						expanded ? 'rotate-90' : ''
					]}
					aria-hidden="true"
				/>
			</button>
			<h2 class="min-w-0 text-lg leading-snug font-semibold break-words">{title}</h2>
		</div>
		{#if actions}
			<div class="flex flex-wrap items-center gap-1.5">{@render actions()}</div>
		{/if}
	</Card.Header>
	<div
		class={[
			'grid transition-[grid-template-rows] duration-200 ease-out',
			expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
		]}
		aria-hidden={!expanded}
		inert={!expanded}
	>
		<div class="overflow-hidden">
			<div class="flex flex-col gap-4 px-4 pb-4">
				{@render children?.()}
			</div>
		</div>
	</div>
</Card.Root>
