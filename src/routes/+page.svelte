<script lang="ts">
	import TopicTree from '#lib/components/TopicTree.svelte';
	import { contentCatalog, getActivity } from '#lib/domain/index.ts';
	import { activityTitle } from '#lib/i18n/labels.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';

	const tutorial = getActivity(contentCatalog, 'tutorial-vibration-to-pitch');
</script>

<svelte:head>
	<title>{m.app_title()}</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<section class="flex max-w-3xl flex-col gap-3">
		<p class="text-sm font-semibold tracking-widest text-muted-foreground uppercase">
			{m.app_title()}
		</p>
		<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">{m.home_title()}</h1>
		<p class="text-base leading-relaxed text-muted-foreground sm:text-lg">{m.home_intro()}</p>
		<div class="flex flex-wrap gap-3 pt-1">
			<Button href={resolve('/topics/[topicId]', { topicId: 'sound-acoustics' })}>
				{m.topic_sound_acoustics()}
			</Button>
			{#if tutorial}
				<Button
					href={resolve('/tutorials/[activityId]', { activityId: tutorial.id })}
					variant="outline"
				>
					{activityTitle(tutorial)}
				</Button>
			{/if}
			<Button
				href={resolve('/explore/[activityId]', { activityId: 'explore-frequency' })}
				variant="outline"
			>
				{m.activity_explore_frequency()}
			</Button>
		</div>
	</section>

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.nav_topics()}</Card.Title>
			<Card.Description>{m.app_tagline()}</Card.Description>
		</Card.Header>
		<Card.Content>
			<TopicTree />
		</Card.Content>
	</Card.Root>
</div>
