<script lang="ts">
	import { Popover as PopoverPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils.ts';
	import PopoverPortal from './popover-portal.svelte';

	let {
		ref = $bindable(null),
		class: className,
		sideOffset = 4,
		align = 'center',
		collisionPadding = 8,
		portalProps,
		...restProps
	}: PopoverPrimitive.ContentProps & {
		class?: string;
		portalProps?: PopoverPrimitive.PortalProps;
	} = $props();
</script>

<PopoverPortal {...portalProps}>
	<PopoverPrimitive.Content
		bind:ref
		data-slot="popover-content"
		{sideOffset}
		{align}
		{collisionPadding}
		class={cn(
			'z-50 w-72 max-w-[min(20rem,calc(100vw-2rem))] rounded-lg border bg-popover p-4 text-popover-foreground shadow-md outline-hidden',
			className
		)}
		{...restProps}
	/>
</PopoverPortal>
