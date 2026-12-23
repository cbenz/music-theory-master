<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Popover from '#lib/components/ui/popover/index.ts';

	type ActionVariant = 'secondary' | 'outline' | 'ghost';
	type TriggerProps = { onclick?: (event: MouseEvent) => void; [key: string]: unknown };

	let {
		title,
		description,
		variant = 'outline',
		class: className = '',
		ariaLabel,
		disabled = false,
		onclick,
		children
	}: {
		title: string;
		description: string;
		variant?: ActionVariant;
		class?: string;
		ariaLabel?: string;
		disabled?: boolean;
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
				{disabled}
				onclick={(event: MouseEvent) => handleClick(event, props as TriggerProps)}
			>
				{@render children()}
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content side="top" align="center" sideOffset={8} collisionPadding={8}>
		<Popover.Header>
			<Popover.Title>{title}</Popover.Title>
			<Popover.Description>{description}</Popover.Description>
		</Popover.Header>
	</Popover.Content>
</Popover.Root>
