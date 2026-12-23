<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import StatusDot from './StatusDot.svelte';
	import TopicSheet from './TopicSheet.svelte';
	import {
		allSectionIds,
		filteredItems,
		findTopicPath,
		initialExpanded,
		initialTopicId,
		layerLabels,
		toggleLayer,
		topicLayers,
		tree,
		type ExploreEntry,
		type Layer,
		type SectionNode,
		type TopicNode
	} from './mock-data.ts';

	// Variant A — Section cards, preview card below the tree.
	let expanded = $state<Record<string, boolean>>({ ...initialExpanded });
	let selectedId = $state(initialTopicId);
	let activeLayers = $state<Layer[]>([]);
	let sheetOpen = $state(false);
	let lastAction = $state('aucune action simulée');

	const sectionIds = allSectionIds(tree);
	const selection = $derived(findTopicPath(tree, selectedId));
	const topic = $derived(selection?.topic ?? null);
	const layers = $derived(topic ? topicLayers(topic) : []);
	const items = $derived(topic ? filteredItems(topic, activeLayers) : []);
	const activeFilterLabel = $derived(
		activeLayers.length > 0 ? activeLayers.map((layer) => layerLabels[layer]).join(', ') : 'toutes'
	);

	function toggleSection(id: string) {
		expanded[id] = !expanded[id];
	}

	function setAll(value: boolean) {
		const next: Record<string, boolean> = {};
		for (const id of sectionIds) next[id] = value;
		expanded = next;
	}

	function act(kind: string, label: string) {
		lastAction = `${kind} · ${label}`;
	}

	function selectTopic(id: string) {
		selectedId = id;
	}

	function toggleFilter(layer: Layer) {
		activeLayers = toggleLayer(activeLayers, layer);
	}

	function handleSheetSelect(id: string) {
		selectedId = id;
		sheetOpen = false;
	}
</script>

