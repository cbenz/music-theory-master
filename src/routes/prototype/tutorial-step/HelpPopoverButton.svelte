<script lang="ts">
	import HelpSurface from './HelpSurface.svelte';
	import type { TutorialPrototypeState } from './prototype-state.svelte';

	let { state }: { state: TutorialPrototypeState } = $props();
</script>

{#if !state.representationLessonCompleted}
	<div class="relative">
		<button
			type="button"
			class="flex h-7 w-7 items-center justify-center rounded-full border bg-card text-sm font-semibold text-muted-foreground shadow-sm hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
			aria-label="Aide : apprendre le clavier"
			aria-expanded={state.helpOpen}
			onclick={() => (state.helpOpen ? state.closeHelp() : state.openHelp())}
			data-testid="help-button"
		>
			?
		</button>
		<HelpSurface open={state.helpOpen} mode="popover" onClose={() => state.closeHelp()} />
	</div>
{/if}
