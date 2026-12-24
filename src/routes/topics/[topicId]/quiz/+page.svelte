<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import V2QuizFlow from '#lib/components/V2QuizFlow.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { getV2Topic, v2PilotCatalog } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	const topic = $derived(getV2Topic(v2PilotCatalog, page.params.topicId ?? ''));
</script>

<svelte:head>
	<title>
		{topic ? `${topic.title} · ${m.activity_kind_quiz()} · ${m.app_title()}` : m.app_title()}
	</title>
</svelte:head>

{#if !topic}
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
			<span class="px-1 py-0.5 font-medium text-foreground">{topic.title}</span>
			<span aria-hidden="true">/</span>
			<span class="px-1 py-0.5 font-medium text-foreground">{m.activity_kind_quiz()}</span>
		</nav>
		<V2QuizFlow {topic} catalog={v2PilotCatalog} />
		<div>
			<Button href={resolve('/')} variant="ghost" size="sm">{m.back_to_topics()}</Button>
		</div>
	</div>
{/if}
