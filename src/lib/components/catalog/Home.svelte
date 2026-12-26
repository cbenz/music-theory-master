<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		contentCatalog,
		createDefaultUserData,
		getNewQuizTarget,
		getNextTutorialTopic,
		type UserData
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import Tree from './Tree.svelte';

	let { data }: { data?: UserData } = $props();

	const resolvedData = $derived(data ?? userDataStore.data ?? createDefaultUserData());
	const nextTutorial = $derived(getNextTutorialTopic(contentCatalog, resolvedData));
	const newQuiz = $derived(getNewQuizTarget(contentCatalog, resolvedData));
	const newQuizHref = $derived(
		newQuiz.kind === 'topic'
			? resolve('/topics/[topicId]/quiz', { topicId: newQuiz.topic.id })
			: resolve('/review')
	);

	onMount(() => {
		if (!data) void userDataStore.init();
	});
</script>

<div class="flex flex-col gap-6" data-testid="home">
	<header class="flex flex-col gap-2">
		<h1 class="text-3xl font-semibold tracking-tight">{m.nav_topics()}</h1>
		<p class="max-w-3xl text-base leading-relaxed text-muted-foreground">{m.home_intro()}</p>
	</header>

	<div class="flex flex-wrap items-center gap-3" role="group" aria-label={m.home_label()}>
		{#if nextTutorial}
			<Button
				size="lg"
				href={resolve('/topics/[topicId]/tutorial', { topicId: nextTutorial.id })}
				data-testid="home-next-tutorial"
			>
				{m.home_cta_next_tutorial()}
			</Button>
		{:else}
			<Button size="lg" disabled data-testid="home-next-tutorial">
				{m.home_cta_next_tutorial()}
			</Button>
		{/if}
		<Button variant="outline" size="lg" href={newQuizHref} data-testid="home-new-quiz">
			{m.home_cta_new_quiz()}
		</Button>
		<Button variant="outline" size="lg" href={resolve('/review')} data-testid="home-review">
			{m.home_cta_review()}
		</Button>
	</div>

	<Tree data={resolvedData} />
</div>
