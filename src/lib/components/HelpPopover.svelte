<script lang="ts">
	import { CircleHelp } from '@lucide/svelte';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import type { Snippet } from 'svelte';

	let {
		label,
		title,
		testId = 'help-popover',
		triggerTestId,
		contentTestId,
		open,
		onOpenChange,
		side = 'bottom',
		align = 'start',
		contentClass = 'w-80 max-w-[calc(100vw-2rem)]',
		children
	}: {
		label: string;
		title?: string;
		testId?: string;
		triggerTestId?: string;
		contentTestId?: string;
		open?: boolean;
		onOpenChange?: (open: boolean) => void;
		side?: 'top' | 'right' | 'bottom' | 'left';
		align?: 'start' | 'center' | 'end';
		contentClass?: string;
		children?: Snippet;
	} = $props();
</script>

<Popover.Root {...open !== undefined ? { open } : {}} {...onOpenChange ? { onOpenChange } : {}}>
	<Popover.Trigger
		class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border bg-background text-xs font-bold text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
		aria-label={label}
		data-testid={triggerTestId ?? `${testId}-trigger`}
	>
		<CircleHelp class="h-4 w-4" aria-hidden="true" />
	</Popover.Trigger>
	<Popover.Content
		{align}
		{side}
		class={['p-3', contentClass]}
		data-testid={contentTestId ?? `${testId}-content`}
	>
		<div class="flex flex-col gap-2">
			{#if title}
				<p class="text-sm font-semibold">{title}</p>
			{/if}
			<div class="text-sm leading-relaxed text-muted-foreground">
				{@render children?.()}
			</div>
		</div>
	</Popover.Content>
</Popover.Root>
