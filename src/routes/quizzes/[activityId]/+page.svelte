<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import QuizFlow from '#lib/components/QuizFlow.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { contentCatalog, getSectionByQuizId } from '#lib/domain/index.ts';
	import { sectionTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	const section = $derived(getSectionByQuizId(contentCatalog, page.params.activityId ?? ''));
</script>

<svelte:head>
	<title>
		{section
			? `${sectionTitle(section)} · ${m.section_quiz_title()} · ${m.app_title()}`
			: m.activity_not_found()}
	</title>
</svelte:head>

{#if section}
	<div class="flex flex-col gap-6" data-testid="section-quiz-page">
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
				{sectionTitle(section)}
			</span>
			<span aria-hidden="true">/</span>
			<span class="px-1 py-0.5 font-medium text-foreground">{m.section_quiz_title()}</span>
		</nav>
		<QuizFlow mode="section" {section} catalog={contentCatalog} />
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
