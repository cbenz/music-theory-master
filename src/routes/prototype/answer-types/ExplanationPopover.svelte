<script lang="ts">
	import { Popover } from 'bits-ui';

	let {
		id,
		explanation,
		open = false,
		onopenchange
	}: {
		id: string;
		explanation: string;
		open?: boolean;
		onopenchange: (open: boolean) => void;
	} = $props();
</script>

<Popover.Root {open} onOpenChange={(next) => onopenchange(next)}>
	<Popover.Trigger
		class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border bg-card text-xs font-bold text-muted-foreground shadow-sm hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[state=open]:border-primary data-[state=open]:text-foreground"
		aria-label="Afficher l’explication"
		data-testid={`explain-${id}`}
	>
		?
	</Popover.Trigger>
	<Popover.Portal>
		<Popover.Content
			side="top"
			align="end"
			sideOffset={8}
			collisionPadding={12}
			class="z-[70] w-64 max-w-[calc(100vw-1.5rem)] rounded-lg border bg-popover p-3 text-sm leading-relaxed text-popover-foreground shadow-lg outline-none"
			data-testid={`explanation-popover-${id}`}
		>
			<p>{explanation}</p>
			<Popover.Arrow class="fill-popover" />
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>
