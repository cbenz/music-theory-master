<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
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

	// Variant B — Dense outline, no cards, sticky compact controls, preview below.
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

	function toggleFilter(layer: Layer) {
		activeLayers = toggleLayer(activeLayers, layer);
	}

	function handleSheetSelect(id: string) {
		selectedId = id;
		sheetOpen = false;
	}
</script>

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

{#snippet topicRow(node: TopicNode, depth: number)}
	<li
		class={[
			'flex flex-wrap items-start gap-x-2 gap-y-1 py-1.5 pr-2 text-sm transition-colors',
			node.id === selectedId ? 'bg-accent/70' : 'hover:bg-muted/50'
		]}
		style:padding-left={`${0.75 + depth * 1.1}rem`}
	>
		<button
			type="button"
			class="flex min-w-0 flex-1 items-start gap-2 text-left"
			aria-current={node.id === selectedId ? 'true' : undefined}
			onclick={() => (selectedId = node.id)}
		>
			<span class="min-w-0 flex-1">
				<span class="flex flex-wrap items-center gap-2">
					<span class="truncate font-medium">{node.title}</span>
					{#if node.virtual}
						<span
							class="rounded-full bg-secondary px-1.5 py-0.5 text-[0.6rem] font-semibold tracking-wide text-secondary-foreground uppercase"
						>
							Virtuel
						</span>
					{/if}
					<StatusDot status={node.status} />
				</span>
				<span class="mt-0.5 block text-[0.68rem] font-normal text-muted-foreground">
					{node.description}
				</span>
			</span>
		</button>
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
	</li>
{/snippet}

{#snippet sectionBranch(section: SectionNode, depth: number)}
	<li>
		<div class="flex items-center gap-2">
			<button
				type="button"
				class="flex min-w-0 flex-1 items-center gap-1.5 py-2 text-left transition-colors hover:bg-muted/40"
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
				<span
					class="text-[0.72rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase"
				>
					{section.title}
				</span>
				{#if section.virtual}
					<span
						class="rounded-full border border-dashed px-1.5 py-0.5 text-[0.58rem] font-semibold tracking-wide text-muted-foreground uppercase"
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
		</div>

		{#if expanded[section.id]}
			<ul class="border-l border-border/80" style:margin-left={`${depth * 1.1 + 0.2}rem`}>
				{#each section.children as child (child.id)}
					{#if child.kind === 'section'}
						{@render sectionBranch(child, depth + 1)}
					{:else}
						{@render topicRow(child, depth + 1)}
					{/if}
				{/each}
			</ul>
		{/if}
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
		<PrototypeReadout {lastAction} filters={activeFilterLabel} />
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
				<StatusDot status={topic.status} />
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
					{@render exploreButton(entry)}
				{/each}
				{#each selection.sectionExplore as entry (entry.id)}
					{@render exploreButton(entry)}
				{/each}
			</div>

			<div class="mt-5">
				<p class="mb-2 text-[0.68rem] font-semibold tracking-wide text-muted-foreground uppercase">
					Étapes du tutoriel
				</p>
				{#if items.length === 0}
					<p class="rounded border border-dashed px-3 py-2 text-sm text-muted-foreground">
						Aucune étape pour ce filtre. Désactivez un badge de couche pour élargir.
					</p>
				{:else}
					<ul class="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
						{#each items as item (item.id)}
							<li class="border-b border-border/60 pb-1.5 text-sm font-medium">
								{item.label}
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
