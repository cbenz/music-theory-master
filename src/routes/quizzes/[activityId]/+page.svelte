<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import V2QuizFlow from '#lib/components/V2QuizFlow.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { contentCatalogV2, getV2SectionByQuizId } from '#lib/domain/index.ts';
	import { v2SectionTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	const section = $derived(getV2SectionByQuizId(contentCatalogV2, page.params.activityId ?? ''));
</script>

<svelte:head>
	<title>
		{section
			? `${v2SectionTitle(section)} · ${m.v2_section_quiz_title()} · ${m.app_title()}`
			: m.activity_not_found()}
	</title>
</svelte:head>

{#if section}
	<div class="flex flex-col gap-6" data-testid="v2-section-quiz-page">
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
			<span class="px-1 py-0.5 font-medium text-foreground">
				{v2SectionTitle(section)}
			</span>
			<span aria-hidden="true">/</span>
			<span class="px-1 py-0.5 font-medium text-foreground">{m.v2_section_quiz_title()}</span>
		</nav>
		<V2QuizFlow mode="section" {section} catalog={contentCatalogV2} />
		<div>
			<Button href={resolve('/')} variant="ghost" size="sm">{m.back_to_topics()}</Button>
		</div>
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
