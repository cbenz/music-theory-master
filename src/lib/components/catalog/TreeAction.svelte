<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { buttonVariants } from '#lib/components/button-variants.ts';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import { cn } from '#lib/utils.ts';

	type ActionVariant = 'secondary' | 'outline' | 'ghost';
	type TriggerProps = {
		onclick?: (event: MouseEvent) => void;
		[key: string]: unknown;
	};

	let {
		title,
		description,
		variant = 'outline',
		class: className = '',
		ariaLabel,
		href,
		disabled = false,
		onclick,
		testId,
		children
	}: {
		title: string;
		description: string;
		variant?: ActionVariant;
		class?: string;
		ariaLabel?: string;
		href?: string;
		disabled?: boolean;
		onclick?: (event: MouseEvent) => void;
		testId?: string;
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
			{#if href}
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					{...props as TriggerProps}
					data-slot="button"
					href={disabled ? undefined : href}
					class={cn(
						buttonVariants({ variant, size: 'sm' }),
						'h-7 cursor-pointer px-2.5 text-xs no-underline',
						className
					)}
					aria-label={ariaLabel}
					aria-disabled={disabled}
					role={disabled ? 'link' : undefined}
					tabindex={disabled ? -1 : undefined}
					data-testid={testId}
					onclick={(event: MouseEvent) => handleClick(event, props as TriggerProps)}
				>
					{@render children()}
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{:else}
				<Button
					{...props as TriggerProps}
					{variant}
					size="sm"
					class={cn('h-7 cursor-default px-2.5 text-xs', className)}
					aria-label={ariaLabel}
					data-testid={testId}
					{disabled}
					onclick={(event: MouseEvent) => handleClick(event, props as TriggerProps)}
				>
					{@render children()}
				</Button>
			{/if}
		{/snippet}
	</Popover.Trigger>
	<Popover.Content side="top" align="center" sideOffset={8} collisionPadding={8}>
		<div class="flex flex-col gap-1.5">
			<h3 class="text-sm font-semibold tracking-tight">{title}</h3>
			<p class="text-xs leading-relaxed text-muted-foreground">{description}</p>
		</div>
	</Popover.Content>
</Popover.Root>
