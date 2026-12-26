<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import BackLink from '#lib/components/navigation/BackLink.svelte';
	import LayerBadge from '#lib/components/LayerBadge.svelte';
	import ExploreTool from '#lib/components/ExploreTool.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import RepresentationToggles from '#lib/components/RepresentationToggles.svelte';
	import TraditionBadge from '#lib/components/TraditionBadge.svelte';
	import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.ts';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		contentCatalog,
		findExplore,
		resolveNoteNaming,
		getEffectiveAllowedRepresentationsForActivity,
		getSectionPath,
		isNotationNudgeVisible,
		isSupportedExploreTool,
		normalizeRepresentation,
		resolveActivityRepresentation,
		type Explore,
		type Representation
	} from '#lib/domain/index.ts';
	import { exploreDescription, exploreLabel, sectionTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	const activityId = $derived(page.params.activityId ?? '');
	const location = $derived(findExplore(contentCatalog, activityId));
	const explore = $derived<Explore | undefined>(location?.explore);
	const section = $derived(location?.section);
	const sectionPath = $derived(section ? getSectionPath(contentCatalog, section.id) : []);

	const supported = $derived(explore ? isSupportedExploreTool(explore.toolId) : false);
	const hideStaff = $derived(userDataStore.data?.settings.hideStaff === true);
	const noteNaming = $derived(resolveNoteNaming(userDataStore.data, getLocale()));
	const globalKeyboardNoteNames = $derived(userDataStore.data?.settings.keyboardNoteNames ?? true);
	const keyboardNoteNamesOverride = $derived(explore?.keyboardNoteNames ?? null);
	const effectiveAllowed = $derived(
		explore ? getEffectiveAllowedRepresentationsForActivity(explore, { hideStaff }) : []
	);
	const defaultRepresentation = $derived.by((): Representation | null => {
		if (!explore) return null;
		return resolveActivityRepresentation(explore, { hideStaff });
	});
	let chosenActivityId = $state<string | null>(null);
	let chosenRepresentations = $state<Representation[]>([]);
	$effect(() => {
		if (!explore) return;
		if (chosenActivityId === explore.id) return;
		chosenActivityId = explore.id;
		chosenRepresentations = defaultRepresentation ? [defaultRepresentation] : [];
	});
	const activeRepresentations = $derived.by((): Representation[] => {
		if (chosenActivityId !== (explore?.id ?? null)) {
			return defaultRepresentation ? [defaultRepresentation] : [];
		}
		return chosenRepresentations.filter((representation) =>
			effectiveAllowed.includes(representation)
		);
	});
	const notationNudgeVisible = $derived(
		explore &&
			userDataStore.data &&
			activeRepresentations.some((rep) => normalizeRepresentation(rep) === 'staff')
			? isNotationNudgeVisible(userDataStore.data, 'staff', explore.id)
			: false
	);
	const visited = $derived(
		explore ? userDataStore.data?.exploreVisits[explore.id]?.visited === true : false
	);

	$effect(() => {
		if (explore && supported) {
			void userDataStore.recordExploreVisit(explore.id);
		}
	});
</script>

<svelte:head>
	<title>
		{explore && supported ? `${exploreLabel(explore)} · ${m.app_title()}` : m.activity_not_found()}
	</title>
</svelte:head>

{#if !explore || !section || !supported}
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
		<div class="flex flex-col gap-2">
			<BackLink
				href={resolve('/sections/[sectionId]', { sectionId: section.id })}
				label={sectionTitle(section)}
				testId="explore-back"
			/>
			<Breadcrumb.Root aria-label={m.nav_breadcrumb()}>
				<Breadcrumb.List>
					<Breadcrumb.Item>
						<Breadcrumb.Link href={resolve('/')}>{m.nav_topics()}</Breadcrumb.Link>
					</Breadcrumb.Item>
					{#each sectionPath as ancestor (ancestor.id)}
						<Breadcrumb.Separator />
						<Breadcrumb.Item>
							<Breadcrumb.Link href={resolve('/sections/[sectionId]', { sectionId: ancestor.id })}>
								{sectionTitle(ancestor)}
							</Breadcrumb.Link>
						</Breadcrumb.Item>
					{/each}
					<Breadcrumb.Separator />
					<Breadcrumb.Item>
						<Breadcrumb.Page>{exploreLabel(explore)}</Breadcrumb.Page>
					</Breadcrumb.Item>
				</Breadcrumb.List>
			</Breadcrumb.Root>
		</div>

		<header class="flex flex-col gap-2">
			<div class="flex flex-wrap items-center gap-2">
				<span
					class="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold tracking-wide text-secondary-foreground uppercase"
				>
					{m.activity_kind_explore()}
				</span>
				<LayerBadge layer={explore.layer} />
				{#if explore.tradition}
					<TraditionBadge tradition={explore.tradition} />
				{/if}
			</div>
			<h1 class="text-3xl font-semibold tracking-tight">{exploreLabel(explore)}</h1>
			<p class="max-w-3xl text-base leading-relaxed text-muted-foreground">
				{exploreDescription(explore)}
			</p>
			<RepresentationToggles
				spec={explore.representations}
				value={activeRepresentations}
				requiresNotation={explore.requiresNotation}
				{hideStaff}
				onchange={(next: Representation[]) => {
					chosenActivityId = explore.id;
					chosenRepresentations = next;
				}}
			/>
			<NotationNudge visible={notationNudgeVisible} />
		</header>

		<Card.Root>
			<Card.Content class="pt-6">
				<ExploreTool
					{explore}
					{activeRepresentations}
					data={userDataStore.data}
					{noteNaming}
					{globalKeyboardNoteNames}
					{keyboardNoteNamesOverride}
				/>
			</Card.Content>
		</Card.Root>

		<div class="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
			<span class="inline-flex items-center gap-1.5">
				{#if visited}
					<span class="inline-block h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true"></span>
					{m.visit_recorded()}
				{:else}
					<span
						class="inline-block h-2 w-2 animate-pulse rounded-full bg-muted-foreground/50"
						aria-hidden="true"
					></span>
					{m.visit_pending()}
				{/if}
			</span>
		</div>
	</div>
{/if}
