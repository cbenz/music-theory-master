<script lang="ts">
	import { ChevronRight } from '@lucide/svelte';
	import * as Card from '#lib/components/card/index.ts';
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

<Card.Root data-testid={id} data-expanded={expanded ? 'true' : 'false'}>
	<div class={expanded ? 'flex flex-col gap-(--card-spacing)' : 'flex flex-col'}>
		<Card.Header class="flex-row flex-wrap items-center gap-2">
			<div class="flex min-w-0 flex-1 items-center gap-2">
				<h2 class="min-w-0 text-lg leading-snug font-semibold">
					<button
						type="button"
						class="flex min-w-0 items-center gap-2 rounded text-left"
						aria-expanded={expanded}
						data-testid={`${id}-toggle`}
						onclick={onToggle}
					>
						<ChevronRight
							class={[
								'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200',
								expanded ? 'rotate-90' : ''
							]}
							aria-hidden="true"
						/>
						<span class="min-w-0 break-words">{title}</span>
					</button>
				</h2>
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
				<Card.Content class="flex flex-col gap-4">
					{@render children?.()}
				</Card.Content>
			</div>
		</div>
	</div>
</Card.Root>
