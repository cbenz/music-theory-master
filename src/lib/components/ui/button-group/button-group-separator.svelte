<script lang="ts">
	import { cn } from '#lib/utils.ts';
	import { Separator as SeparatorPrimitive } from 'bits-ui';
	import { Separator } from '#lib/components/ui/separator/index.ts';

	let {
		ref = $bindable(null),
		class: className,
		orientation = 'vertical',
		...restProps
	}: SeparatorPrimitive.RootProps = $props();
</script>

<Separator
	bind:ref
	data-slot="button-group-separator"
	{orientation}
	class={cn('relative !m-0 self-stretch bg-input data-[orientation=vertical]:h-auto', className)}
	{...restProps}
/>
