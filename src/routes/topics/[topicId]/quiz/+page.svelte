<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import BackLink from '#lib/components/navigation/BackLink.svelte';
	import QuizFlow from '#lib/components/QuizFlow.svelte';
	import RhythmTappingQuiz from '#lib/components/rhythm/RhythmTappingQuiz.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.ts';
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
	const ownerId = $derived(topic ? topic.id : collection ? collection.topicId : '');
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
		<div class="flex flex-col gap-2">
			<BackLink
				href={resolve('/topics/[topicId]', { topicId: ownerId })}
				label={heading}
				testId="quiz-back"
			/>
			<Breadcrumb.Root aria-label={m.nav_breadcrumb()}>
				<Breadcrumb.List>
					<Breadcrumb.Item>
						<Breadcrumb.Link href={resolve('/')}>{m.nav_topics()}</Breadcrumb.Link>
					</Breadcrumb.Item>
					<Breadcrumb.Separator />
					<Breadcrumb.Item>
						<Breadcrumb.Link href={resolve('/topics/[topicId]', { topicId: ownerId })}>
							{heading}
						</Breadcrumb.Link>
					</Breadcrumb.Item>
					<Breadcrumb.Separator />
					<Breadcrumb.Item>
						<Breadcrumb.Page>{m.activity_kind_quiz()}</Breadcrumb.Page>
					</Breadcrumb.Item>
				</Breadcrumb.List>
			</Breadcrumb.Root>
		</div>
		{#if topic?.quizKind === 'rhythm-tapping'}
			<RhythmTappingQuiz mode="quiz" topicId={topic.id} />
		{:else if topic}
			<QuizFlow {topic} {catalog} />
		{:else if collection}
			<QuizFlow {collection} {catalog} mode="collection" />
		{/if}
	</div>
{/if}
