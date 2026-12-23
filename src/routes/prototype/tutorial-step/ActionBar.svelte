<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { LESSON, type TutorialPrototypeState } from './prototype-state.svelte';

	let {
		state,
		compact = false,
		flush = false
	}: {
		state: TutorialPrototypeState;
		compact?: boolean;
		flush?: boolean;
	} = $props();
</script>

<div class={['space-y-2', flush ? '' : 'border-t pt-5']} data-testid="action-bar">
	{#if state.step < LESSON.totalSteps && state.actionHint}
		<p
			class={[
				'ml-auto max-w-xl text-right text-xs',
				state.hintIsSuccess ? 'font-medium text-emerald-700' : 'text-amber-700'
			]}
			data-testid="gate-hint"
		>
			{state.actionHint}
		</p>
	{/if}

	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex min-w-0 items-center gap-2">
			{#if state.step > 1}
				<Button
					variant="outline"
					size={compact ? 'sm' : 'default'}
					onclick={() => state.previous()}
					data-testid="prev-button"
				>
					Précédent
				</Button>
			{/if}
		</div>

		<div class="flex min-w-0 flex-wrap items-center justify-end gap-2">
			{#if state.step < LESSON.totalSteps && !state.step1Skipped}
				<Button
					variant="ghost"
					size={compact ? 'sm' : 'default'}
					class="text-muted-foreground"
					onclick={() => state.requestSkip()}
					data-testid="skip-button"
				>
					Passer
				</Button>
			{/if}
			{#if state.step < LESSON.totalSteps}
				<Button
					size={compact ? 'sm' : 'default'}
					disabled={!state.nextEnabled}
					onclick={() => state.next()}
					data-testid="next-button"
				>
					Suivant
				</Button>
			{:else}
				<Button
					size={compact ? 'sm' : 'default'}
					onclick={() => state.finish()}
					data-testid="finish-button"
				>
					Terminer
				</Button>
			{/if}
		</div>
	</div>
</div>
