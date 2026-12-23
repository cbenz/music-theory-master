<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { dueLabel, pathTopics, progressSummary, statusLabels, type Status } from './mock-data.ts';
	import type { PrototypeState } from './state.svelte.ts';
	import { variantMeta, type VariantKey } from './variants.ts';

	let { state, variant }: { state: PrototypeState; variant: VariantKey } = $props();

	const summary = $derived(progressSummary(state.statuses));
	const meta = $derived(variantMeta(variant));
	const statusOrder: Status[] = ['done', 'in-progress', 'not-started'];
</script>

<section
	class="rounded-lg border border-dashed border-amber-600/60 bg-amber-500/10 p-3 text-xs text-foreground"
	aria-label="Scaffold prototype state readout"
>
	<div class="flex flex-wrap items-center gap-x-3 gap-y-2">
		<span
			class="rounded-sm bg-amber-500/25 px-1.5 py-0.5 font-mono text-[0.65rem] font-semibold tracking-wide text-amber-900 uppercase dark:text-amber-100"
		>
			Scaffold prototype · état en mémoire
		</span>
		<div class="flex flex-wrap gap-1.5 sm:ml-auto">
			<Button
				variant="outline"
				size="sm"
				class="h-7 px-2.5 text-xs"
				onclick={() => state.restoreInitial()}
			>
				État initial
			</Button>
			<Button
				variant="outline"
				size="sm"
				class="h-7 px-2.5 text-xs"
				onclick={() => state.clearAllDone()}
			>
				Aucun terminé
			</Button>
			<Button
				variant="outline"
				size="sm"
				class="h-7 px-2.5 text-xs"
				onclick={() => state.completeCuratedPath()}
			>
				Parcours terminé
			</Button>
		</div>
	</div>
	<p role="status" class="mt-2 text-sm">
		Dernière action :
		<span class="font-semibold">{state.lastAction}</span>
	</p>

	<div class="mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
		<div>
			<p class="font-mono text-[0.65rem] tracking-wide text-muted-foreground uppercase">
				Variant / vue par défaut
			</p>
			<p class="mt-0.5">
				{variant} · {meta.name} — {meta.defaultSurface === 'path' ? 'Parcours' : 'Arbre des sujets'}
			</p>
		</div>
		<div>
			<p class="font-mono text-[0.65rem] tracking-wide text-muted-foreground uppercase">
				Progression ({summary.done}/{summary.total} terminés)
			</p>
			<div class="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
				{#each statusOrder as status (status)}
					<span class="inline-flex items-center gap-1">
						<span
							class={[
								'h-1.5 w-1.5 rounded-full',
								status === 'done'
									? 'bg-emerald-600'
									: status === 'in-progress'
										? 'bg-amber-500'
										: 'bg-muted-foreground/40'
							]}
							aria-hidden="true"
						></span>
						{statusLabels[status]} : {status === 'done'
							? summary.done
							: status === 'in-progress'
								? summary.inProgress
								: summary.notStarted}
					</span>
				{/each}
			</div>
		</div>
		<div>
			<p class="font-mono text-[0.65rem] tracking-wide text-muted-foreground uppercase">
				CTA principal
			</p>
			<p class="mt-0.5">
				<span class="font-semibold">{state.primaryLabel}</span>
				{#if state.pathTarget}
					→ {state.pathTarget.topic.title} ({state.pathTarget.index + 1}/{pathTopics.length})
				{:else}
					→ aucun tutoriel restant
				{/if}
			</p>
		</div>
		<div>
			<p class="font-mono text-[0.65rem] tracking-wide text-muted-foreground uppercase">
				CTA quiz mixte SRS
			</p>
			{#if state.hasDoneTutorial}
				<p class="mt-0.5">
					<span class="font-semibold text-emerald-700 dark:text-emerald-400">Visible</span> ·
					{state.mixedQueue.length} sujets :
					{state.mixedQueue
						.map((topic) => `${topic.title} (${dueLabel(topic.reviewDueDay)})`)
						.join(' → ')}
				</p>
			{:else}
				<p class="mt-0.5"><span class="font-semibold">Masqué</span> · aucun tutoriel terminé</p>
			{/if}
		</div>
	</div>
	<p class="mt-2 text-[0.7rem] text-muted-foreground">
		Basculer un tutoriel avec « Marquer fait » / « À refaire » dans les listes, ou changer de vue
		avec le sélecteur Parcours / Arbre des sujets. Scories de prototype, rien n’est persisté.
	</p>
</section>
