<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		contentCatalog,
		createDefaultUserData,
		listFavoriteTopics,
		listStarredCustomQuizzes,
		type ContentCatalog,
		type UserData
	} from '#lib/domain/index.ts';
	import { activityDescription, formatScoreOn10, topicTitle } from '#lib/i18n/labels.ts';
	import { customQuizGeneratorSummary, customQuizTitle } from '#lib/i18n/custom-quiz-labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import FavoriteToggle from './FavoriteToggle.svelte';
	import TopicProgressIndicators from './TopicProgressIndicators.svelte';

	let {
		catalog = contentCatalog,
		data
	}: {
		catalog?: ContentCatalog;
		data?: UserData;
	} = $props();

	const resolvedData = $derived(data ?? userDataStore.data ?? createDefaultUserData());
	const topics = $derived(listFavoriteTopics(catalog, resolvedData));
	const customQuizzes = $derived(listStarredCustomQuizzes(resolvedData));

	onMount(() => {
		if (!data) void userDataStore.init();
	});
</script>

<div class="flex flex-col gap-8" data-testid="favorites-content">
	<section class="flex flex-col gap-3" data-testid="favorites-topics-section">
		<h2 class="text-xl font-semibold tracking-tight">{m.favorites_topics_section()}</h2>
		{#if topics.length === 0}
			<Card.Root>
				<Card.Content class="py-6">
					<p class="text-sm text-muted-foreground" data-testid="favorites-empty">
						{m.favorites_empty()}
					</p>
				</Card.Content>
			</Card.Root>
		{:else}
			<ul class="space-y-1.5" data-testid="favorites-topics-list">
				{#each topics as topic (topic.id)}
					<li
						data-testid={`favorite-topic-${topic.id}`}
						class="rounded-lg border border-transparent px-3 py-2.5 transition-colors hover:bg-muted/60"
					>
						<div class="flex flex-wrap items-center gap-2">
							<div class="min-w-0 flex-1">
								<div class="flex flex-wrap items-center gap-2">
									<a
										href={resolve('/topics/[topicId]', { topicId: topic.id })}
										class="truncate text-sm font-medium text-foreground underline-offset-4 hover:underline"
										data-testid={`favorite-topic-link-${topic.id}`}
									>
										{topicTitle(topic)}
									</a>
									<TopicProgressIndicators data={resolvedData} topicId={topic.id} />
								</div>
								<p class="mt-0.5 text-xs text-muted-foreground">
									{activityDescription(topic.activity)}
								</p>
							</div>
							<FavoriteToggle
								active={true}
								label={m.favorite_remove({ topic: topicTitle(topic) })}
								testId={`favorite-toggle-${topic.id}`}
								onToggle={() => void userDataStore.toggleFavoriteTopic(topic.id)}
							/>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section class="flex flex-col gap-3" data-testid="favorites-custom-quizzes-section">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h2 class="text-xl font-semibold tracking-tight">
				{m.favorites_custom_quizzes_section()}
			</h2>
			<Button
				variant="outline"
				size="sm"
				href={resolve('/custom-quiz/create')}
				data-testid="favorites-build-custom-quiz"
			>
				{m.custom_quiz_create_link()}
			</Button>
		</div>
		{#if customQuizzes.length === 0}
			<Card.Root>
				<Card.Content class="py-6">
					<p
						class="text-sm text-muted-foreground"
						data-testid="favorites-custom-quizzes-placeholder"
					>
						{m.favorites_custom_quizzes_placeholder()}
					</p>
				</Card.Content>
			</Card.Root>
		{:else}
			<ul class="space-y-1.5" data-testid="favorites-custom-quizzes-list">
				{#each customQuizzes as quiz (quiz.id)}
					<li
						data-testid={`favorite-custom-quiz-${quiz.id}`}
						class="rounded-lg border border-transparent px-3 py-2.5 transition-colors hover:bg-muted/60"
					>
						<div class="flex flex-wrap items-center gap-2">
							<div class="min-w-0 flex-1">
								<!-- eslint-disable svelte/no-navigation-without-resolve -->
								<a
									href={`${resolve('/custom-quiz')}?quiz=${encodeURIComponent(quiz.id)}`}
									class="truncate text-sm font-medium text-foreground underline-offset-4 hover:underline"
									data-testid={`favorite-custom-quiz-link-${quiz.id}`}
								>
									{customQuizTitle(quiz.config)}
								</a>
								<!-- eslint-enable svelte/no-navigation-without-resolve -->
								<p class="mt-0.5 text-xs text-muted-foreground">
									{customQuizGeneratorSummary(quiz.config)} · {quiz.config.length}
									{m.custom_quiz_summary_length().toLowerCase()} ·
									{quiz.stats.bestScore !== undefined
										? m.score_on_10({ score: formatScoreOn10(quiz.stats.bestScore) })
										: m.quiz_stat_never()}
								</p>
							</div>
							<FavoriteToggle
								active={true}
								label={m.custom_quiz_unstar()}
								testId={`custom-quiz-favorite-toggle-${quiz.id}`}
								onToggle={() => void userDataStore.unstarCustomQuiz(quiz.id)}
							/>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>
