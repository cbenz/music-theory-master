<script lang="ts">
	import { Popover } from 'bits-ui';

	let {
		text,
		label,
		side = 'right'
	}: {
		text: string;
		label: string;
		side?: 'top' | 'right' | 'bottom' | 'left';
	} = $props();

	let open = $state(false);
</script>

<Popover.Root bind:open>
	<Popover.Trigger
		openOnHover
		openDelay={150}
		closeDelay={100}
		class="flex h-9 w-9 shrink-0 items-center justify-center self-center rounded-full border bg-card text-xs font-semibold text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
		aria-label={label}
		data-testid="answer-explanation-button"
	>
		?
	</Popover.Trigger>
	<Popover.Portal>
		<Popover.Content
			{side}
			sideOffset={6}
			collisionPadding={8}
			class="z-50 max-w-64 rounded-lg border bg-popover px-3 py-2 text-xs leading-relaxed text-popover-foreground shadow-xl outline-none"
			data-testid="answer-explanation"
		>
			{text}
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>
