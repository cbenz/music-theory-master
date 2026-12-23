<script lang="ts">
	import { pathTopics } from './mock-data.ts';
	import type { PrototypeState } from './state.svelte.ts';
	import TopicRow from './TopicRow.svelte';

	let { state }: { state: PrototypeState } = $props();
</script>

<div class="space-y-2">
	<div class="flex flex-wrap items-center justify-between gap-2 px-1">
		<p class="text-xs text-muted-foreground">
			{pathTopics.length} tutoriels dans l’ordre recommandé, toutes sections mêlées.
		</p>
		{#if state.pathTarget}
			<p class="text-xs text-muted-foreground">
				Prochain : <span class="font-medium text-foreground">{state.pathTarget.topic.title}</span>
			</p>
		{:else}
			<p class="text-xs font-medium text-emerald-700 dark:text-emerald-400">Parcours terminé</p>
		{/if}
	</div>
	<ol class="space-y-1">
		{#each pathTopics as topic, index (topic.id)}
			<TopicRow
				{topic}
				status={state.statuses[topic.id]}
				{state}
				position={index + 1}
				next={state.pathTarget?.topic.id === topic.id}
			/>
		{/each}
	</ol>
</div>
