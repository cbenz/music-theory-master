<script lang="ts" module>
	import { tv, type VariantProps } from 'tailwind-variants';

	// Adapted from shadcn-svelte's ButtonGroup: keeps each button's own border
	// and radius so answer buttons do not merge into a segmented control.
	export const buttonGroupVariants = tv({
		base: 'flex w-fit items-stretch',
		variants: {
			orientation: {
				horizontal: 'flex-row',
				vertical: 'flex-col'
			}
		},
		defaultVariants: {
			orientation: 'horizontal'
		}
	});

	export type ButtonGroupOrientation = VariantProps<typeof buttonGroupVariants>['orientation'];
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.ts';

	let {
		ref = $bindable(null),
		class: className,
		children,
		orientation = 'horizontal',
		...rest
	}: HTMLAttributes<HTMLDivElement> & {
		ref?: HTMLDivElement | null;
		class?: string;
		children?: Snippet;
		orientation?: ButtonGroupOrientation;
	} = $props();
</script>

<div
	bind:this={ref}
	role="group"
	data-slot="button-group"
	data-orientation={orientation}
	class={cn(buttonGroupVariants({ orientation }), className)}
	{...rest}
>
	{@render children?.()}
</div>
