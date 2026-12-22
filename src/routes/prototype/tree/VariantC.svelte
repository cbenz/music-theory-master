<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import TopicSheet from './TopicSheet.svelte';
	import {
		allSectionIds,
		filteredItems,
		findTopicPath,
		initialExpanded,
		initialTopicId,
		layerLabels,
		statusBadgeClass,
		statusLabels,
		toggleLayer,
		topicLayers,
		tree,
		type ExploreEntry,
		type Layer,
		type SectionNode,
		type TopicNode
	} from './mock-data.ts';

	// Variant C — Tree pane on the left, selected Topic workspace on the right.
	let expanded = $state<Record<string, boolean>>({ ...initialExpanded });
	let selectedId = $state(initialTopicId);
	let activeLayers = $state<Layer[]>([]);
	let sheetOpen = $state(false);
	let lastAction = $state('aucune');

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

	function actForTopic(kind: string, node: TopicNode) {
		selectedId = node.id;
		act(kind, node.title);
	}

	function toggleFilter(layer: Layer) {
		activeLayers = toggleLayer(activeLayers, layer);
	}

	function handleSheetSelect(id: string) {
		selectedId = id;
		sheetOpen = false;
	}
</script>

{#snippet exploreChip(entry: ExploreEntry)}
	<button
		type="button"
		class="rounded-full border border-dashed px-2 py-0.5 text-[0.68rem] text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
		onclick={() => act('Explore', entry.label)}
	>
		◇ {entry.label}
	</button>
{/snippet}

{#snippet treeTopic(node: TopicNode)}
	<li
		class={[
			'rounded-md px-2 py-1.5 transition-colors',
			node.id === selectedId ? 'bg-accent' : 'hover:bg-muted/60'
		]}
	>
		<button
			type="button"
			class="flex w-full items-start gap-2 text-left"
			aria-current={node.id === selectedId ? 'true' : undefined}
			onclick={() => (selectedId = node.id)}
		>
			<span class="min-w-0 flex-1">
				<span class="flex flex-wrap items-center gap-1.5">
					<span class="truncate text-sm font-medium">{node.title}</span>
					{#if node.virtual}
						<span
							class="rounded-full bg-secondary px-1.5 py-0.5 text-[0.58rem] font-semibold tracking-wide text-secondary-foreground uppercase"
						>
							Virtuel
						</span>
					{/if}
				</span>
				{#if node.alternation}
					<span class="mt-0.5 block text-[0.68rem] text-muted-foreground">{node.alternation}</span>
				{/if}
			</span>
			<span
				class={[
					'shrink-0 rounded-full border px-1.5 py-0.5 text-[0.6rem] font-medium',
					statusBadgeClass(node.status)
				]}
			>
				{statusLabels[node.status]}
			</span>
		</button>
		<div class="mt-1 flex flex-wrap items-center gap-1">
			{#each node.explore as entry (entry.id)}
				<button
					type="button"
					class="rounded border border-dashed px-1.5 py-0.5 text-[0.62rem] text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
					onclick={() => act('Explore', entry.label)}
				>
					◇ {entry.label}
				</button>
			{/each}
			<div class="inline-flex overflow-hidden rounded border text-[0.62rem] font-medium">
				<button
					type="button"
					class="border-r px-1.5 py-0.5 transition-colors hover:bg-primary hover:text-primary-foreground"
					onclick={() => actForTopic('Tutoriel', node)}
				>
					Tutoriel
				</button>
				<button
					type="button"
					class="px-1.5 py-0.5 transition-colors hover:bg-primary hover:text-primary-foreground"
					onclick={() => actForTopic('Quiz', node)}
				>
					Quiz
				</button>
			</div>
		</div>
	</li>
{/snippet}

{#snippet treeSection(section: SectionNode, depth: number)}
	<li>
		<button
			type="button"
			class="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm font-semibold transition-colors hover:bg-accent"
			style:padding-left={`${0.5 + depth * 0.85}rem`}
			aria-expanded={expanded[section.id] ?? false}
			onclick={() => toggleSection(section.id)}
		>
			<span
				class={[
					'inline-block w-3 shrink-0 text-xs text-muted-foreground transition-transform',
					expanded[section.id] ? 'rotate-90' : ''
				]}
				aria-hidden="true"
			>
				›
			</span>
			<span class="min-w-0 flex-1 truncate">{section.title}</span>
			{#if section.virtual}
				<span
					class="shrink-0 rounded-full border border-dashed px-1.5 py-0.5 text-[0.55rem] font-semibold tracking-wide text-muted-foreground uppercase"
				>
					Virtuel
				</span>
			{/if}
			<span class="shrink-0 text-[0.62rem] text-muted-foreground">
				{section.children.length}
			</span>
		</button>

		{#if expanded[section.id]}
			<ul
				class="space-y-0.5 border-l border-border/70"
				style:margin-left={`${0.9 + depth * 0.85}rem`}
			>
				{#each section.children as child (child.id)}
					{#if child.kind === 'section'}
						{@render treeSection(child, depth + 1)}
					{:else}
						{@render treeTopic(child)}
					{/if}
				{/each}

				{#if section.explore.length > 0}
					<li class="flex flex-wrap items-center gap-1 py-1.5 pl-2">
						{#each section.explore as entry (entry.id)}
							{@render exploreChip(entry)}
						{/each}
					</li>
				{/if}

				{#if section.sectionQuiz}
					<li
						class="flex items-center justify-between gap-2 border-t border-dashed py-1.5 pr-2 pl-2 text-[0.68rem] text-muted-foreground"
					>
						<span class="truncate">{section.sectionQuiz.label}</span>
						<button
							type="button"
							class="shrink-0 rounded border px-1.5 py-0.5 text-[0.65rem] font-medium text-foreground transition-colors hover:bg-accent"
							onclick={() => act('Quiz de section', section.title)}
						>
							Lancer
						</button>
					</li>
				{/if}
			</ul>
		{/if}
	</li>
{/snippet}

<div class="grid gap-4 pb-24 lg:grid-cols-[minmax(17rem,21rem)_minmax(0,1fr)] lg:items-start">
	<aside
		class="min-w-0 rounded-xl border bg-card/70 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto"
	>
		<header class="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
			<span class="text-[0.65rem] font-semibold tracking-widest text-muted-foreground uppercase">
				Arbre
			</span>
			<div class="flex items-center gap-1">
				<button
					type="button"
					class="rounded border px-1.5 py-0.5 text-[0.65rem] font-medium transition-colors hover:bg-accent"
					onclick={() => setAll(true)}
				>
					Tout déplier
				</button>
				<button
					type="button"
					class="rounded border px-1.5 py-0.5 text-[0.65rem] font-medium transition-colors hover:bg-accent"
					onclick={() => setAll(false)}
				>
					Tout replier
				</button>
			</div>
		</header>
		<ul class="space-y-0.5 p-2">
			{#each tree as node (node.id)}
				{#if node.kind === 'section'}
					{@render treeSection(node, 0)}
				{/if}
			{/each}
		</ul>
	</aside>

	<section class="min-w-0 rounded-xl border bg-background/85 p-4 sm:p-5">
		<p
			role="status"
			class="mb-3 rounded-md border bg-card px-2.5 py-1 text-xs text-muted-foreground"
		>
			Dernière action : <span class="font-medium text-foreground">{lastAction}</span> · Filtres :
			{activeFilterLabel}
		</p>

		{#if topic && selection}
			<div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
				<span>{selection.sectionTitles.join(' › ') || 'Racine'} › {topic.title}</span>
				<button
					type="button"
					class="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[0.68rem] font-medium text-foreground transition-colors hover:bg-accent"
					aria-label="Ouvrir l’arbre dans un panneau latéral"
					onclick={() => (sheetOpen = true)}
				>
					<span aria-hidden="true">☰</span> Arbre
				</button>
			</div>

			<div class="mt-2 flex flex-wrap items-center gap-2">
				<h2 class="text-2xl font-semibold tracking-tight">{topic.title}</h2>
				<span
					class={[
						'rounded-full border px-2 py-0.5 text-xs font-medium',
						statusBadgeClass(topic.status)
					]}
				>
					{statusLabels[topic.status]}
				</span>
				{#if topic.virtual}
					<span
						class="rounded-full bg-secondary px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide text-secondary-foreground uppercase"
					>
						Virtuel
					</span>
				{/if}
			</div>

			<div class="mt-2 flex flex-wrap items-center gap-1.5">
				{#each layers as layer (layer)}
					<button
						type="button"
						class={[
							'rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
							activeLayers.includes(layer)
								? 'border-primary bg-primary text-primary-foreground'
								: 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
						]}
						aria-pressed={activeLayers.includes(layer)}
						onclick={() => toggleFilter(layer)}
					>
						{layerLabels[layer]}
					</button>
				{/each}
				{#if topic.alternation}
					<span class="ml-1 text-xs text-muted-foreground">{topic.alternation}</span>
				{/if}
			</div>

			<div class="mt-4 flex flex-wrap items-center gap-2">
				<Button size="sm" onclick={() => act('Tutoriel', topic.title)}>Tutoriel</Button>
				<Button size="sm" variant="outline" onclick={() => act('Quiz', topic.title)}>Quiz</Button>
				{#each topic.explore as entry (entry.id)}
					{@render exploreChip(entry)}
				{/each}
			</div>

			<div class="mt-5">
				<div class="mb-2 flex items-center justify-between gap-2">
					<p class="text-[0.68rem] font-semibold tracking-wide text-muted-foreground uppercase">
						Activités et sous-thèmes
					</p>
					<span class="text-[0.68rem] text-muted-foreground">
						{items.length} / {topic.items.length}
					</span>
				</div>
				{#if items.length === 0}
					<p class="rounded-md border border-dashed px-3 py-3 text-sm text-muted-foreground">
						Aucun élément pour ce filtre. Désactivez un badge de couche pour élargir.
					</p>
				{:else}
					<ul class="divide-y divide-border/70">
						{#each items as item (item.id)}
							<li class="flex flex-wrap items-center gap-x-2 gap-y-1 py-2 text-sm">
								<span class="w-20 shrink-0 text-[0.68rem] text-muted-foreground">{item.kind}</span>
								<span class="min-w-0 flex-1 font-medium">{item.label}</span>
								<span class="flex flex-wrap gap-1">
									{#each item.layers as layer (layer)}
										<span
											class="rounded-full bg-secondary px-2 py-0.5 text-[0.62rem] text-secondary-foreground"
										>
											{layerLabels[layer]}
										</span>
									{/each}
								</span>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		{/if}
	</section>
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
