<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		contentCatalog,
		createDefaultUserData,
		deriveTopicCompletion,
		getChildSections,
		getChildTopics,
		getRepresentationCollectionProgress,
		getRepresentationCollections,
		getSection,
		isFavoriteTopic,
		REPRESENTATIONS_SECTION_ID,
		type ContentCatalog,
		type UserData
	} from '#lib/domain/index.ts';
	import {
		activityDescription,
		representationCollectionTitle,
		sectionTitle,
		statusLabel,
		topicTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import ExplorerAction from './ExplorerAction.svelte';
	import FavoriteToggle from './FavoriteToggle.svelte';
	import StatusDot from './StatusDot.svelte';
	import TopicProgressIndicators from './TopicProgressIndicators.svelte';
	import TopicStatusMenu from './TopicStatusMenu.svelte';
	import TreeAction from './TreeAction.svelte';

	let {
		sectionId,
		catalog = contentCatalog,
		data
	}: {
		sectionId: string;
		catalog?: ContentCatalog;
		data?: UserData;
	} = $props();

	const resolvedData = $derived(data ?? userDataStore.data ?? createDefaultUserData());
	const isRepresentations = $derived(sectionId === REPRESENTATIONS_SECTION_ID);
	const collections = $derived(isRepresentations ? getRepresentationCollections(catalog) : []);
	const section = $derived(isRepresentations ? undefined : getSection(catalog, sectionId));
	const childSections = $derived(section ? getChildSections(catalog, section.id) : []);
	const topics = $derived(section ? getChildTopics(catalog, section.id) : []);
	const heading = $derived(
		isRepresentations ? m.section_representations() : section ? sectionTitle(section) : ''
	);

	function completionFor(topicId: string) {
		return deriveTopicCompletion(resolvedData, topicId);
	}

	function progressFor(collectionId: string) {
		return getRepresentationCollectionProgress(catalog, resolvedData, collectionId);
	}

	onMount(() => {
		if (!data) void userDataStore.init();
	});
</script>

<div class="flex flex-col gap-6 pb-16" data-testid="section-page">
	<header class="flex flex-col gap-3">
		<h1 class="text-3xl font-semibold tracking-tight">{heading}</h1>
		{#if isRepresentations}
			<p class="max-w-3xl text-sm leading-relaxed text-muted-foreground">
				{m.collection_description()}
			</p>
		{/if}
	</header>

	<div class="flex flex-wrap items-center gap-2">
		{#if section?.quiz}
			<Button
				href={resolve('/sections/[sectionId]/quiz', { sectionId: section.id })}
				data-testid="section-page-quiz"
			>
				{m.activity_kind_quiz()} · {m.section_quiz_title()}
			</Button>
		{/if}
		{#if (section?.explore ?? []).length > 0}
			<ExplorerAction explorers={section?.explore ?? []} testId="section-page-explorer" />
		{/if}
	</div>

	{#if childSections.length > 0}
		<ul class="space-y-1.5" data-testid="section-child-sections">
			{#each childSections as child (child.id)}
				<li>
					<Card.Root>
						<Card.Header class="flex-row items-center justify-between gap-2 px-4 py-3">
							<Card.Title class="text-base">
								<a
									href={resolve('/sections/[sectionId]', { sectionId: child.id })}
									class="break-words underline-offset-4 hover:underline"
									data-testid={`section-child-link-${child.id}`}
								>
									{sectionTitle(child)}
								</a>
							</Card.Title>
						</Card.Header>
					</Card.Root>
				</li>
			{/each}
		</ul>
	{/if}

	{#if topics.length > 0}
		<ul class="space-y-1.5" data-testid="section-topics">
			{#each topics as topic (topic.id)}
				<li
					data-testid={`section-topic-row-${topic.id}`}
					class="rounded-lg border border-transparent px-3 py-2.5 transition-colors hover:bg-muted/60"
				>
					<div class="flex flex-col gap-2 sm:flex-row sm:items-start">
						<div class="min-w-0 flex-1">
							<div class="flex flex-wrap items-center gap-2">
								<a
									href={resolve('/topics/[topicId]', { topicId: topic.id })}
									class="min-w-0 text-sm leading-snug font-medium break-words text-foreground underline-offset-4 hover:underline"
									data-testid={`section-topic-link-${topic.id}`}
								>
									{topicTitle(topic)}
								</a>
								<TopicProgressIndicators data={resolvedData} topicId={topic.id} />
							</div>
							<p class="mt-0.5 text-xs leading-relaxed break-words text-muted-foreground">
								{activityDescription(topic.activity)}
							</p>
						</div>
						<div class="flex flex-wrap items-center gap-1.5 sm:justify-end">
							<FavoriteToggle
								active={isFavoriteTopic(resolvedData, topic.id)}
								label={isFavoriteTopic(resolvedData, topic.id)
									? m.favorite_remove({ topic: topicTitle(topic) })
									: m.favorite_add({ topic: topicTitle(topic) })}
								testId={`favorite-toggle-${topic.id}`}
								onToggle={() => void userDataStore.toggleFavoriteTopic(topic.id)}
							/>
							<TreeAction
								title={m.activity_kind_tutorial()}
								description={m.topic_tutorial_description({ topic: topicTitle(topic) })}
								ariaLabel={`${m.activity_kind_tutorial()} · ${topicTitle(topic)}`}
								href={resolve('/topics/[topicId]/tutorial', { topicId: topic.id })}
								testId={`section-topic-tutorial-${topic.id}`}
							>
								{m.activity_kind_tutorial()}
							</TreeAction>
							<TreeAction
								title={m.activity_kind_quiz()}
								description={m.topic_quiz_description({ topic: topicTitle(topic) })}
								ariaLabel={`${m.activity_kind_quiz()} · ${topicTitle(topic)}`}
								href={resolve('/topics/[topicId]/quiz', { topicId: topic.id })}
								testId={`section-topic-quiz-${topic.id}`}
							>
								{m.activity_kind_quiz()}
							</TreeAction>
							<TopicStatusMenu
								topicId={topic.id}
								canMarkDone={completionFor(topic.id).canMarkDone}
							/>
						</div>
					</div>
				</li>
			{/each}
		</ul>
	{/if}

	{#if isRepresentations}
		<ul class="space-y-1.5" data-testid="section-topics">
			{#each collections as collection (collection.id)}
				<li
					data-testid={`section-topic-row-${collection.topicId}`}
					class="rounded-lg border border-transparent px-3 py-2.5 transition-colors hover:bg-muted/60"
				>
					<div class="flex flex-col gap-2 sm:flex-row sm:items-start">
						<div class="min-w-0 flex-1">
							<div class="flex flex-wrap items-center gap-2">
								<a
									href={resolve('/topics/[topicId]', { topicId: collection.topicId })}
									class="min-w-0 text-sm leading-snug font-medium break-words text-foreground underline-offset-4 hover:underline"
									data-testid={`section-topic-link-${collection.topicId}`}
								>
									{representationCollectionTitle(collection)}
								</a>
								<StatusDot status={progressFor(collection.id).status} />
								<span class="text-xs text-muted-foreground">
									{statusLabel(progressFor(collection.id).status)}
								</span>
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
								href={resolve('/topics/[topicId]/tutorial', { topicId: collection.topicId })}
								testId={`section-topic-tutorial-${collection.topicId}`}
							>
								{m.activity_kind_tutorial()}
							</TreeAction>
							<TreeAction
								title={m.activity_kind_quiz()}
								description={m.collection_quiz_description({
									collection: representationCollectionTitle(collection)
								})}
								href={resolve('/topics/[topicId]/quiz', { topicId: collection.topicId })}
								testId={`section-topic-quiz-${collection.topicId}`}
							>
								{m.activity_kind_quiz()}
							</TreeAction>
						</div>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</div>
