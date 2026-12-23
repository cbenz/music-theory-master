<script lang="ts">
	type ActionButtonVariant = 'secondary' | 'outline' | 'ghost';

	let {
		lastAction,
		buttonVariant,
		onButtonVariantChange,
		class: className = ''
	}: {
		lastAction: string;
		buttonVariant: ActionButtonVariant;
		onButtonVariantChange: (variant: ActionButtonVariant) => void;
		class?: string;
	} = $props();

	const buttonVariants: ActionButtonVariant[] = ['secondary', 'outline', 'ghost'];
</script>

<div
	class={[
		'inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-dashed border-amber-600/60 bg-amber-500/10 px-2 py-1 text-[0.7rem] text-foreground',
		className
	]}
>
	<span
		class="rounded-sm bg-amber-500/20 px-1.5 py-0.5 font-mono text-[0.6rem] font-semibold tracking-wide text-amber-900 uppercase dark:text-amber-200"
	>
		Scaffold prototype
	</span>
	<p role="status">
		Dernière action simulée :
		<span class="font-semibold">{lastAction}</span>
	</p>
	<span class="opacity-50" aria-hidden="true">·</span>
	<div class="inline-flex flex-wrap items-center gap-1.5">
		<span>Variant boutons :</span>
		<div class="inline-flex overflow-hidden rounded border border-amber-600/50">
			{#each buttonVariants as option (option)}
				<button
					type="button"
					class={[
						'cursor-default border-r border-amber-600/40 px-1.5 py-0.5 font-mono text-[0.62rem] transition-colors last:border-r-0',
						buttonVariant === option
							? 'bg-amber-500/30 font-semibold text-amber-950 dark:text-amber-100'
							: 'hover:bg-amber-500/15'
					]}
					aria-pressed={buttonVariant === option}
					onclick={() => onButtonVariantChange(option)}
				>
					{option}
				</button>
			{/each}
		</div>
	</div>
</div>
