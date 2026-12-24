<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		contentCatalogV2,
		createDefaultUserData,
		deriveV2TopicCompletion,
		getNextV2SectionTutorial,
		getV2ChildSections,
		getV2ChildTopics,
		getV2RepresentationCollectionProgress,
		getV2RepresentationCollections,
		getV2TopicPath,
		type Section,
		type V2RepresentationCollection,
		type V2Topic
	} from '#lib/domain/index.ts';
	import {
		v2ActivityDescription,
		v2RepresentationCollectionTitle,
		v2SectionTitle,
		v2TopicTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import ExplorerAction from './ExplorerAction.svelte';
	import StatusDot from './StatusDot.svelte';
	import TopicStatusMenu from './TopicStatusMenu.svelte';
	import TreeAction from './TreeAction.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const catalog = contentCatalogV2;
	const collections = $derived(getV2RepresentationCollections(catalog));
	const data = $derived(userDataStore.data ?? createDefaultUserData());
	const highlightedId = $derived(page.url.searchParams.get('highlight'));

	function allSectionIds(): string[] {
		return [...catalog.sections.map((section) => section.id), 'representations'];
	}

	function initialExpanded(): Record<string, boolean> {
		const defaults: Record<string, boolean> = {};
		for (const section of catalog.sections) {
			defaults[section.id] = ['sound-acoustics', 'notes', 'rhythm-meter'].includes(section.id);
		}
		defaults.representations = false;
		const highlight = page.url.searchParams.get('highlight');
		if (highlight) {
			const found = getV2TopicPath(catalog, highlight);
			const sectionIds = new Set(
				found.filter((node): node is Section => !('activity' in node)).map((node) => node.id)
			);
			for (const id of allSectionIds()) defaults[id] = sectionIds.has(id);
		}
		return defaults;
	}

	function expandedForHighlight(highlight: string): Record<string, boolean> {
		const next: Record<string, boolean> = {};
		for (const id of allSectionIds()) next[id] = false;
		const path = getV2TopicPath(catalog, highlight);
		for (const node of path) {
			if ('activity' in node) continue;
			next[node.id] = true;
		}
		return next;
	}

	let expanded = $state<Record<string, boolean>>(initialExpanded());

	$effect(() => {
		const highlight = highlightedId;
		if (!highlight) return;
		if (!getV2TopicPath(catalog, highlight).length) return;
		expanded = expandedForHighlight(highlight);
		void tick().then(() => {
			setTimeout(() => {
				if (typeof document === 'undefined') return;
				document.getElementById(`topic-${highlight}`)?.scrollIntoView({
					block: 'center',
					behavior: 'smooth'
				});
			}, 150);
		});
	});

	function toggleSection(id: string) {
		expanded = { ...expanded, [id]: !expanded[id] };
	}

	function setAll(value: boolean) {
		const next: Record<string, boolean> = {};
		for (const id of allSectionIds()) next[id] = value;
		expanded = next;
	}

	function isExpanded(id: string): boolean {
		return expanded[id] === true;
	}

	function topicStatus(topic: V2Topic) {
		return deriveV2TopicCompletion(data, topic.id).status;
	}

	function topicCanMarkDone(topic: V2Topic): boolean {
		return deriveV2TopicCompletion(data, topic.id).canMarkDone;
	}

	function sectionTutorialTarget(section: Section): V2Topic | undefined {
		return getNextV2SectionTutorial(catalog, data, section.id);
	}

	function collectionProgress(collection: V2RepresentationCollection) {
		return getV2RepresentationCollectionProgress(catalog, data, collection.id);
	}

	onMount(() => {
		void userDataStore.init();
	});
</script>

<div class={['space-y-4 pb-24', className]} data-testid="v2-tree">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex flex-wrap gap-2">
			<Button
				variant="outline"
				size="sm"
				class="cursor-default"
				onclick={() => setAll(true)}
				data-testid="tree-open-all"
			>
				{m.v2_tree_open_all()}
			</Button>
			<Button
				variant="outline"
				size="sm"
				class="cursor-default"
				onclick={() => setAll(false)}
				data-testid="tree-close-all"
			>
				{m.v2_tree_close_all()}
			</Button>
		</div>
	</div>

	<ul class="space-y-3">
		{#each catalog.sections as section (section.id)}
			{#if !section.parentId}
				{@render sectionNode(section, 0)}
			{/if}
		{/each}
		{#if collections.length > 0}
			{@render representationsSection()}
		{/if}
	</ul>
</div>

{#snippet topicRow(topic: V2Topic)}
	<li
		id={`topic-${topic.id}`}
		data-testid={`topic-row-${topic.id}`}
		data-highlighted={topic.id === highlightedId ? 'true' : undefined}
		class={[
			'cursor-default rounded-lg border px-3 py-2.5 transition-colors',
			topic.id === highlightedId
				? 'border-amber-500/70 bg-amber-500/10 ring-1 ring-amber-500/40'
				: 'border-transparent hover:bg-muted/60'
		].join(' ')}
	>
		<div class="flex flex-wrap items-center gap-2">
			<div class="min-w-0 flex-1">
				<div class="flex flex-wrap items-center gap-2">
					<a
						href={resolve('/topics/[topicId]', { topicId: topic.id })}
						class="truncate text-sm font-medium text-foreground underline-offset-4 hover:underline"
						data-testid={`topic-title-${topic.id}`}
					>
						{v2TopicTitle(topic)}
					</a>
					<StatusDot status={topicStatus(topic)} />
				</div>
				<p class="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
					{v2ActivityDescription(topic.activity)}
				</p>
			</div>
			<div class="flex flex-wrap items-center gap-1.5">
				<TreeAction
					title={v2TopicTitle(topic)}
					description={v2ActivityDescription(topic.activity) || v2TopicTitle(topic)}
					ariaLabel={m.v2_open_topic_title({ topic: v2TopicTitle(topic) })}
					href={resolve('/topics/[topicId]', { topicId: topic.id })}
					testId={`topic-open-${topic.id}`}
					onclick={(event: MouseEvent) => event.stopPropagation()}
				>
					{m.v2_topic_action_open()}
				</TreeAction>
				<TreeAction
					title={m.activity_kind_tutorial()}
					description={m.v2_topic_tutorial_description({ topic: v2TopicTitle(topic) })}
					ariaLabel={`${m.activity_kind_tutorial()} · ${v2TopicTitle(topic)}`}
					href={resolve('/tutorials/[activityId]', { activityId: topic.id })}
					testId={`topic-tutorial-${topic.id}`}
					onclick={(event: MouseEvent) => event.stopPropagation()}
				>
					{m.activity_kind_tutorial()}
				</TreeAction>
				<TreeAction
					title={m.activity_kind_quiz()}
					description={m.v2_topic_quiz_description({ topic: v2TopicTitle(topic) })}
					ariaLabel={`${m.activity_kind_quiz()} · ${v2TopicTitle(topic)}`}
					href={resolve('/topics/[topicId]/quiz', { topicId: topic.id })}
					testId={`topic-quiz-${topic.id}`}
					onclick={(event: MouseEvent) => event.stopPropagation()}
				>
					{m.activity_kind_quiz()}
				</TreeAction>
				{#if (topic.explore ?? []).length > 0}
					<ExplorerAction explorers={topic.explore ?? []} testId={`topic-explorer-${topic.id}`} />
				{/if}
				<TopicStatusMenu topicId={topic.id} canMarkDone={topicCanMarkDone(topic)} />
			</div>
		</div>
	</li>
{/snippet}

{#snippet representationsSection()}
	<li>
		<Card.Root
			class="cursor-default"
			data-testid="section-card-representations"
			data-expanded={isExpanded('representations') ? 'true' : 'false'}
			onclick={() => {
				if (!isExpanded('representations')) toggleSection('representations');
			}}
		>
			<Card.Header class="flex-row flex-wrap items-center gap-2 space-y-0 px-4 py-3">
				<button
					type="button"
					class="flex min-w-0 flex-1 cursor-default items-center gap-2 text-left"
					aria-expanded={isExpanded('representations')}
					data-testid="section-toggle-representations"
					onclick={(event) => {
						event.stopPropagation();
						toggleSection('representations');
					}}
				>
					<span
						class={[
							'inline-block w-3 shrink-0 text-muted-foreground transition-transform duration-200',
							isExpanded('representations') ? 'rotate-90' : ''
						]}
						aria-hidden="true"
					>
						›
					</span>
					<span class="text-base font-semibold">{m.v2_section_representations()}</span>
				</button>
			</Card.Header>
			<div
				class={[
					'grid transition-[grid-template-rows] duration-200 ease-out',
					isExpanded('representations') ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
				].join(' ')}
				aria-hidden={!isExpanded('representations')}
				inert={!isExpanded('representations')}
			>
				<div class="overflow-hidden">
					<div class="px-4 pb-4">
						<ul class="space-y-1.5">
							{#each collections as collection (collection.id)}
								<li
									data-testid={`collection-row-${collection.id}`}
									class="cursor-default rounded-lg border border-transparent px-3 py-2.5 hover:bg-muted/60"
								>
									<div class="flex flex-wrap items-center gap-2">
										<div class="min-w-0 flex-1">
											<div class="flex flex-wrap items-center gap-2">
												<a
													href={resolve('/tutorials/[activityId]', { activityId: collection.id })}
													class="truncate text-sm font-medium text-foreground underline-offset-4 hover:underline"
													data-testid={`collection-title-${collection.id}`}
												>
													{v2RepresentationCollectionTitle(collection)}
												</a>
												<StatusDot status={collectionProgress(collection).status} />
											</div>
											<p class="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
												{m.v2_collection_description()}
											</p>
										</div>
										<div class="flex flex-wrap items-center gap-1.5">
											<TreeAction
												title={m.activity_kind_tutorial()}
												description={m.v2_collection_tutorial_description({
													collection: v2RepresentationCollectionTitle(collection)
												})}
												ariaLabel={`${m.activity_kind_tutorial()} · ${v2RepresentationCollectionTitle(collection)}`}
												href={resolve('/tutorials/[activityId]', { activityId: collection.id })}
												testId={`collection-tutorial-${collection.id}`}
												onclick={(event: MouseEvent) => event.stopPropagation()}
											>
												{m.activity_kind_tutorial()}
											</TreeAction>
											<TreeAction
												title={m.activity_kind_quiz()}
												description={m.v2_collection_quiz_description({
													collection: v2RepresentationCollectionTitle(collection)
												})}
												ariaLabel={`${m.activity_kind_quiz()} · ${v2RepresentationCollectionTitle(collection)}`}
												href={resolve('/topics/[topicId]/quiz', { topicId: collection.id })}
												testId={`collection-quiz-${collection.id}`}
												onclick={(event: MouseEvent) => event.stopPropagation()}
											>
												{m.activity_kind_quiz()}
											</TreeAction>
										</div>
									</div>
								</li>
							{/each}
						</ul>
					</div>
				</div>
			</div>
		</Card.Root>
	</li>
{/snippet}

{#snippet sectionNode(section: Section, depth: number)}
	<li>
		<Card.Root
			class={['cursor-default', depth > 0 ? 'border-border/70 bg-muted/20 shadow-none' : ''].join(
				' '
			)}
			data-testid={`section-card-${section.id}`}
			data-expanded={isExpanded(section.id) ? 'true' : 'false'}
			onclick={() => {
				if (!isExpanded(section.id)) toggleSection(section.id);
			}}
		>
			<Card.Header class="flex-row flex-wrap items-center gap-2 space-y-0 px-4 py-3">
				<button
					type="button"
					class="flex min-w-0 flex-1 cursor-default items-center gap-2 text-left"
					aria-expanded={isExpanded(section.id)}
					data-testid={`section-toggle-${section.id}`}
					onclick={(event) => {
						event.stopPropagation();
						toggleSection(section.id);
					}}
				>
					<span
						class={[
							'inline-block w-3 shrink-0 text-muted-foreground transition-transform duration-200',
							isExpanded(section.id) ? 'rotate-90' : ''
						]}
						aria-hidden="true"
					>
						›
					</span>
					<span class="text-base font-semibold">{v2SectionTitle(section)}</span>
				</button>
				<div class="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
					{#if sectionTutorialTarget(section)}
						<TreeAction
							title={m.v2_section_tutorial_title()}
							description={m.v2_section_tutorial_description()}
							ariaLabel={`${m.v2_section_tutorial_title()} · ${v2SectionTitle(section)}`}
							href={resolve('/tutorials/[activityId]', {
								activityId: sectionTutorialTarget(section)!.id
							})}
							testId={`section-tutorial-${section.id}`}
							onclick={(event: MouseEvent) => event.stopPropagation()}
						>
							{m.activity_kind_tutorial()}
						</TreeAction>
					{:else if getV2ChildSections(catalog, section.id).length > 0 || getV2ChildTopics(catalog, section.id).length > 0}
						<TreeAction
							title={m.v2_section_tutorial_title()}
							description={m.v2_section_tutorial_description()}
							ariaLabel={`${m.v2_section_tutorial_title()} · ${v2SectionTitle(section)}`}
							disabled
							testId={`section-tutorial-${section.id}`}
							onclick={(event: MouseEvent) => event.stopPropagation()}
						>
							{m.activity_kind_tutorial()}
						</TreeAction>
					{/if}
					{#if section.quiz}
						<TreeAction
							title={m.v2_section_quiz_title()}
							description={m.v2_section_quiz_description()}
							ariaLabel={`${m.v2_section_quiz_title()} · ${v2SectionTitle(section)}`}
							href={resolve('/quizzes/[activityId]', { activityId: section.quiz.id })}
							testId={`section-quiz-${section.id}`}
							onclick={(event: MouseEvent) => event.stopPropagation()}
						>
							{m.activity_kind_quiz()}
						</TreeAction>
					{/if}
					{#if (section.explore ?? []).length > 0}
						<ExplorerAction
							explorers={section.explore ?? []}
							testId={`section-explorer-${section.id}`}
						/>
					{/if}
				</div>
			</Card.Header>
			<div
				class={[
					'grid transition-[grid-template-rows] duration-200 ease-out',
					isExpanded(section.id) ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
				].join(' ')}
				aria-hidden={!isExpanded(section.id)}
				inert={!isExpanded(section.id)}
			>
				<div class="overflow-hidden">
					<div class="px-4 pb-4">
						<ul class="space-y-1.5">
							{#each getV2ChildSections(catalog, section.id) as child (child.id)}
								{@render sectionNode(child, depth + 1)}
							{/each}
							{#each getV2ChildTopics(catalog, section.id) as topic (topic.id)}
								{@render topicRow(topic)}
							{/each}
						</ul>
					</div>
				</div>
			</div>
		</Card.Root>
	</li>
{/snippet}
