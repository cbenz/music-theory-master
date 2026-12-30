<script lang="ts">
	import { ChevronRight } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import * as Card from '#lib/components/card/index.ts';
	import type { Snippet } from 'svelte';

	let {
		sectionId,
		title,
		testIdPrefix,
		expanded,
		highlighted = false,
		depth = 0,
		onToggle,
		actions,
		content
	}: {
		sectionId: string;
		title: string;
		testIdPrefix: string;
		expanded: boolean;
		highlighted?: boolean;
		depth?: number;
		onToggle: () => void;
		actions?: Snippet;
		content?: Snippet;
	} = $props();
</script>

<Card.Root
	id={`section-${sectionId}`}
	class={[
		'cursor-default',
		depth > 0 ? 'border-border/70 bg-muted/20 shadow-none' : '',
		highlighted ? 'border-amber-500/70 ring-1 ring-amber-500/40' : ''
	].join(' ')}
	data-testid={`section-card-${testIdPrefix}`}
	data-highlighted={highlighted ? 'true' : undefined}
	data-expanded={expanded ? 'true' : 'false'}
	onclick={() => {
		if (!expanded) onToggle();
	}}
>
	<div class={expanded ? 'flex flex-col gap-(--card-spacing)' : 'flex flex-col'}>
		<Card.Header class="flex-row flex-wrap items-center gap-2">
			<div class="flex min-w-0 flex-1 items-center gap-2">
				<button
					type="button"
					class="inline-flex h-7 w-6 shrink-0 cursor-default items-center justify-center rounded text-muted-foreground hover:bg-muted"
					aria-expanded={expanded}
					aria-label={title}
					data-testid={`section-toggle-${testIdPrefix}`}
					onclick={(event) => {
						event.stopPropagation();
						onToggle();
					}}
				>
					<ChevronRight
						class={[
							'h-4 w-4 text-muted-foreground transition-transform duration-200',
							expanded ? 'rotate-90' : ''
						]}
						aria-hidden="true"
					/>
				</button>
				<a
					href={resolve('/sections/[sectionId]', { sectionId })}
					class="min-w-0 text-base leading-snug font-semibold break-words text-foreground underline-offset-4 hover:underline"
					data-testid={`section-title-${testIdPrefix}`}
					onclick={(event) => event.stopPropagation()}
				>
					{title}
				</a>
			</div>
			{#if actions}
				<div
					class="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:shrink-0 sm:justify-end"
				>
					{@render actions()}
				</div>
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
				<Card.Content>
					{@render content?.()}
				</Card.Content>
			</div>
		</div>
	</div>
</Card.Root>
