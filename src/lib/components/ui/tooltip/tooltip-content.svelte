<script lang="ts">
	import { Tooltip as TooltipPrimitive } from 'bits-ui';
	import type { ComponentProps, Snippet } from 'svelte';
	import { cn } from '#lib/utils.ts';
	import TooltipPortal from './tooltip-portal.svelte';

	let {
		ref = $bindable(null),
		class: className,
		sideOffset = 6,
		side = 'top',
		collisionPadding = 8,
		children,
		arrowClasses,
		portalProps,
		...restProps
	}: TooltipPrimitive.ContentProps & {
		arrowClasses?: string;
		portalProps?: ComponentProps<typeof TooltipPortal>;
		children?: Snippet;
	} = $props();
</script>

<TooltipPortal {...portalProps}>
	<TooltipPrimitive.Content
		bind:ref
		data-slot="tooltip-content"
		{sideOffset}
		{side}
		{collisionPadding}
		class={cn(
			'z-50 w-fit max-w-[min(18rem,calc(100vw-2rem))] rounded-md bg-foreground px-2.5 py-1.5 text-xs leading-snug break-words whitespace-normal text-background shadow-md',
			className
		)}
		{...restProps}
	>
		{@render children?.()}
		<TooltipPrimitive.Arrow>
			{#snippet child({ props })}
				<div {...props}>
					<div
						class={cn(
							'z-50 translate-y-[calc(-50%_-_2px)] bg-foreground fill-foreground',
							arrowClasses
						)}
						data-side={props['data-side']}
					></div>
				</div>
			{/snippet}
		</TooltipPrimitive.Arrow>
	</TooltipPrimitive.Content>
</TooltipPortal>
