<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.ts';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import BackLink from '#lib/components/navigation/BackLink.svelte';
	import SectionOverview from '#lib/components/catalog/SectionOverview.svelte';
	import {
		contentCatalog,
		getRepresentationsSection,
		getSection,
		getSectionPath,
		REPRESENTATIONS_SECTION_ID,
		type Section
	} from '#lib/domain/index.ts';
	import { sectionTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	const sectionId = $derived(page.params.sectionId ?? '');
	const section = $derived.by((): Section | undefined => {
		if (sectionId === REPRESENTATIONS_SECTION_ID) {
			return getRepresentationsSection(contentCatalog);
		}
		return getSection(contentCatalog, sectionId);
	});
	const path = $derived(section ? getSectionPath(contentCatalog, section.id) : []);
	const ancestors = $derived(path.slice(0, -1));
</script>

<svelte:head>
	<title>
		{section ? `${sectionTitle(section)} · ${m.app_title()}` : m.section_not_found()}
	</title>
</svelte:head>

{#if !section}
	<Card.Root class="max-w-xl">
		<Card.Header>
			<Card.Title>{m.section_not_found()}</Card.Title>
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
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<BackLink
				href={`${resolve('/')}?highlight=${encodeURIComponent(section.id)}`}
				label={m.back_to_tree()}
				testId="section-back"
			/>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
			<Breadcrumb.Root aria-label={m.nav_breadcrumb()}>
				<Breadcrumb.List>
					<Breadcrumb.Item>
						<Breadcrumb.Link href={resolve('/')}>{m.nav_topics()}</Breadcrumb.Link>
					</Breadcrumb.Item>
					{#each ancestors as ancestor (ancestor.id)}
						<Breadcrumb.Separator />
						<Breadcrumb.Item>
							<Breadcrumb.Link href={resolve('/sections/[sectionId]', { sectionId: ancestor.id })}>
								{sectionTitle(ancestor)}
							</Breadcrumb.Link>
						</Breadcrumb.Item>
					{/each}
					<Breadcrumb.Separator />
					<Breadcrumb.Item>
						<Breadcrumb.Page>{sectionTitle(section)}</Breadcrumb.Page>
					</Breadcrumb.Item>
				</Breadcrumb.List>
			</Breadcrumb.Root>
		</div>

		<SectionOverview sectionId={section.id} catalog={contentCatalog} />
	</div>
{/if}
