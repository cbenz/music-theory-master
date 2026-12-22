<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import {
		contentCatalog,
		getChildTopics,
		getRootTopics,
		getTopicActivities,
		type ContentCatalog,
		type Topic
	} from '#lib/domain/index.ts';
	import { activityKindLabel, activityTitle, layerLabel, topicTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let { class: className = '' }: { class?: string } = $props();

	const roots = getRootTopics(contentCatalog);
	const currentPath = $derived(page.url.pathname);

	function activityHref(activity: ContentCatalog['activities'][number]): string {
		if (activity.kind === 'explore') {
			return resolve('/explore/[activityId]', { activityId: activity.id });
		}
		if (activity.kind === 'tutorial') {
			return resolve('/tutorials/[activityId]', { activityId: activity.id });
		}
		return resolve('/quizzes/[activityId]', { activityId: activity.id });
	}
</script>

{#snippet branch(topic: Topic)}
	<li>
		<a
			href={resolve('/topics/[topicId]', { topicId: topic.id })}
			class="group inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground"
			aria-current={currentPath === resolve('/topics/[topicId]', { topicId: topic.id })
				? 'page'
				: undefined}
		>
			<span
				class="h-1.5 w-1.5 rounded-full bg-primary/50 transition-colors group-hover:bg-primary"
				aria-hidden="true"
			></span>
			{topicTitle(topic)}
		</a>

		{#if getChildTopics(contentCatalog, topic.id).length > 0 || getTopicActivities(contentCatalog, topic.id).length > 0}
			<ul class="mt-0.5 ml-3 space-y-0.5 border-l border-border pl-3">
				{#each getTopicActivities(contentCatalog, topic.id) as activity (activity.id)}
					<li>
						<a
							href={activity.kind === 'explore'
								? resolve('/explore/[activityId]', { activityId: activity.id })
								: activity.kind === 'tutorial'
									? resolve('/tutorials/[activityId]', { activityId: activity.id })
									: resolve('/quizzes/[activityId]', { activityId: activity.id })}
							class="flex flex-wrap items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-accent hover:text-accent-foreground aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground"
							aria-current={currentPath === activityHref(activity) ? 'page' : undefined}
						>
							<span
								class="rounded-full bg-secondary px-2 py-0.5 text-[0.68rem] font-semibold tracking-wide text-secondary-foreground uppercase"
							>
								{activityKindLabel(activity.kind)}
							</span>
							{activityTitle(activity)}
							<span class="text-[0.68rem] font-medium text-muted-foreground">
								{layerLabel(activity.layer)}
							</span>
						</a>
					</li>
				{/each}
				{#each getChildTopics(contentCatalog, topic.id) as child (child.id)}
					{@render branch(child)}
				{/each}
			</ul>
		{/if}
	</li>
{/snippet}

<nav class={className} aria-label={m.nav_topics_nav_label()}>
	<ul class="space-y-1">
		{#each roots as root (root.id)}
			{@render branch(root)}
		{/each}
	</ul>
</nav>
