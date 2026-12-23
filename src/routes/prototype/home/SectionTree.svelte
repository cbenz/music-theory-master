<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.ts';
	import { sections } from './mock-data.ts';
	import type { PrototypeState } from './state.svelte.ts';
	import TopicRow from './TopicRow.svelte';

	let { state }: { state: PrototypeState } = $props();
</script>

<div class="space-y-3">
	{#each sections as section (section.id)}
		<Card.Root class={section.virtual ? 'border-dashed bg-muted/20 shadow-none' : ''}>
			<Card.Header class="space-y-1 px-4 py-3">
				<div class="flex flex-wrap items-baseline justify-between gap-2">
					<Card.Title class="text-base">{section.title}</Card.Title>
					<span class="text-xs text-muted-foreground">{section.topics.length} sujets</span>
				</div>
				<Card.Description class="text-xs">{section.description}</Card.Description>
			</Card.Header>
			<Card.Content class="px-3 pt-0 pb-3">
				<ul class="space-y-1">
					{#each section.topics as topic (topic.id)}
						<TopicRow {topic} status={state.statuses[topic.id]} {state} />
					{/each}
				</ul>
			</Card.Content>
		</Card.Root>
	{/each}
</div>
