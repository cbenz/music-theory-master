<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import QuizFlow from '#lib/components/QuizFlow.svelte';
	import BackLink from '#lib/components/navigation/BackLink.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { contentCatalog, getSection } from '#lib/domain/index.ts';
	import { sectionTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	const sectionId = $derived(page.params.sectionId ?? '');
	const section = $derived(getSection(contentCatalog, sectionId));
	const quizSection = $derived(section?.quiz ? section : undefined);
</script>

<svelte:head>
	<title>
		{quizSection
			? `${sectionTitle(quizSection)} · ${m.section_quiz_title()} · ${m.app_title()}`
			: m.activity_not_found()}
	</title>
</svelte:head>

{#if quizSection}
	<div class="flex flex-col gap-6" data-testid="section-quiz-page">
		<div class="flex flex-col gap-2">
			<BackLink
				href={resolve('/sections/[sectionId]', { sectionId: quizSection.id })}
				label={m.back_to_section()}
				testId="section-quiz-back"
			/>
			<Breadcrumb.Root aria-label={m.nav_breadcrumb()}>
				<Breadcrumb.List>
					<Breadcrumb.Item>
						<Breadcrumb.Link href={resolve('/')}>{m.nav_topics()}</Breadcrumb.Link>
					</Breadcrumb.Item>
					<Breadcrumb.Separator />
					<Breadcrumb.Item>
						<Breadcrumb.Link href={resolve('/sections/[sectionId]', { sectionId: quizSection.id })}>
							{sectionTitle(quizSection)}
						</Breadcrumb.Link>
					</Breadcrumb.Item>
					<Breadcrumb.Separator />
					<Breadcrumb.Item>
						<Breadcrumb.Page>{m.section_quiz_title()}</Breadcrumb.Page>
					</Breadcrumb.Item>
				</Breadcrumb.List>
			</Breadcrumb.Root>
		</div>
		<QuizFlow mode="section" section={quizSection} catalog={contentCatalog} />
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