{#snippet topicRow(node: TopicNode)}
	<li
		class={[
			'rounded-lg border px-3 py-2.5 transition-colors',
			node.id === selectedId
				? 'border-primary/40 bg-accent/60'
				: 'border-transparent hover:bg-muted/60'
		]}
	>
		<div class="flex flex-wrap items-center gap-2">
			<button
				type="button"
				class="flex min-w-0 flex-1 items-start gap-2 text-left"
				aria-current={node.id === selectedId ? 'true' : undefined}
				onclick={() => selectTopic(node.id)}
			>
				<span class="min-w-0 flex-1">
					<span class="flex flex-wrap items-center gap-2">
						<span class="truncate text-sm font-medium">{node.title}</span>
						{#if node.virtual}
							<span
								class="rounded-full bg-secondary px-2 py-0.5 text-[0.62rem] font-semibold tracking-wide text-secondary-foreground uppercase"
							>
								Virtuel
							</span>
						{/if}
						<StatusDot status={node.status} />
					</span>
					<span class="mt-0.5 block text-xs text-muted-foreground">{node.description}</span>
				</span>
			</button>
			<div class="flex flex-wrap items-center gap-1.5">
				<Button
					size="sm"
					variant="default"
					class="h-7 px-2.5 text-xs"
					onclick={() => act('Tutoriel', node.title)}
				>
					Tutoriel
				</Button>
				<Button
					size="sm"
					variant="outline"
					class="h-7 px-2.5 text-xs"
					onclick={() => act('Quiz', node.title)}
				>
					Quiz
				</Button>
			</div>
		</div>
	</li>
{/snippet}

{#snippet exploreButton(entry: ExploreEntry)}
	<Button
		size="sm"
		variant="outline"
		class="h-7 px-2.5 text-xs"
		onclick={() => act('Explore', entry.label)}
	>
		Explorer · {entry.label}
	</Button>
{/snippet}

{#snippet sectionNode(section: SectionNode, depth: number)}
	<li>
		<Card.Root class={depth > 0 ? 'border-border/70 bg-muted/20 shadow-none' : ''}>
			<Card.Header class="flex-row items-center gap-2 space-y-0 px-4 py-3">
				<button
					type="button"
					class="flex min-w-0 flex-1 items-center gap-2 text-left"
					aria-expanded={expanded[section.id] ?? false}
					onclick={() => toggleSection(section.id)}
				>
					<span
						class={[
							'inline-block w-3 shrink-0 text-muted-foreground transition-transform',
							expanded[section.id] ? 'rotate-90' : ''
						]}
						aria-hidden="true"
					>
						›
					</span>
					<span class="text-base font-semibold">{section.title}</span>
					{#if section.virtual}
						<span
							class="rounded-full border border-dashed px-2 py-0.5 text-[0.62rem] font-semibold tracking-wide text-muted-foreground uppercase"
						>
							Virtuel · collecté
						</span>
					{/if}
				</button>
				{#if section.sectionQuiz}
					<Button
						size="sm"
						variant="outline"
						class="h-7 shrink-0 px-2.5 text-xs"
						aria-label={`Quiz de section · ${section.title}`}
						title={`Quiz de section — interroge tous les sujets de « ${section.title} »`}
						onclick={() => act('Quiz de section', section.title)}
					>
						Quiz
					</Button>
				{/if}
			</Card.Header>
			{#if expanded[section.id]}
				<Card.Content class="px-4 pb-4">
					<ul class="space-y-1.5">
						{#each section.children as child (child.id)}
							{#if child.kind === 'section'}
								{@render sectionNode(child, depth + 1)}
							{:else}
								{@render topicRow(child)}
							{/if}
						{/each}
					</ul>
				</Card.Content>
			{/if}
		</Card.Root>
	</li>
{/snippet}

<div class="space-y-4 pb-24">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex flex-wrap gap-2">
			<Button variant="outline" size="sm" onclick={() => setAll(true)}>Tout déplier</Button>
			<Button variant="outline" size="sm" onclick={() => setAll(false)}>Tout replier</Button>
		</div>
		<PrototypeReadout {lastAction} filters={activeFilterLabel} />
	</div>

	<ul class="space-y-3">
		{#each tree as node (node.id)}
			{#if node.kind === 'section'}
				{@render sectionNode(node, 0)}
			{/if}
		{/each}
	</ul>

	{#if topic && selection}
		<Card.Root id="apercu" class="border-primary/20">
			<Card.Header class="gap-2">
				<div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
					<span>{selection.sectionTitles.join(' › ') || 'Racine'} › {topic.title}</span>
					<button
						type="button"
						class="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[0.7rem] font-medium text-foreground transition-colors hover:bg-accent"
						aria-label="Ouvrir l’arbre dans un panneau latéral"
						onclick={() => (sheetOpen = true)}
					>
						<span aria-hidden="true">☰</span> Arbre
					</button>
				</div>
				<div class="flex flex-wrap items-center gap-2">
					<Card.Title class="text-xl">{topic.title}</Card.Title>
					<StatusDot status={topic.status} />
					{#if topic.virtual}
						<span
							class="rounded-full bg-secondary px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide text-secondary-foreground uppercase"
						>
							Virtuel
						</span>
					{/if}
				</div>
				<div class="flex flex-wrap items-center gap-1.5">
					{#each layers as layer (layer)}
						<button
							type="button"
							class={[
								'rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
								activeLayers.includes(layer)
									? 'border-primary bg-primary text-primary-foreground'
									: 'bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground'
							]}
							aria-pressed={activeLayers.includes(layer)}
							onclick={() => toggleFilter(layer)}
						>
							{layerLabels[layer]}
						</button>
					{/each}
				</div>
			</Card.Header>
			<Card.Content class="space-y-4">
				<div class="flex flex-wrap items-center gap-2">
					<Button size="sm" onclick={() => act('Tutoriel', topic.title)}>Tutoriel</Button>
					<Button size="sm" variant="outline" onclick={() => act('Quiz', topic.title)}>Quiz</Button>
					{#each topic.explore as entry (entry.id)}
						{@render exploreButton(entry)}
					{/each}
					{#each selection.sectionExplore as entry (entry.id)}
						{@render exploreButton(entry)}
					{/each}
					{#if topic.alternation}
						<span class="text-xs text-muted-foreground">{topic.alternation}</span>
					{/if}
				</div>
				<div>
					<p class="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
						Étapes du tutoriel
					</p>
					{#if items.length === 0}
						<p class="rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">
							Aucune étape pour ce filtre. Désactivez un badge de couche pour élargir.
						</p>
					{:else}
						<ul class="space-y-1.5">
							{#each items as item (item.id)}
								<li class="rounded-md border bg-background/60 px-3 py-2 text-sm font-medium">
									{item.label}
								</li>
							{/each}
						</ul>
					{/if}
				</div>
			</Card.Content>
		</Card.Root>
	{/if}
</div>

{#if sheetOpen}
	<TopicSheet
		{tree}
		{expanded}
		{selectedId}
		onToggle={toggleSection}
		onSelect={handleSheetSelect}
		onClose={() => (sheetOpen = false)}
	/>
{/if}
