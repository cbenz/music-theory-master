<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Tutorial from '#lib/components/tutorial/Tutorial.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		contentCatalog,
		getRepresentationCollection,
		getTutorialTopic
	} from '#lib/domain/index.ts';
	import { activityTitle, representationCollectionTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	const activityId = $derived(page.params.activityId ?? '');
	const topic = $derived(getTutorialTopic(contentCatalog, activityId));
	const collection = $derived(
		topic ? undefined : getRepresentationCollection(contentCatalog, activityId)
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
	<Tutorial {topic} />
{:else if collection}
	<Tutorial {collection} />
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
