<script lang="ts">
	import { tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as NativeSelect from '#lib/components/ui/native-select/index.ts';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import {
		contentCatalog,
		createDefaultUserData,
		getNextSectionTutorial,
		getChildSections,
		getChildTopics,
		getRepresentationCollection,
		getRepresentationCollectionProgress,
		getRepresentationCollections,
		getSectionPath,
		getTopicPath,
		matchesTopicFilter,
		REPRESENTATIONS_SECTION_ID,
		type FavoriteStatusFilter,
		type Section,
		type RepresentationCollection,
		type Topic,
		type TopicListFilter,
		type UserData
	} from '#lib/domain/index.ts';
	import { representationCollectionTitle, sectionTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getClockPort } from '#lib/audio/clock.ts';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import ExplorerAction from './ExplorerAction.svelte';
	import CollapsibleSectionCard from './CollapsibleSectionCard.svelte';
	import StatusDot from './StatusDot.svelte';
	import TopicRow from './TopicRow.svelte';
	import TreeAction from './TreeAction.svelte';

	let {
		catalog = contentCatalog,
		data,
		highlightId,
		class: className = ''
	}: {
		catalog?: typeof contentCatalog;
		data?: UserData;
		highlightId?: string | null;
		class?: string;
	} = $props();

	const clock = getClockPort();
	const collections = $derived(getRepresentationCollections(catalog));
	const resolvedData = $derived(data ?? userDataStore.data ?? createDefaultUserData());
	const highlightedId = $derived(
		highlightId !== undefined ? highlightId : page.url.searchParams.get('highlight')
	);
	let favoritesOnly = $state(false);
	let statusFilter = $state<string>('all');
	const filter = $derived<TopicListFilter>({
		favoritesOnly,
		status: statusFilter as FavoriteStatusFilter
	});
	const filterActive = $derived(filter.favoritesOnly || filter.status !== 'all');
	const visibleCollections = $derived(
		collections.filter((collection) =>
			matchesTopicFilter(
				resolvedData,
				collection.topicId,
				filter,
				collectionProgress(collection).status
			)
		)
	);
	const hasVisibleSections = $derived(
		!filterActive ||
			catalog.sections.some((section) => !section.parentId && sectionMatches(section)) ||
			(collections.length > 0 && visibleCollections.length > 0)
	);

	function allSectionIds(): string[] {
		const ids = [...catalog.sections.map((section) => section.id)];
		if (collections.length > 0 && !ids.includes(REPRESENTATIONS_SECTION_ID)) {
			ids.push(REPRESENTATIONS_SECTION_ID);
		}
		return ids;
	}

	function highlightSectionIds(highlight: string): string[] {
		const topicPath = getTopicPath(catalog, highlight);
		if (topicPath.length > 0) {
			return [
				...new Set(
					topicPath.filter((node): node is Section => !('activity' in node)).map((node) => node.id)
				)
			];
		}
		const sectionPath = getSectionPath(catalog, highlight);
		if (sectionPath.length > 0) return sectionPath.map((section) => section.id);
		if (getRepresentationCollection(catalog, highlight)) return [REPRESENTATIONS_SECTION_ID];
		return [];
	}

	function initialExpanded(): Record<string, boolean> {
		const defaults: Record<string, boolean> = {};
		for (const section of catalog.sections) {
			defaults[section.id] = section.defaultExpanded === true;
		}
		defaults[REPRESENTATIONS_SECTION_ID] = false;
		const highlight = highlightedId;
		if (highlight) {
			const sectionIds = new Set(highlightSectionIds(highlight));
			if (sectionIds.size > 0) {
				for (const id of allSectionIds()) defaults[id] = sectionIds.has(id);
			}
		}
		return defaults;
	}

	function expandedForHighlight(highlight: string): Record<string, boolean> {
		const next: Record<string, boolean> = {};
		for (const id of allSectionIds()) next[id] = false;
		for (const id of highlightSectionIds(highlight)) next[id] = true;
		return next;
	}

	let expanded = $state<Record<string, boolean>>(initialExpanded());

	$effect(() => {
		const highlight = highlightedId;
		if (!highlight) return;
		const sectionIds = highlightSectionIds(highlight);
		if (sectionIds.length === 0) return;
		expanded = expandedForHighlight(highlight);
		void tick().then(() => {
			clock.setTimeout(() => {
				if (typeof document === 'undefined') return;
				const target =
					document.getElementById(`topic-${highlight}`) ??
					document.getElementById(`section-${highlight}`);
				target?.scrollIntoView({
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
		return filterActive || expanded[id] === true;
	}

	function visibleTopics(sectionId: string): Topic[] {
		return getChildTopics(catalog, sectionId).filter((topic) =>
			matchesTopicFilter(resolvedData, topic.id, filter)
		);
	}

	function sectionMatches(section: Section): boolean {
		if (!filterActive) return true;
		if (visibleTopics(section.id).length > 0) return true;
		return getChildSections(catalog, section.id).some((child) => sectionMatches(child));
	}

	function sectionTutorialTarget(section: Section): Topic | undefined {
		return getNextSectionTutorial(catalog, resolvedData, section.id);
	}

	function collectionProgress(collection: RepresentationCollection) {
		return getRepresentationCollectionProgress(catalog, resolvedData, collection.id);
	}
</script>

<div class={['space-y-4 pb-24', className]} data-testid="tree">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex flex-wrap gap-2">
			<Button
				variant="outline"
				size="sm"
				class="cursor-default"
				onclick={() => setAll(true)}
				data-testid="tree-open-all"
			>
				{m.tree_open_all()}
			</Button>
			<Button
				variant="outline"
				size="sm"
				class="cursor-default"
				onclick={() => setAll(false)}
				data-testid="tree-close-all"
			>
				{m.tree_close_all()}
			</Button>
		</div>
		<div
			class="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border bg-secondary/50 px-3 py-2"
			role="group"
			aria-label={m.tree_filter_label()}
			data-testid="tree-filter"
		>
			<label
				for="tree-filter-favorites-switch"
				class="flex items-center gap-2 text-sm font-medium text-foreground"
			>
				<Switch
					id="tree-filter-favorites-switch"
					bind:checked={favoritesOnly}
					data-testid="tree-filter-favorites"
				/>
				<span>{m.tree_filter_favorites()}</span>
			</label>
			<span class="hidden h-4 w-px bg-border sm:block" aria-hidden="true"></span>
			<label class="flex items-center gap-2 text-sm text-muted-foreground">
				<span>{m.tree_filter_status()}</span>
				<NativeSelect.Root
					bind:value={statusFilter}
					class="h-8 w-auto bg-card"
					aria-label={m.tree_filter_status()}
					data-testid="tree-filter-status"
				>
					<option value="all">{m.tree_filter_status_all()}</option>
					<option value="not-started">{m.status_not_started()}</option>
					<option value="in-progress">{m.status_in_progress()}</option>
					<option value="done">{m.status_done()}</option>
				</NativeSelect.Root>
			</label>
		</div>
	</div>

	{#if !hasVisibleSections}
		<p class="text-sm text-muted-foreground" data-testid="tree-filter-empty">
			{m.tree_filter_empty()}
		</p>
	{:else}
		<ul class="space-y-3">
			{#each catalog.sections as section (section.id)}
				{#if !section.parentId && sectionMatches(section)}
					{@render sectionNode(section, 0)}
				{/if}
			{/each}
			{#if collections.length > 0 && (!filterActive || visibleCollections.length > 0)}
				{@render representationsSection()}
			{/if}
		</ul>
	{/if}
</div>

{#snippet topicRow(topic: Topic)}
	<TopicRow {topic} data={resolvedData} variant="tree" highlighted={topic.id === highlightedId} />
{/snippet}

{#snippet representationsSection()}
	<li>
		<CollapsibleSectionCard
			sectionId={REPRESENTATIONS_SECTION_ID}
			title={m.section_representations()}
			testIdPrefix="representations"
			expanded={isExpanded(REPRESENTATIONS_SECTION_ID)}
			highlighted={highlightedId === REPRESENTATIONS_SECTION_ID}
			onToggle={() => toggleSection(REPRESENTATIONS_SECTION_ID)}
		>
			{#snippet content()}
				<ul class="space-y-1.5">
					{#each visibleCollections as collection (collection.id)}
						<li
							id={`topic-${collection.topicId}`}
							data-testid={`collection-row-${collection.id}`}
							data-highlighted={collection.topicId === highlightedId ? 'true' : undefined}
							class={[
								'cursor-default rounded-lg border px-3 py-2.5 transition-colors',
								collection.topicId === highlightedId
									? 'border-amber-500/70 bg-amber-500/10 ring-1 ring-amber-500/40'
									: 'border-transparent hover:bg-muted/60'
							]}
						>
							<div class="flex flex-col gap-2 sm:flex-row sm:items-start">
								<div class="min-w-0 flex-1">
									<div class="flex flex-wrap items-center gap-2">
										<a
											href={resolve('/topics/[topicId]', { topicId: collection.topicId })}
											class="min-w-0 text-sm leading-snug font-medium break-words text-foreground underline-offset-4 hover:underline"
											data-testid={`collection-title-${collection.id}`}
										>
											{representationCollectionTitle(collection)}
										</a>
										<StatusDot status={collectionProgress(collection).status} />
									</div>
									<p class="mt-0.5 text-xs leading-relaxed break-words text-muted-foreground">
										{m.collection_description()}
									</p>
								</div>
								<div class="flex flex-wrap items-center gap-1.5 sm:justify-end">
									<TreeAction
										title={m.activity_kind_tutorial()}
										description={m.collection_tutorial_description({
											collection: representationCollectionTitle(collection)
										})}
										ariaLabel={`${m.activity_kind_tutorial()} · ${representationCollectionTitle(collection)}`}
										href={resolve('/topics/[topicId]/tutorial', {
											topicId: collection.topicId
										})}
										testId={`collection-tutorial-${collection.id}`}
										onclick={(event: MouseEvent) => event.stopPropagation()}
									>
										{m.activity_kind_tutorial()}
									</TreeAction>
									<TreeAction
										title={m.activity_kind_quiz()}
										description={m.collection_quiz_description({
											collection: representationCollectionTitle(collection)
										})}
										ariaLabel={`${m.activity_kind_quiz()} · ${representationCollectionTitle(collection)}`}
										href={resolve('/topics/[topicId]/quiz', {
											topicId: collection.topicId
										})}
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
			{/snippet}
		</CollapsibleSectionCard>
	</li>
{/snippet}

{#snippet sectionNode(section: Section, depth: number)}
	<li>
		<CollapsibleSectionCard
			sectionId={section.id}
			title={sectionTitle(section)}
			testIdPrefix={section.id}
			expanded={isExpanded(section.id)}
			highlighted={highlightedId === section.id}
			{depth}
			onToggle={() => toggleSection(section.id)}
		>
			{#snippet actions()}
				{#if sectionTutorialTarget(section)}
					<TreeAction
						title={m.section_tutorial_title()}
						description={m.section_tutorial_description()}
						ariaLabel={`${m.section_tutorial_title()} · ${sectionTitle(section)}`}
						href={resolve('/topics/[topicId]/tutorial', {
							topicId: sectionTutorialTarget(section)!.id
						})}
						testId={`section-tutorial-${section.id}`}
						onclick={(event: MouseEvent) => event.stopPropagation()}
					>
						{m.activity_kind_tutorial()}
					</TreeAction>
				{:else if getChildSections(catalog, section.id).length > 0 || getChildTopics(catalog, section.id).length > 0}
					<TreeAction
						title={m.section_tutorial_title()}
						description={m.section_tutorial_description()}
						ariaLabel={`${m.section_tutorial_title()} · ${sectionTitle(section)}`}
						disabled
						testId={`section-tutorial-${section.id}`}
						onclick={(event: MouseEvent) => event.stopPropagation()}
					>
						{m.activity_kind_tutorial()}
					</TreeAction>
				{/if}
				{#if section.quiz}
					<TreeAction
						title={m.section_quiz_title()}
						description={m.section_quiz_description()}
						ariaLabel={`${m.section_quiz_title()} · ${sectionTitle(section)}`}
						href={resolve('/sections/[sectionId]/quiz', { sectionId: section.id })}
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
			{/snippet}
			{#snippet content()}
				<ul class="space-y-1.5">
					{#each getChildSections(catalog, section.id) as child (child.id)}
						{#if sectionMatches(child)}
							{@render sectionNode(child, depth + 1)}
						{/if}
					{/each}
					{#each visibleTopics(section.id) as topic (topic.id)}
						{@render topicRow(topic)}
					{/each}
				</ul>
			{/snippet}
		</CollapsibleSectionCard>
	</li>
{/snippet}
