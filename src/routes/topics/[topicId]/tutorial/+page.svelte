<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import BackLink from '#lib/components/navigation/BackLink.svelte';
	import Tutorial from '#lib/components/tutorial/Tutorial.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { contentCatalog, getRepresentationCollection, getTopic } from '#lib/domain/index.ts';
	import { activityTitle, representationCollectionTitle, topicTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	const topicId = $derived(page.params.topicId ?? '');
	const topic = $derived(getTopic(contentCatalog, topicId));
	const collection = $derived(
		topic ? undefined : getRepresentationCollection(contentCatalog, topicId)
	);
</script>

<svelte:head>
	<title>
		{topic
			? `${activityTitle(topic.activity)} · ${m.app_title()}`
			: collection
				? `${representationCollectionTitle(collection)} · ${m.app_title()}`
				: m.activity_not_found()}
	</title>
</svelte:head>

{#if topic}
	<div class="flex flex-col gap-4">
		<BackLink
			href={resolve('/topics/[topicId]', { topicId: topic.id })}
			label={topicTitle(topic)}
			testId="tutorial-back"
		/>
		<Tutorial {topic} />
	</div>
{:else if collection}
	<div class="flex flex-col gap-4">
		<BackLink
			href={resolve('/topics/[topicId]', { topicId: collection.topicId })}
			label={representationCollectionTitle(collection)}
			testId="tutorial-back"
		/>
		<Tutorial {collection} />
	</div>
{:else}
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
{/if}
