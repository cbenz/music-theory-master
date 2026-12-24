<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import V2Tutorial from '#lib/components/tutorial/V2Tutorial.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		contentCatalogV2,
		getV2RepresentationCollection,
		getV2TutorialTopic
	} from '#lib/domain/index.ts';
	import { v2ActivityTitle, v2RepresentationCollectionTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	const activityId = $derived(page.params.activityId ?? '');
	const topic = $derived(getV2TutorialTopic(contentCatalogV2, activityId));
	const collection = $derived(
		topic ? undefined : getV2RepresentationCollection(contentCatalogV2, activityId)
	);
</script>

<svelte:head>
	<title>
		{topic
			? `${v2ActivityTitle(topic.activity)} · ${m.app_title()}`
			: collection
				? `${v2RepresentationCollectionTitle(collection)} · ${m.app_title()}`
				: m.activity_not_found()}
	</title>
</svelte:head>

{#if topic}
	<V2Tutorial {topic} />
{:else if collection}
	<V2Tutorial {collection} />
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
