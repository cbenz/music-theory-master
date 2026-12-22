<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import LayerBadge from '#lib/components/LayerBadge.svelte';
	import TopicTree from '#lib/components/TopicTree.svelte';
	import TraditionBadge from '#lib/components/TraditionBadge.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		contentCatalog,
		createDefaultUserData,
		deriveActivityStatus,
		deriveTopicLayers,
		deriveTopicProgress,
		filterActivitiesByLayer,
		filterTopicsByLayer,
		getChildTopics,
		getTopic,
		getTopicActivities,
		getTopicPath,
		isLayer,
		LAYERS,
		type Activity,
		type ActivityStatus,
		type Layer,
		type LayerFilter
	} from '#lib/domain/index.ts';
	import {
		activityKindLabel,
		activityStatusLabel,
		activityTitle,
		layerLabel,
		progressStatusLabel,
		topicTitle
	} from '#lib/i18n/labels.ts';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import { m } from '#lib/paraglide/messages.js';

	const topic = $derived(getTopic(contentCatalog, page.params.topicId ?? ''));
	const path = $derived(topic ? getTopicPath(contentCatalog, topic.id) : []);
	let filter = $state<LayerFilter>(parseLayerFilter(page.url.searchParams.get('layer')));
	const children = $derived(
		topic
			? filterTopicsByLayer(contentCatalog, getChildTopics(contentCatalog, topic.id), filter)
			: []
	);
	const activities = $derived(
		topic ? filterActivitiesByLayer(contentCatalog, topic.id, filter) : []
	);
	const layers = $derived(topic ? deriveTopicLayers(contentCatalog, topic.id) : []);
	const data = $derived(userDataStore.data ?? createDefaultUserData());
	const topicProgress = $derived(
		topic ? deriveTopicProgress(contentCatalog, data, topic.id) : undefined
	);
	const activityStatuses = $derived(
		new Map<Activity['id'], ActivityStatus>(
			(topic ? getTopicActivities(contentCatalog, topic.id) : []).map((activity) => [
				activity.id,
				deriveActivityStatus(activity, data)
			])
		)
	);
	const childProgresses = $derived(
		new Map(
			(topic ? getChildTopics(contentCatalog, topic.id) : []).map((child) => [
				child.id,
				deriveTopicProgress(contentCatalog, data, child.id)
			])
		)
	);

	const filterOptions = $derived.by((): { value: LayerFilter; label: string }[] => [
		{ value: 'all', label: m.layer_filter_all() },
		...LAYERS.map((layer) => ({ value: layer, label: layerLabel(layer) }))
	]);

	function parseLayerFilter(value: string | null): LayerFilter {
		return isLayer(value) ? value : 'all';
	}

	function setLayerFilter(next: LayerFilter) {
		filter = next;
	}

	function childLayers(topicId: string): Layer[] {
		return deriveTopicLayers(contentCatalog, topicId);
	}

	function statusFor(activity: Activity): ActivityStatus {
		return activityStatuses.get(activity.id) ?? 'not-started';
	}

	function childStatus(topicId: string) {
		return (
			childProgresses.get(topicId) ?? {
				status: 'not-started' as const,
				completed: 0,
				total: 0
			}
		);
	}

	function statusDotClass(status: ActivityStatus): string {
		if (status === 'done') return 'bg-emerald-500';
		if (status === 'in-progress') return 'bg-amber-500';
		if (status === 'visited') return 'bg-sky-500';
		return 'bg-muted-foreground/40';
	}

	function activityStatusBadgeClass(status: ActivityStatus): string {
		if (status === 'done') return 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300';
		if (status === 'in-progress') return 'border-amber-500/40 text-amber-700 dark:text-amber-300';
		if (status === 'visited') return 'border-sky-500/40 text-sky-700 dark:text-sky-300';
		return 'text-muted-foreground';
	}

	function activityCardClass(status: ActivityStatus): string {
		if (status === 'done') return 'border-emerald-500/40 bg-emerald-500/[0.04]';
		if (status === 'in-progress') return 'border-amber-500/40 bg-amber-500/[0.04]';
		if (status === 'visited') return 'border-sky-500/40 bg-sky-500/[0.04]';
		return 'border-dashed bg-card/60';
	}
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
				aria-label={m.nav_breadcrumb()}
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

			<header class="flex flex-col gap-3">
				<h1 class="text-3xl font-semibold tracking-tight">{topicTitle(topic)}</h1>
				{#if layers.length > 0 || topic.tradition || topicProgress}
					<div class="flex flex-wrap items-center gap-2">
						{#each layers as layer (layer)}
							<LayerBadge {layer} />
						{/each}
						{#if topic.tradition}
							<TraditionBadge tradition={topic.tradition} />
						{/if}
						{#if topicProgress}
							<span
								class="inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-0.5 text-xs font-medium"
								data-testid="topic-status"
								data-status={topicProgress.status}
							>
								<span
									class={[
										'inline-block h-2 w-2 rounded-full',
										statusDotClass(topicProgress.status)
									]}
									aria-hidden="true"
								></span>
								{progressStatusLabel(topicProgress.status)}
							</span>
						{/if}
					</div>
				{/if}
				{#if topicProgress}
					<div
						class="flex flex-col gap-2 rounded-xl border bg-card/70 p-4"
						data-testid="topic-progress"
					>
						<div class="flex flex-wrap items-center justify-between gap-2 text-sm">
							<span class="font-medium">{m.topic_progress_heading()}</span>
							<span class="text-muted-foreground tabular-nums" data-testid="topic-completion">
								{topicProgress.completed} / {topicProgress.total}
								<span class="sr-only">{m.topic_progress_scored()}</span>
							</span>
						</div>
						{#if topicProgress.total > 0}
							<div class="h-2 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
								<div
									class={[
										'h-full rounded-full transition-[width]',
										topicProgress.status === 'done' ? 'bg-emerald-500' : 'bg-primary'
									]}
									style={`width: ${(topicProgress.completed / topicProgress.total) * 100}%`}
								></div>
							</div>
						{/if}
						<p class="text-xs text-muted-foreground">
							{#if topicProgress.total === 0}
								{m.topic_progress_explore_only()}
							{:else if topicProgress.status === 'done'}
								{m.topic_progress_complete()}
							{:else}
								{m.topic_progress_scored()}
							{/if}
						</p>
					</div>
				{/if}
				<fieldset class="flex flex-wrap items-center gap-2">
					<legend class="sr-only">{m.layer_filter_label()}</legend>
					<span class="text-sm font-medium text-muted-foreground" aria-hidden="true">
						{m.layer_filter_label()}
					</span>
					<div class="flex flex-wrap gap-1" role="group" aria-label={m.layer_filter_label()}>
						{#each filterOptions as option (option.value)}
							<button
								type="button"
								class={[
									'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
									filter === option.value
										? 'border-primary bg-primary text-primary-foreground'
										: 'bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground'
								]}
								aria-pressed={filter === option.value}
								onclick={() => setLayerFilter(option.value)}
							>
								{option.label}
							</button>
						{/each}
					</div>
				</fieldset>
			</header>

			<section class="flex flex-col gap-3">
				<h2 class="text-lg font-semibold">{m.activities_heading()}</h2>
				{#if activities.length === 0}
					<Card.Root>
						<Card.Content class="pt-6 text-sm text-muted-foreground">
							{filter === 'all' ? m.no_activities() : m.no_activities_for_layer()}
						</Card.Content>
					</Card.Root>
				{:else}
					<div class="grid gap-3 sm:grid-cols-2">
						{#each activities as activity (activity.id)}
							<Card.Root class={activityCardClass(statusFor(activity))}>
								<Card.Header class="gap-2">
									<div class="flex flex-wrap items-center gap-2">
										<span
											class="rounded-full bg-secondary px-2 py-0.5 text-[0.68rem] font-semibold tracking-wide text-secondary-foreground uppercase"
										>
											{activityKindLabel(activity.kind)}
										</span>
										<span
											class={[
												'inline-flex items-center gap-1.5 rounded-full border bg-card px-2 py-0.5 text-xs font-medium',
												activityStatusBadgeClass(statusFor(activity))
											]}
											data-testid="activity-status"
											data-status={statusFor(activity)}
										>
											<span
												class={[
													'inline-block h-2 w-2 rounded-full',
													statusDotClass(statusFor(activity))
												]}
												aria-hidden="true"
											></span>
											{activityStatusLabel(activity, statusFor(activity))}
										</span>
										<LayerBadge layer={activity.layer} />
										{#if activity.tradition}
											<TraditionBadge tradition={activity.tradition} />
										{/if}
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
								<div class="flex items-start justify-between gap-2">
									<div class="flex flex-col gap-2">
										<span class="font-medium">{topicTitle(child)}</span>
										<div class="flex flex-wrap items-center gap-1.5">
											<span
												class="inline-flex items-center gap-1.5 rounded-full border bg-card px-2 py-0.5 text-xs font-medium"
												data-testid="subtopic-status"
												data-status={childStatus(child.id).status}
											>
												<span
													class={[
														'inline-block h-2 w-2 rounded-full',
														statusDotClass(childStatus(child.id).status)
													]}
													aria-hidden="true"
												></span>
												{progressStatusLabel(childStatus(child.id).status)}
												{#if childStatus(child.id).total > 0}
													<span class="text-muted-foreground tabular-nums">
														{childStatus(child.id).completed} / {childStatus(child.id).total}
													</span>
												{/if}
											</span>
											{#each childLayers(child.id) as layer (layer)}
												<LayerBadge {layer} />
											{/each}
											{#if child.tradition}
												<TraditionBadge tradition={child.tradition} />
											{/if}
										</div>
									</div>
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
