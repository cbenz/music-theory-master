<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import StatusDot from './StatusDot.svelte';
	import {
		allSectionIds,
		findTopicPath,
		initialExpanded,
		initialTopicId,
		tree,
		type ExploreEntry,
		type SectionNode,
		type TopicNode
	} from './mock-data.ts';

	// Variant C — Tree pane on the left, selected Topic workspace on the right.
	let expanded = $state<Record<string, boolean>>({ ...initialExpanded });
	let selectedId = $state(initialTopicId);
	let lastAction = $state('aucune action simulée');

	const sectionIds = allSectionIds(tree);
	const selection = $derived(findTopicPath(tree, selectedId));
	const topic = $derived(selection?.topic ?? null);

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
				<span class="flex flex-wrap items-center gap-2">
					<span class="truncate text-sm font-medium">{node.title}</span>
					<StatusDot status={node.status} />
				</span>
				<span class="mt-0.5 block text-[0.68rem] text-muted-foreground">{node.description}</span>
			</span>
		</button>
		<div class="mt-1 flex flex-wrap items-center gap-1">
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
		<div class="flex items-center gap-2">
			<button
				type="button"
				class="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm font-semibold transition-colors hover:bg-accent"
				style:padding-left={`${0.5 + depth * 0.85}rem`}
				aria-expanded={expanded[section.id] ?? false}
				onclick={() => toggleSection(section.id)}
			>
				<span
					class={[
						'inline-block w-3 shrink-0 text-xs text-muted-foreground transition-transform duration-200',
						expanded[section.id] ? 'rotate-90' : ''
					]}
					aria-hidden="true"
				>
					›
				</span>
				<span class="min-w-0 flex-1 truncate">{section.title}</span>
			</button>
			<div class="mr-2 flex shrink-0 items-center gap-1">
				<Button
					size="sm"
					variant="outline"
					class="h-6 px-2 text-[0.65rem]"
					aria-label={`Tutoriel de section · ${section.title}`}
					title={`Tutoriel de section — enchaîne les tutoriels de « ${section.title} » et de ses sous-sections, en sautant ceux déjà faits`}
					onclick={() => act('Tutoriel de section', section.title)}
				>
					Tutoriel
				</Button>
				{#if section.sectionQuiz}
					<Button
						size="sm"
						variant="outline"
						class="h-6 px-2 text-[0.65rem]"
						aria-label={`Quiz de section · ${section.title}`}
						title={`Quiz de section — interroge tous les sujets de « ${section.title} »`}
						onclick={() => act('Quiz de section', section.title)}
					>
						Quiz
					</Button>
				{/if}
			</div>
		</div>

		<div
			class={[
				'grid transition-[grid-template-rows] duration-200 ease-out',
				expanded[section.id] ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
			]}
			aria-hidden={!expanded[section.id]}
			inert={!expanded[section.id]}
		>
			<div class="overflow-hidden">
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
				</ul>
			</div>
		</div>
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
					Tout ouvrir
				</button>
				<button
					type="button"
					class="rounded border px-1.5 py-0.5 text-[0.65rem] font-medium transition-colors hover:bg-accent"
					onclick={() => setAll(false)}
				>
					Tout fermer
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
		<PrototypeReadout {lastAction} class="mb-3" />

		{#if topic && selection}
			<div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
				<span>{selection.sectionTitles.join(' › ') || 'Racine'} › {topic.title}</span>
			</div>

			<div class="mt-2 flex flex-wrap items-center gap-2">
				<h2 class="text-2xl font-semibold tracking-tight">{topic.title}</h2>
				<StatusDot status={topic.status} />
			</div>

			<div class="mt-4 flex flex-wrap items-center gap-2">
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
				{#if topic.items.length === 0}
					<p class="rounded-md border border-dashed px-3 py-3 text-sm text-muted-foreground">
						Aucune étape pour ce sujet.
					</p>
				{:else}
					<ul class="divide-y divide-border/70">
						{#each topic.items as item (item.id)}
							<li class="py-2 text-sm font-medium">{item.label}</li>
						{/each}
					</ul>
				{/if}
			</div>
		{/if}
	</section>
</div>
