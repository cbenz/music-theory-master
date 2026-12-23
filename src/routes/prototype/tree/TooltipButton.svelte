<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Tooltip from '#lib/components/ui/tooltip/index.ts';

	type ActionVariant = 'secondary' | 'outline' | 'ghost';
	type TriggerProps = { onclick?: (event: MouseEvent) => void; [key: string]: unknown };

	let {
		tooltip,
		variant = 'outline',
		class: className = '',
		ariaLabel,
		disabled = false,
		onclick,
		children
	}: {
		tooltip: string;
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

<Tooltip.Root>
	<Tooltip.Trigger>
		{#snippet child({ props })}
			<Button
				{...props as TriggerProps}
				{variant}
				class={className}
				aria-label={ariaLabel}
				{disabled}
				onclick={(event: MouseEvent) => handleClick(event, props as TriggerProps)}
			>
				{@render children()}
			</Button>
		{/snippet}
	</Tooltip.Trigger>
	<Tooltip.Content>{tooltip}</Tooltip.Content>
</Tooltip.Root>
