<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import QuizFlow from '#lib/components/QuizFlow.svelte';
	import RhythmTappingQuiz from '#lib/components/rhythm/RhythmTappingQuiz.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { contentCatalog, getRepresentationCollection, getTopic } from '#lib/domain/index.ts';
	import { representationCollectionTitle, topicTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	const topicId = $derived(page.params.topicId ?? '');
	const catalog = contentCatalog;
	const topic = $derived(getTopic(catalog, topicId));
	const collection = $derived(
		topic ? undefined : getRepresentationCollection(contentCatalog, topicId)
	);
	const heading = $derived(
		topic ? topicTitle(topic) : collection ? representationCollectionTitle(collection) : ''
	);
</script>

<svelte:head>
	<title>
		{heading ? `${heading} · ${m.activity_kind_quiz()} · ${m.app_title()}` : m.app_title()}
	</title>
</svelte:head>

{#if !topic && !collection}
	<Card.Root class="max-w-xl">
		<Card.Header>
			<Card.Title>{m.activity_not_found()}</Card.Title>
		</Card.Header>
		<Card.Content>
			<a href={resolve('/')} class={buttonVariants({ variant: 'outline' }) + ' no-underline'}>
				{m.back_to_topics()}
			</a>
		</Card.Content>
	</Card.Root>
{:else}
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
			<span aria-hidden="true">/</span>
			<span class="px-1 py-0.5 font-medium text-foreground">{heading}</span>
			<span aria-hidden="true">/</span>
			<span class="px-1 py-0.5 font-medium text-foreground">{m.activity_kind_quiz()}</span>
		</nav>
		{#if topic?.quizKind === 'rhythm-tapping'}
			<RhythmTappingQuiz mode="quiz" topicId={topic.id} />
		{:else if topic}
			<QuizFlow {topic} {catalog} />
		{:else if collection}
			<QuizFlow {collection} {catalog} mode="collection" />
		{/if}
		<div>
			<Button href={resolve('/')} variant="ghost" size="sm">{m.back_to_topics()}</Button>
		</div>
	</div>
{/if}
