<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { TutorialPrototypeState } from './prototype-state.svelte';

	let {
		state: model,
		compact = false,
		flush = false
	}: {
		state: TutorialPrototypeState;
		compact?: boolean;
		flush?: boolean;
	} = $props();

	let tooltipOpen = $state(false);
</script>

<div class={['space-y-2', flush ? '' : 'border-t pt-5']} data-testid="action-bar">
	{#if model.actionHint}
		<p
			class={[
				'ml-auto max-w-xl text-right text-xs',
				model.hintIsSuccess ? 'font-medium text-emerald-700' : 'text-amber-700'
			]}
			data-testid="gate-hint"
		>
			{model.actionHint}
		</p>
	{/if}

	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex min-w-0 items-center gap-2"></div>

		<div class="flex min-w-0 flex-wrap items-center justify-end gap-2">
			{#if !model.finished && !model.step1Skipped}
				<Button
					variant="ghost"
					size={compact ? 'sm' : 'default'}
					class="text-muted-foreground"
					onclick={() => model.requestSkip()}
					data-testid="skip-button"
				>
					Passer
				</Button>
			{/if}
			{#if model.nextEnabled}
				<Button
					size={compact ? 'sm' : 'default'}
					onclick={() => model.next()}
					data-testid="next-button"
				>
					Suivant
				</Button>
			{:else}
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<span
					class="relative inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
					role="group"
					tabindex="0"
					aria-describedby="next-disabled-tooltip"
					onmouseenter={() => (tooltipOpen = true)}
					onmouseleave={() => (tooltipOpen = false)}
					onfocusin={() => (tooltipOpen = true)}
					onfocusout={() => (tooltipOpen = false)}
					data-testid="next-disabled-wrapper"
				>
					<Button
						size={compact ? 'sm' : 'default'}
						disabled
						aria-describedby="next-disabled-tooltip"
						data-testid="next-button"
					>
						Suivant
					</Button>
					<span
						id="next-disabled-tooltip"
						role="tooltip"
						class={tooltipOpen
							? 'pointer-events-none absolute right-0 bottom-full z-50 mb-2 w-64 max-w-[min(16rem,calc(100vw-2rem))] rounded-lg border bg-popover px-3 py-2 text-left text-xs leading-relaxed text-popover-foreground shadow-xl'
							: 'sr-only'}
						data-testid="next-disabled-tooltip"
					>
						{model.nextBlockedMessage}
					</span>
				</span>
			{/if}
		</div>
	</div>
</div>
