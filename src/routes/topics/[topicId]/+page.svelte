<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import TopicTree from '#lib/components/TopicTree.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		contentCatalog,
		deriveTopicLayers,
		getChildTopics,
		getTopic,
		getTopicActivities,
		getTopicPath
	} from '#lib/domain/index.ts';
	import { activityKindLabel, activityTitle, layerLabel, topicTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	const topic = $derived(getTopic(contentCatalog, page.params.topicId ?? ''));
	const path = $derived(topic ? getTopicPath(contentCatalog, topic.id) : []);
	const children = $derived(topic ? getChildTopics(contentCatalog, topic.id) : []);
	const activities = $derived(topic ? getTopicActivities(contentCatalog, topic.id) : []);
	const layers = $derived(topic ? deriveTopicLayers(contentCatalog, topic.id) : []);
</script>

<svelte:head>
	<title>{topic ? `${topicTitle(topic)} · ${m.app_title()}` : m.app_title()}</title>
</svelte:head>

{#if !topic}
	<Card.Root class="max-w-xl">
		<Card.Header>
			<Card.Title>{m.topic_not_found()}</Card.Title>
		</Card.Header>
		<Card.Content>
			<a href={resolve('/')} class={buttonVariants({ variant: 'outline' }) + ' no-underline'}>
				{m.back_to_topics()}
			</a>
		</Card.Content>
	</Card.Root>
{:else}
	<div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
		<div class="flex flex-col gap-6">
			<nav
				aria-label="Breadcrumb"
				class="flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
			>
				<a
					href={resolve('/')}
					class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
				>
					{m.nav_topics()}
				</a>
				{#each path as ancestor (ancestor.id)}
					<span aria-hidden="true">/</span>
					{#if ancestor.id === topic.id}
						<span class="px-1 py-0.5 font-medium text-foreground">{topicTitle(ancestor)}</span>
					{:else}
						<a
							href={resolve('/topics/[topicId]', { topicId: ancestor.id })}
							class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
						>
							{topicTitle(ancestor)}
						</a>
					{/if}
				{/each}
			</nav>

			<header class="flex flex-col gap-2">
				<h1 class="text-3xl font-semibold tracking-tight">{topicTitle(topic)}</h1>
				{#if layers.length > 0}
					<div class="flex flex-wrap gap-2">
						{#each layers as layer (layer)}
							<span
								class="rounded-full border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
							>
								{layerLabel(layer)}
							</span>
						{/each}
					</div>
				{/if}
			</header>

			<section class="flex flex-col gap-3">
				<h2 class="text-lg font-semibold">{m.activities_heading()}</h2>
				{#if activities.length === 0}
					<Card.Root>
						<Card.Content class="pt-6 text-sm text-muted-foreground">
							{m.no_activities()}
						</Card.Content>
					</Card.Root>
				{:else}
					<div class="grid gap-3 sm:grid-cols-2">
						{#each activities as activity (activity.id)}
							<Card.Root>
								<Card.Header class="gap-2">
									<div class="flex items-center gap-2">
										<span
											class="rounded-full bg-secondary px-2 py-0.5 text-[0.68rem] font-semibold tracking-wide text-secondary-foreground uppercase"
										>
											{activityKindLabel(activity.kind)}
										</span>
										<span class="text-xs text-muted-foreground">{layerLabel(activity.layer)}</span>
									</div>
									<Card.Title class="text-lg">{activityTitle(activity)}</Card.Title>
								</Card.Header>
								<Card.Footer>
									<a
										href={activity.kind === 'explore'
											? resolve('/explore/[activityId]', { activityId: activity.id })
											: activity.kind === 'tutorial'
												? resolve('/tutorials/[activityId]', { activityId: activity.id })
												: resolve('/quizzes/[activityId]', { activityId: activity.id })}
										class={buttonVariants({ variant: 'default', size: 'sm' }) + ' no-underline'}
									>
										{m.open_activity()}
									</a>
								</Card.Footer>
							</Card.Root>
						{/each}
					</div>
				{/if}
			</section>

			{#if children.length > 0}
				<section class="flex flex-col gap-3">
					<h2 class="text-lg font-semibold">{m.subtopics_heading()}</h2>
					<div class="grid gap-3 sm:grid-cols-2">
						{#each children as child (child.id)}
							<a
								href={resolve('/topics/[topicId]', { topicId: child.id })}
								class="group rounded-xl border bg-card p-4 text-card-foreground no-underline shadow-sm transition-colors hover:bg-accent"
							>
								<div class="flex items-center justify-between gap-2">
									<span class="font-medium">{topicTitle(child)}</span>
									<span
										class="text-sm text-muted-foreground transition-transform group-hover:translate-x-0.5"
									>
										→
									</span>
								</div>
							</a>
						{/each}
					</div>
				</section>
			{/if}
		</div>

		<aside class="h-fit rounded-xl border bg-card/70 p-4 shadow-sm">
			<h2 class="mb-3 px-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
				{m.nav_topics()}
			</h2>
			<TopicTree />
		</aside>
	</div>
{/if}
