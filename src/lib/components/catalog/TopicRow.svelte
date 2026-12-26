<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		deriveTopicCompletion,
		isFavoriteTopic,
		type Topic,
		type UserData
	} from '#lib/domain/index.ts';
	import { activityDescription, topicTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import FavoriteToggle from './FavoriteToggle.svelte';
	import TopicProgressIndicators from './TopicProgressIndicators.svelte';
	import TopicStatusMenu from './TopicStatusMenu.svelte';
	import TreeAction from './TreeAction.svelte';

	let {
		topic,
		data,
		variant = 'tree',
		highlighted = false
	}: {
		topic: Topic;
		data: UserData;
		variant?: 'tree' | 'section';
		highlighted?: boolean;
	} = $props();

	const title = $derived(topicTitle(topic));
	const favorite = $derived(isFavoriteTopic(data, topic.id));
	const canMarkDone = $derived(deriveTopicCompletion(data, topic.id).canMarkDone);
	const ids = $derived({
		row: variant === 'tree' ? `topic-row-${topic.id}` : `section-topic-row-${topic.id}`,
		title: variant === 'tree' ? `topic-title-${topic.id}` : `section-topic-link-${topic.id}`,
		open: `topic-open-${topic.id}`,
		tutorial:
			variant === 'tree' ? `topic-tutorial-${topic.id}` : `section-topic-tutorial-${topic.id}`,
		quiz: variant === 'tree' ? `topic-quiz-${topic.id}` : `section-topic-quiz-${topic.id}`
	});
</script>

<li
	id={`topic-${topic.id}`}
	data-testid={ids.row}
	data-highlighted={highlighted ? 'true' : undefined}
	class={[
		'cursor-default rounded-lg border px-3 py-2.5 transition-colors',
		highlighted
			? 'border-amber-500/70 bg-amber-500/10 ring-1 ring-amber-500/40'
			: 'border-transparent hover:bg-muted/60'
	]}
>
	<div class="flex flex-col gap-2 sm:flex-row sm:items-start">
		<div class="min-w-0 flex-1">
			<div class="flex flex-wrap items-center gap-2">
				<a
					href={resolve('/topics/[topicId]', { topicId: topic.id })}
					class="min-w-0 text-sm leading-snug font-medium break-words text-foreground underline-offset-4 hover:underline"
					data-testid={ids.title}
				>
					{title}
				</a>
				<TopicProgressIndicators {data} topicId={topic.id} />
			</div>
			<p class="mt-0.5 text-xs leading-relaxed break-words text-muted-foreground">
				{activityDescription(topic.activity)}
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-1.5 sm:justify-end">
			<FavoriteToggle
				active={favorite}
				label={favorite ? m.favorite_remove({ topic: title }) : m.favorite_add({ topic: title })}
				testId={`favorite-toggle-${topic.id}`}
				onToggle={() => void userDataStore.toggleFavoriteTopic(topic.id)}
			/>
			{#if variant === 'tree'}
				<TreeAction
					{title}
					description={activityDescription(topic.activity) || title}
					ariaLabel={m.open_topic_title({ topic: title })}
					href={resolve('/topics/[topicId]', { topicId: topic.id })}
					testId={ids.open}
					onclick={(event: MouseEvent) => event.stopPropagation()}
				>
					{m.topic_action_open()}
				</TreeAction>
			{/if}
			<TreeAction
				title={m.activity_kind_tutorial()}
				description={m.topic_tutorial_description({ topic: title })}
				ariaLabel={`${m.activity_kind_tutorial()} · ${title}`}
				href={resolve('/topics/[topicId]/tutorial', { topicId: topic.id })}
				testId={ids.tutorial}
				onclick={(event: MouseEvent) => event.stopPropagation()}
			>
				{m.activity_kind_tutorial()}
			</TreeAction>
			<TreeAction
				title={m.activity_kind_quiz()}
				description={m.topic_quiz_description({ topic: title })}
				ariaLabel={`${m.activity_kind_quiz()} · ${title}`}
				href={resolve('/topics/[topicId]/quiz', { topicId: topic.id })}
				testId={ids.quiz}
				onclick={(event: MouseEvent) => event.stopPropagation()}
			>
				{m.activity_kind_quiz()}
			</TreeAction>
			<TopicStatusMenu topicId={topic.id} {canMarkDone} />
		</div>
	</div>
</li>
