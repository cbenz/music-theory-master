<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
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

	// Variant A — Section cards; the Topic card expands in place.
	let expanded = $state<Record<string, boolean>>({ ...initialExpanded });
	let selectedId = $state<string | null>(initialTopicId);
	let lastAction = $state('aucune action simulée');
	let buttonVariant = $state<'secondary' | 'outline' | 'ghost'>('secondary');

	const sectionIds = allSectionIds(tree);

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

	function selectTopic(id: string) {
		selectedId = selectedId === id ? null : id;
	}

	function sectionExploreFor(topicId: string): ExploreEntry[] {
		return findTopicPath(tree, topicId)?.sectionExplore ?? [];
	}
</script>

{#snippet topicRow(node: TopicNode)}
	<li>
		<Card.Root
			class={[
				'cursor-default rounded-lg border bg-transparent shadow-none transition-colors',
				node.id === selectedId
					? 'border-primary/40 bg-accent/40'
					: 'border-transparent hover:bg-muted/60'
			].join(' ')}
			onclick={() => {
				if (node.id !== selectedId) selectTopic(node.id);
			}}
		>
			<div class="flex flex-wrap items-center gap-2 px-3 py-2.5">
				<button
					type="button"
					class="flex min-w-0 flex-1 cursor-default items-start gap-1.5 text-left"
					aria-expanded={node.id === selectedId}
					onclick={(event) => {
						event.stopPropagation();
						selectTopic(node.id);
					}}
				>
					<span
						class={[
							'mt-0.5 inline-block w-3 shrink-0 text-xs text-muted-foreground transition-transform duration-200',
							node.id === selectedId ? 'rotate-90' : ''
						]}
						aria-hidden="true"
					>
						›
					</span>
					<span class="min-w-0 flex-1">
						<span class="flex flex-wrap items-center gap-2">
							<span class="truncate text-sm font-medium">{node.title}</span>
							<StatusDot status={node.status} />
						</span>
						<span class="mt-0.5 block text-xs text-muted-foreground">{node.description}</span>
					</span>
				</button>
				<div class="flex flex-wrap items-center gap-1.5">
					<Button
						size="sm"
						variant={buttonVariant}
						class="h-7 cursor-default px-2.5 text-xs"
						onclick={(event: MouseEvent) => {
							event.stopPropagation();
							act('Tutoriel', node.title);
						}}
					>
						Tutoriel
					</Button>
					<Button
						size="sm"
						variant={buttonVariant}
						class="h-7 cursor-default px-2.5 text-xs"
						onclick={(event: MouseEvent) => {
							event.stopPropagation();
							act('Quiz', node.title);
						}}
					>
						Quiz
					</Button>
				</div>
			</div>

			<div
				class={[
					'grid transition-[grid-template-rows] duration-200 ease-out',
					node.id === selectedId ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
				]}
				aria-hidden={node.id !== selectedId}
				inert={node.id !== selectedId}
			>
				<div class="overflow-hidden">
					<div class="space-y-3 border-t px-3 pt-3 pb-3">
						{#if node.explore.length > 0 || sectionExploreFor(node.id).length > 0}
							<div class="flex flex-wrap items-center gap-2">
								{#each [...node.explore, ...sectionExploreFor(node.id)] as entry (entry.id)}
									{@render exploreButton(entry)}
								{/each}
							</div>
						{/if}
						<div>
							<p class="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
								Étapes du tutoriel
							</p>
							<ul class="space-y-1.5">
								{#each node.items as item (item.id)}
									<li class="rounded-md border bg-background/60 px-3 py-2 text-sm font-medium">
										{item.label}
									</li>
								{/each}
							</ul>
						</div>
					</div>
				</div>
			</div>
		</Card.Root>
	</li>
{/snippet}

{#snippet exploreButton(entry: ExploreEntry)}
	<Button
		size="sm"
		variant="outline"
		class="h-7 cursor-default px-2.5 text-xs"
		onclick={() => act('Explore', entry.label)}
	>
		Explorer · {entry.label}
	</Button>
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
			<Card.Header class="flex-row items-center gap-2 space-y-0 px-4 py-3">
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
				<div class="flex shrink-0 items-center gap-1.5">
					<Button
						size="sm"
						variant={buttonVariant}
						class="h-7 cursor-default px-2.5 text-xs"
						aria-label={`Tutoriel de section · ${section.title}`}
						title={`Tutoriel de section — enchaîne les tutoriels de « ${section.title} » et de ses sous-sections, en sautant ceux déjà faits`}
						onclick={(event: MouseEvent) => {
							event.stopPropagation();
							act('Tutoriel de section', section.title);
						}}
					>
						Tutoriel
					</Button>
					{#if section.sectionQuiz}
						<Button
							size="sm"
							variant={buttonVariant}
							class="h-7 cursor-default px-2.5 text-xs"
							aria-label={`Quiz de section · ${section.title}`}
							title={`Quiz de section — interroge tous les sujets de « ${section.title} »`}
							onclick={(event: MouseEvent) => {
								event.stopPropagation();
								act('Quiz de section', section.title);
							}}
						>
							Quiz
						</Button>
					{/if}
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
