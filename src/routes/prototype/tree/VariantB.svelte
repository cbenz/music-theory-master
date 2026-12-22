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

	// Variant B — Dense outline, no cards, sticky compact controls, preview below.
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

	function toggleFilter(layer: Layer) {
		activeLayers = toggleLayer(activeLayers, layer);
	}

	function handleSheetSelect(id: string) {
		selectedId = id;
		sheetOpen = false;
	}
</script>

{#snippet exploreInline(entry: ExploreEntry)}
	<button
		type="button"
		class="inline-flex items-center gap-1 rounded border border-dashed border-border px-1.5 py-0.5 text-[0.68rem] text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
		onclick={() => act('Explore', entry.label)}
	>
		<span aria-hidden="true">◇</span>
		{entry.label}
	</button>
{/snippet}

{#snippet topicRow(node: TopicNode, depth: number)}
	<li
		class={[
			'flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5 pr-2 text-sm transition-colors',
			node.id === selectedId ? 'bg-accent/70' : 'hover:bg-muted/50'
		]}
		style:padding-left={`${0.75 + depth * 1.1}rem`}
	>
		<button
			type="button"
			class="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-left"
			aria-current={node.id === selectedId ? 'true' : undefined}
			onclick={() => (selectedId = node.id)}
		>
			<span class="truncate font-medium">{node.title}</span>
			<span
				class={[
					'rounded-full border px-1.5 py-0.5 text-[0.62rem] font-medium',
					statusBadgeClass(node.status)
				]}
			>
				{statusLabels[node.status]}
			</span>
			{#if node.virtual}
				<span
					class="rounded-full bg-secondary px-1.5 py-0.5 text-[0.6rem] font-semibold tracking-wide text-secondary-foreground uppercase"
				>
					Virtuel
				</span>
			{/if}
			{#if node.alternation}
				<span class="text-[0.68rem] text-muted-foreground">{node.alternation}</span>
			{/if}
		</button>
		<div class="flex flex-wrap items-center gap-1">
			{#each node.explore as entry (entry.id)}
				{@render exploreInline(entry)}
			{/each}
			<div class="inline-flex overflow-hidden rounded-md border text-[0.68rem] font-medium">
				<button
					type="button"
					class="border-r border-border px-1.5 py-0.5 transition-colors hover:bg-accent"
					onclick={() => act('Tutoriel', node.title)}
				>
					Tutoriel
				</button>
				<button
					type="button"
					class="px-1.5 py-0.5 transition-colors hover:bg-accent"
					onclick={() => act('Quiz', node.title)}
				>
					Quiz
				</button>
			</div>
		</div>
	</li>
{/snippet}

{#snippet sectionBranch(section: SectionNode, depth: number)}
	<li>
		<button
			type="button"
			class="flex w-full items-center gap-1.5 py-2 text-left transition-colors hover:bg-muted/40"
			style:padding-left={`${depth * 1.1}rem`}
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
			<span class="text-[0.72rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
				{section.title}
			</span>
			{#if section.virtual}
				<span
					class="rounded-full border border-dashed px-1.5 py-0.5 text-[0.58rem] font-semibold tracking-wide text-muted-foreground uppercase"
				>
					Virtuel · collecté
				</span>
			{/if}
			<span class="ml-auto pr-2 text-[0.65rem] text-muted-foreground">
				{section.children.length}
			</span>
		</button>

		{#if expanded[section.id]}
			<ul class="border-l border-border/80" style:margin-left={`${depth * 1.1 + 0.2}rem`}>
				{#each section.children as child (child.id)}
					{#if child.kind === 'section'}
						{@render sectionBranch(child, depth + 1)}
					{:else}
						{@render topicRow(child, depth + 1)}
					{/if}
				{/each}

				{#if section.explore.length > 0}
					{@render sectionExploreRow(section, depth + 1)}
				{/if}
				{#if section.sectionQuiz}
					<li
						class="flex items-center justify-between gap-2 border-t border-dashed py-1.5 pr-2 text-xs text-muted-foreground"
						style:padding-left={`${0.75 + (depth + 1) * 1.1}rem`}
					>
						<span>{section.sectionQuiz.label} · {section.title}</span>
						<button
							type="button"
							class="rounded border px-1.5 py-0.5 text-[0.68rem] font-medium text-foreground transition-colors hover:bg-accent"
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

{#snippet sectionExploreRow(section: SectionNode, depth: number)}
	<li
		class="flex flex-wrap items-center gap-1.5 py-1.5 pr-2 text-xs"
		style:padding-left={`${0.75 + depth * 1.1}rem`}
	>
		<span class="text-[0.62rem] font-semibold tracking-wide text-muted-foreground uppercase">
			Explorer
		</span>
		{#each section.explore as entry (entry.id)}
			{@render exploreInline(entry)}
		{/each}
	</li>
{/snippet}

<div class="space-y-4 pb-24">
	<div
		class="sticky top-14 z-10 -mx-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-y bg-background/95 px-4 py-1.5 backdrop-blur"
	>
		<div class="flex items-center gap-1.5">
			<span
				class="mr-1 text-[0.62rem] font-semibold tracking-widest text-muted-foreground uppercase"
			>
				Plan
			</span>
			<button
				type="button"
				class="rounded border px-2 py-0.5 text-[0.7rem] font-medium transition-colors hover:bg-accent"
				onclick={() => setAll(true)}
			>
				Tout déplier
			</button>
			<button
				type="button"
				class="rounded border px-2 py-0.5 text-[0.7rem] font-medium transition-colors hover:bg-accent"
				onclick={() => setAll(false)}
			>
				Tout replier
			</button>
		</div>
		<p role="status" class="text-[0.7rem] text-muted-foreground">
			Action : <span class="font-medium text-foreground">{lastAction}</span> · Filtres :
			{activeFilterLabel}
		</p>
	</div>

	<ul class="border-t border-border/80">
		{#each tree as node (node.id)}
			{#if node.kind === 'section'}
				{@render sectionBranch(node, 0)}
			{/if}
		{/each}
	</ul>

	{#if topic && selection}
		<section class="max-w-3xl border-t-2 border-foreground/80 pt-4">
			<div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
				<span>{selection.sectionTitles.join(' › ') || 'Racine'} › {topic.title}</span>
				<button
					type="button"
					class="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[0.68rem] font-medium text-foreground transition-colors hover:bg-accent"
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

			<div class="mt-4 flex flex-wrap items-center gap-1.5">
				<Button size="sm" onclick={() => act('Tutoriel', topic.title)}>Tutoriel</Button>
				<Button size="sm" variant="outline" onclick={() => act('Quiz', topic.title)}>Quiz</Button>
				{#each topic.explore as entry (entry.id)}
					{@render exploreInline(entry)}
				{/each}
			</div>

			<div class="mt-5">
				<p class="mb-2 text-[0.68rem] font-semibold tracking-wide text-muted-foreground uppercase">
					Activités et sous-thèmes
				</p>
				{#if items.length === 0}
					<p class="rounded border border-dashed px-3 py-2 text-sm text-muted-foreground">
						Aucun élément pour ce filtre. Désactivez un badge de couche pour élargir.
					</p>
				{:else}
					<ul class="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
						{#each items as item (item.id)}
							<li
								class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b border-border/60 pb-1.5 text-sm"
							>
								<span class="text-[0.68rem] text-muted-foreground">{item.kind}</span>
								<span class="font-medium">{item.label}</span>
								<span class="ml-auto flex flex-wrap gap-1">
									{#each item.layers as layer (layer)}
										<span
											class="rounded bg-secondary px-1.5 py-0.5 text-[0.62rem] text-secondary-foreground"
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
		</section>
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
