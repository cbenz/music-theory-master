<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Popover } from 'bits-ui';
	import { Button } from '#lib/components/ui/button/index.ts';

	type TriggerProps = { onclick?: (event: MouseEvent) => void; [key: string]: unknown };

	let {
		title,
		description,
		variant = 'outline',
		class: className = '',
		ariaLabel,
		onclick,
		children
	}: {
		title: string;
		description: string;
		variant?: 'default' | 'secondary' | 'outline' | 'ghost';
		class?: string;
		ariaLabel?: string;
		onclick?: (event: MouseEvent) => void;
		children: Snippet;
	} = $props();

	function handleClick(event: MouseEvent, triggerProps: TriggerProps) {
		triggerProps.onclick?.(event);
		onclick?.(event);
	}
</script>

<Popover.Root>
	<Popover.Trigger openOnHover openDelay={150} closeDelay={80}>
		{#snippet child({ props })}
			<Button
				{...props as TriggerProps}
				{variant}
				size="sm"
				class={className}
				aria-label={ariaLabel}
				onclick={(event: MouseEvent) => handleClick(event, props)}
			>
				{@render children()}
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Portal>
		<Popover.Content
			side="top"
			align="center"
			sideOffset={8}
			collisionPadding={8}
			class="z-50 w-72 max-w-[min(20rem,calc(100vw-2rem))] rounded-lg border bg-popover p-4 text-popover-foreground shadow-md outline-hidden"
		>
			<div class="flex flex-col gap-1">
				<div class="text-sm leading-snug font-semibold">{title}</div>
				<div class="text-xs leading-relaxed break-words whitespace-normal text-muted-foreground">
					{description}
				</div>
			</div>
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>
