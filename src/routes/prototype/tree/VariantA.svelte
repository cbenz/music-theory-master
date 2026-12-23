<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { cn } from '#lib/utils.ts';
	import ExplorerButton from './ExplorerButton.svelte';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import StatusDot from './StatusDot.svelte';
	import PopoverButton from './PopoverButton.svelte';
	import {
		allSectionIds,
		findTopicPath,
		initialExpanded,
		tree,
		type ExploreEntry,
		type SectionNode,
		type TopicNode
	} from './mock-data.ts';

	// Variant A — Section cards with simple Topic rows; ?highlight=<topicId>
	// opens the topic's sections and keeps its row highlighted.
	const highlightedId = $derived(page.url.searchParams.get('highlight'));
	const sectionIds = allSectionIds(tree);

	function expandedForHighlight(): Record<string, boolean> {
		const highlight = page.url.searchParams.get('highlight');
		const found = highlight ? findTopicPath(tree, highlight) : null;
		if (!found) return { ...initialExpanded };
		const next: Record<string, boolean> = {};
		for (const id of sectionIds) next[id] = false;
		for (const id of found.sectionIds) next[id] = true;
		return next;
	}

	let expanded = $state<Record<string, boolean>>(expandedForHighlight());
	let lastAction = $state('aucune action simulée');
	let buttonVariant = $state<'secondary' | 'outline' | 'ghost'>('outline');
	let openMenuId = $state<string | null>(null);

	$effect(() => {
		const highlight = highlightedId;
		if (!highlight) return;
		const found = findTopicPath(tree, highlight);
		if (!found) return;
		const next: Record<string, boolean> = {};
		for (const id of sectionIds) next[id] = false;
		for (const id of found.sectionIds) next[id] = true;
		expanded = next;
		const timeout = setTimeout(() => {
			document.getElementById(`topic-${highlight}`)?.scrollIntoView({
				block: 'center',
				behavior: 'smooth'
			});
		}, 250);
		return () => clearTimeout(timeout);
	});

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

	function setButtonVariant(variant: 'secondary' | 'outline' | 'ghost') {
		buttonVariant = variant;
	}

	function toggleExplorerMenu(id: string) {
		openMenuId = openMenuId === id ? null : id;
	}

	function closeExplorerMenu() {
		openMenuId = null;
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') openMenuId = null;
	}

	function selectExplorer(entry: ExploreEntry) {
		act('Explore', entry.label);
		openMenuId = null;
	}
</script>

<svelte:window onclick={closeExplorerMenu} onkeydown={handleWindowKeydown} />

