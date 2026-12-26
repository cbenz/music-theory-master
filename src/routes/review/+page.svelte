<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import BackLink from '#lib/components/navigation/BackLink.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import ReviewQueue from '#lib/components/ReviewQueue.svelte';
	import {
		contentCatalog,
		createDefaultUserData,
		getDueReviewItems,
		isMixedQuizAvailable
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	const data = $derived(userDataStore.data ?? createDefaultUserData());
	const mixedAvailable = $derived(
		isMixedQuizAvailable(contentCatalog, data, new Date().toISOString())
	);
	const dueCount = $derived(
		userDataStore.data ? getDueReviewItems(userDataStore.data, new Date().toISOString()).length : 0
	);

	onMount(() => {
		void userDataStore.init();
	});
</script>

<svelte:head>
	<title>{m.review_title()} · {m.app_title()}</title>
</svelte:head>

<div class="flex flex-col gap-8" data-testid="review-shell">
	<div class="flex flex-col gap-2">
		<BackLink href={resolve('/')} label={m.back_to_topics()} testId="review-back" />
		<header class="flex flex-col gap-2">
			<h1 class="text-3xl font-semibold tracking-tight">{m.review_title()}</h1>
			<p class="max-w-3xl text-base leading-relaxed text-muted-foreground">
				{m.review_description()}
			</p>
		</header>
	</div>

	<Card.Root data-testid="mixed-quiz-card">
		<Card.Header class="gap-2">
			<Card.Title class="text-xl">{m.quiz_mixed_title()}</Card.Title>
			<Card.Description>{m.quiz_mixed_intro()}</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-wrap items-center gap-3">
			{#if mixedAvailable}
				<Button href={resolve('/review/mixed')} data-testid="quizzes-mixed-start">
					{m.home_next_quiz()}
				</Button>
			{:else}
				<p class="text-sm text-muted-foreground" data-testid="quizzes-mixed-empty">
					{m.quiz_mixed_empty()}
				</p>
			{/if}
			{#if dueCount > 0}
				<span class="text-sm text-muted-foreground" data-testid="quizzes-due-summary">
					{dueCount} · {m.nav_review()}
				</span>
			{/if}
		</Card.Content>
	</Card.Root>

	<ReviewQueue />
</div>
