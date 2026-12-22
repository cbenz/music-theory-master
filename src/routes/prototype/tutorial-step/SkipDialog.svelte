<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { TutorialPrototypeState } from './prototype-state.svelte';

	let { state }: { state: TutorialPrototypeState } = $props();
</script>

{#if state.confirmSkipOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
		<button
			type="button"
			class="absolute inset-0 cursor-default"
			aria-label="Annuler"
			onclick={() => state.cancelSkip()}
		></button>
		<div
			role="alertdialog"
			aria-modal="true"
			aria-labelledby="skip-dialog-title"
			aria-describedby="skip-dialog-description"
			class="relative z-10 w-full max-w-sm rounded-xl border bg-card p-5 shadow-2xl"
			data-testid="skip-dialog"
		>
			<h2 id="skip-dialog-title" class="text-lg font-semibold">
				Passer l'étape {state.step} ?
			</h2>
			<p id="skip-dialog-description" class="mt-2 text-sm leading-relaxed text-muted-foreground">
				{#if state.step === 1}
					Vous pourrez continuer vers le mini-quiz sans avoir joué les notes. L'étape sera marquée
					comme passée.
				{:else}
					Vous pourrez continuer vers la dernière étape sans avoir validé le mini-quiz. Vos réponses
					seront verrouillées.
				{/if}
			</p>
			<div class="mt-5 flex flex-wrap justify-end gap-2">
				<Button variant="outline" onclick={() => state.cancelSkip()} data-testid="cancel-skip">
					Continuer l'étape
				</Button>
				<Button
					class="bg-destructive text-white hover:bg-destructive/90"
					onclick={() => state.confirmSkip()}
					data-testid="confirm-skip"
				>
					Passer l'étape
				</Button>
			</div>
		</div>
	</div>
{/if}