{#snippet topicRow(node: TopicNode)}
	<li
		id={`topic-${node.id}`}
		class={[
			'cursor-default rounded-lg border px-3 py-2.5 transition-colors',
			node.id === highlightedId
				? 'border-amber-500/70 bg-amber-500/10 ring-1 ring-amber-500/40'
				: 'border-transparent hover:bg-muted/60'
		]}
	>
		<div class="flex flex-wrap items-center gap-2">
			<div class="min-w-0 flex-1">
				<div class="flex flex-wrap items-center gap-2">
					<a
						href={resolve('/prototype/tree/[topicId]', { topicId: node.id })}
						class="truncate text-sm font-medium text-foreground underline-offset-4 hover:underline"
					>
						{node.title}
					</a>
					<StatusDot status={node.status} />
				</div>
				<p class="mt-0.5 text-xs text-muted-foreground">{node.description}</p>
			</div>
			<div class="flex flex-wrap items-center gap-1.5">
				<a
					href={resolve('/prototype/tree/[topicId]', { topicId: node.id })}
					class={cn(
						buttonVariants({ variant: 'outline', size: 'sm' }),
						'h-7 px-2.5 text-xs no-underline'
					)}
					aria-label={`Ouvrir la page du sujet « ${node.title} »`}
				>
					Ouvrir
				</a>
				<PopoverButton
					variant={buttonVariant}
					class="h-7 cursor-default px-2.5 text-xs"
					title="Tutoriel"
					description={`Parcourir les étapes guidées de « ${node.title} » : manipulation, explications et mini-quiz.`}
					onclick={() => act('Tutoriel', node.title)}
				>
					Tutoriel
				</PopoverButton>
				<PopoverButton
					variant={buttonVariant}
					class="h-7 cursor-default px-2.5 text-xs"
					title="Quiz"
					description={`Lancer une série de questions sur « ${node.title} » et enregistrer le score.`}
					onclick={() => act('Quiz', node.title)}
				>
					Quiz
				</PopoverButton>
				<ExplorerButton
					explorers={node.explore}
					variant={buttonVariant}
					menuId={`topic-${node.id}`}
					open={openMenuId === `topic-${node.id}`}
					onToggle={toggleExplorerMenu}
					onSelect={selectExplorer}
				/>
			</div>
		</div>
	</li>
{/snippet}

{#snippet sectionNode(section: SectionNode, depth: number)}
	<li>
		<Card.Root
			class={['cursor-default', depth > 0 ? 'border-border/70 bg-muted/20 shadow-none' : ''].join(
				' '
			)}
			onclick={() => {
				if (!expanded[section.id]) toggleSection(section.id);
			}}
		>
			<Card.Header class="flex-row flex-wrap items-center gap-2 space-y-0 px-4 py-3">
				<button
					type="button"
					class="flex min-w-0 flex-1 cursor-default items-center gap-2 text-left"
					aria-expanded={expanded[section.id] ?? false}
					onclick={(event) => {
						event.stopPropagation();
						toggleSection(section.id);
					}}
				>
					<span
						class={[
							'inline-block w-3 shrink-0 text-muted-foreground transition-transform duration-200',
							expanded[section.id] ? 'rotate-90' : ''
						]}
						aria-hidden="true"
					>
						›
					</span>
					<span class="text-base font-semibold">{section.title}</span>
				</button>
				<div class="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
					<PopoverButton
						variant={buttonVariant}
						class="h-7 cursor-default px-2.5 text-xs"
						title="Tutoriel de section"
						description={`Enchaîne les tutoriels de « ${section.title} », sous-sections incluses, en sautant ceux déjà faits.`}
						ariaLabel={`Tutoriel de section · ${section.title}`}
						onclick={(event: MouseEvent) => {
							event.stopPropagation();
							act('Tutoriel de section', section.title);
						}}
					>
						Tutoriel
					</PopoverButton>
					{#if section.sectionQuiz}
						<PopoverButton
							variant={buttonVariant}
							class="h-7 cursor-default px-2.5 text-xs"
							title="Quiz de section"
							description={`Interroge tous les sujets de « ${section.title} » pour vérifier ce qui est retenu.`}
							ariaLabel={`Quiz de section · ${section.title}`}
							onclick={(event: MouseEvent) => {
								event.stopPropagation();
								act('Quiz de section', section.title);
							}}
						>
							Quiz
						</PopoverButton>
					{/if}
					<ExplorerButton
						explorers={section.explore}
						variant={buttonVariant}
						menuId={`section-${section.id}`}
						open={openMenuId === `section-${section.id}`}
						onToggle={toggleExplorerMenu}
						onSelect={selectExplorer}
					/>
				</div>
			</Card.Header>
			<div
				class={[
					'grid transition-[grid-template-rows] duration-200 ease-out',
					expanded[section.id] ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
				]}
				aria-hidden={!expanded[section.id]}
				inert={!expanded[section.id]}
			>
				<div class="overflow-hidden">
					<div class="px-4 pb-4">
						<ul class="space-y-1.5">
							{#each section.children as child (child.id)}
								{#if child.kind === 'section'}
									{@render sectionNode(child, depth + 1)}
								{:else}
									{@render topicRow(child)}
								{/if}
							{/each}
						</ul>
					</div>
				</div>
			</div>
		</Card.Root>
	</li>
{/snippet}

<div class="space-y-4 pb-24">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex flex-wrap gap-2">
			<Button variant="outline" size="sm" class="cursor-default" onclick={() => setAll(true)}>
				Tout ouvrir
			</Button>
			<Button variant="outline" size="sm" class="cursor-default" onclick={() => setAll(false)}>
				Tout fermer
			</Button>
		</div>
		<PrototypeReadout {lastAction} {buttonVariant} onButtonVariantChange={setButtonVariant} />
	</div>

	<ul class="space-y-3">
		{#each tree as node (node.id)}
			{#if node.kind === 'section'}
				{@render sectionNode(node, 0)}
			{/if}
		{/each}
	</ul>
</div>
