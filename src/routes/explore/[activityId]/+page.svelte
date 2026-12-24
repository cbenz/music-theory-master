<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import ChordsExplorer from '#lib/components/ChordsExplorer.svelte';
	import ImpulseTapper from '#lib/components/ImpulseTapper.svelte';
	import IntervalExplorer from '#lib/components/IntervalExplorer.svelte';
	import LayerBadge from '#lib/components/LayerBadge.svelte';
	import NoteNamesExplorer from '#lib/components/NoteNamesExplorer.svelte';
	import RhythmExplorer from '#lib/components/rhythm/RhythmExplorer.svelte';
	import SoundLab from '#lib/components/SoundLab.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import RepresentationToggles from '#lib/components/RepresentationToggles.svelte';
	import TraditionBadge from '#lib/components/TraditionBadge.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		contentCatalog,
		contentCatalogV2,
		defaultNoteNaming,
		getActivity,
		getEffectiveAllowedRepresentationsForActivity,
		getProgress,
		getTopic,
		getTopicPath,
		isNotationNudgeVisible,
		normalizeRepresentation,
		resolveActivityRepresentation,
		type Representation
	} from '#lib/domain/index.ts';
	import {
		activityDescription,
		activityKindLabel,
		activityTitle,
		topicTitle,
		v2ExploreDescription,
		v2ExploreLabel
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	const activityId = $derived(page.params.activityId ?? '');
	const activity = $derived(getActivity(contentCatalog, activityId));
	const v2Explore = $derived(
		activity
			? undefined
			: [
					...contentCatalogV2.sections.flatMap((section) => section.explore ?? []),
					...contentCatalogV2.topics.flatMap((topic) => topic.explore ?? [])
				].find((explore) => explore.id === activityId)
	);
	const v2Visited = $derived(
		v2Explore ? userDataStore.data?.exploreVisits[v2Explore.id]?.visited === true : false
	);
	const topic = $derived(activity ? getTopic(contentCatalog, activity.topicId) : undefined);
	const path = $derived(topic ? getTopicPath(contentCatalog, topic.id) : []);
	const supported = $derived(
		activity?.kind === 'explore' &&
			(activity.toolId === 'frequency' ||
				activity.toolId === 'note-names' ||
				activity.toolId === 'chords' ||
				activity.toolId === 'interval-identification' ||
				activity.toolId === 'interval-construction' ||
				activity.toolId === 'interference' ||
				activity.toolId === 'timbre')
	);
	const hideStaff = $derived(userDataStore.data?.settings.hideStaff === true);
	const noteNaming = $derived(
		userDataStore.data?.settings.noteNaming ?? defaultNoteNaming(getLocale())
	);
	const globalKeyboardNoteNames = $derived(userDataStore.data?.settings.keyboardNoteNames ?? true);
	const keyboardNoteNamesOverride = $derived(
		activity?.kind === 'explore' ? (activity.keyboardNoteNames ?? null) : null
	);
	const effectiveAllowed = $derived(
		activity?.kind === 'explore'
			? getEffectiveAllowedRepresentationsForActivity(activity, { hideStaff })
			: []
	);
	const defaultRepresentation = $derived.by((): Representation | null => {
		if (activity?.kind !== 'explore') return null;
		return resolveActivityRepresentation(activity, { hideStaff });
	});
	let chosenActivityId = $state<string | null>(null);
	let chosenRepresentations = $state<Representation[]>([]);
	$effect(() => {
		if (activity?.kind !== 'explore') return;
		if (chosenActivityId === activity.id) return;
		chosenActivityId = activity.id;
		chosenRepresentations = defaultRepresentation ? [defaultRepresentation] : [];
	});
	const activeRepresentations = $derived.by((): Representation[] => {
		if (chosenActivityId !== (activity?.id ?? null)) {
			return defaultRepresentation ? [defaultRepresentation] : [];
		}
		return chosenRepresentations.filter((representation) =>
			effectiveAllowed.includes(representation)
		);
	});
	const notationNudgeVisible = $derived(
		activity?.kind === 'explore' &&
			userDataStore.data &&
			activeRepresentations.some(
				(representation) => normalizeRepresentation(representation) === 'staff'
			)
			? isNotationNudgeVisible(contentCatalog, userDataStore.data, 'staff', activity.id)
			: false
	);
	const visited = $derived(
		activity
			? userDataStore.data
				? getProgress(userDataStore.data, activity.id)?.visited === true
				: false
			: false
	);

	$effect(() => {
		if (v2Explore) {
			void userDataStore.recordV2ExploreVisit(v2Explore.id);
			return;
		}
		if (activity && supported) {
			void userDataStore.recordVisit(activity.id);
		}
	});
</script>

<svelte:head>
	<title>
		{v2Explore
			? `${v2ExploreLabel(v2Explore)} · ${m.app_title()}`
			: activity && supported
				? `${activityTitle(activity)} · ${m.app_title()}`
				: m.activity_not_found()}
	</title>
</svelte:head>

{#if v2Explore}
	<div class="flex flex-col gap-6" data-testid="v2-explore">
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
		</nav>

		<header class="flex flex-col gap-2">
			<span
				class="w-fit rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold tracking-wide text-secondary-foreground uppercase"
			>
				{activityKindLabel('explore')}
			</span>
			<h1 class="text-3xl font-semibold tracking-tight">{v2ExploreLabel(v2Explore)}</h1>
			<p class="max-w-3xl text-base leading-relaxed text-muted-foreground">
				{v2ExploreDescription(v2Explore)}
			</p>
		</header>

		<Card.Root>
			<Card.Content class="pt-6">
				<RhythmExplorer toolId={v2Explore.toolId} />
			</Card.Content>
		</Card.Root>

		<div class="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
			<span class="inline-flex items-center gap-1.5">
				{#if v2Visited}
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
			<a
				href={resolve('/')}
				class={buttonVariants({ variant: 'ghost', size: 'sm' }) + ' no-underline'}
			>
				← {m.nav_topics()}
			</a>
		</div>
	</div>
{:else if !activity || !topic || !supported}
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
			{#each path as ancestor (ancestor.id)}
				<span aria-hidden="true">/</span>
				<a
					href={resolve('/topics/[topicId]', { topicId: ancestor.id })}
					class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
				>
					{topicTitle(ancestor)}
				</a>
			{/each}
			<span aria-hidden="true">/</span>
			<span class="px-1 py-0.5 font-medium text-foreground">{activityTitle(activity)}</span>
		</nav>

		<header class="flex flex-col gap-2">
			<div class="flex flex-wrap items-center gap-2">
				<span
					class="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold tracking-wide text-secondary-foreground uppercase"
				>
					{activityKindLabel(activity.kind)}
				</span>
				<LayerBadge layer={activity.layer} />
				{#if activity.tradition}
					<TraditionBadge tradition={activity.tradition} />
				{/if}
			</div>
			<h1 class="text-3xl font-semibold tracking-tight">
				{#if activity.kind === 'explore' && activity.toolId === 'note-names'}
					{m.explore_note_names_title()}
				{:else if activity.kind === 'explore' && activity.toolId === 'chords'}
					{m.explore_chords_title()}
				{:else if activity.kind === 'explore' && activity.toolId === 'interval-identification'}
					{m.explore_interval_identification_title()}
				{:else if activity.kind === 'explore' && activity.toolId === 'interval-construction'}
					{m.explore_interval_construction_title()}
				{:else if activity.kind === 'explore' && activity.toolId === 'interference'}
					{m.activity_explore_interference()}
				{:else if activity.kind === 'explore' && activity.toolId === 'timbre'}
					{m.activity_explore_timbre()}
				{:else}
					{m.explore_frequency_title()}
				{/if}
			</h1>
			<p class="max-w-3xl text-base leading-relaxed text-muted-foreground">
				{activityDescription(activity)}
			</p>
			<RepresentationToggles
				spec={activity.representations}
				value={activeRepresentations}
				requiresNotation={activity.requiresNotation}
				{hideStaff}
				onchange={(next: Representation[]) => {
					chosenActivityId = activity.id;
					chosenRepresentations = next;
				}}
			/>
			<NotationNudge visible={notationNudgeVisible} />
		</header>

		<Card.Root>
			<Card.Content class="pt-6">
				{#if activity.kind === 'explore' && activity.toolId === 'note-names'}
					<NoteNamesExplorer
						representations={activity.representations}
						requiresNotation={activity.requiresNotation}
						{hideStaff}
						data={userDataStore.data}
						{noteNaming}
						{globalKeyboardNoteNames}
						{keyboardNoteNamesOverride}
						{activeRepresentations}
					/>
				{:else if activity.kind === 'explore' && activity.toolId === 'chords'}
					<ChordsExplorer
						representations={activity.representations}
						requiresNotation={activity.requiresNotation}
						{hideStaff}
						{activeRepresentations}
					/>
				{:else if activity.kind === 'explore' && activity.toolId === 'interval-identification'}
					<IntervalExplorer
						mode="identify"
						representations={activity.representations}
						requiresNotation={activity.requiresNotation}
						{hideStaff}
						{noteNaming}
						{globalKeyboardNoteNames}
						{keyboardNoteNamesOverride}
						{activeRepresentations}
					/>
				{:else if activity.kind === 'explore' && activity.toolId === 'interval-construction'}
					<IntervalExplorer
						mode="construct"
						representations={activity.representations}
						requiresNotation={activity.requiresNotation}
						{hideStaff}
						{noteNaming}
						{globalKeyboardNoteNames}
						{keyboardNoteNamesOverride}
						{activeRepresentations}
					/>
				{:else if activity.kind === 'explore' && activity.toolId === 'interference'}
					<SoundLab
						mode="interference"
						frequencyA={440}
						frequencyB={444}
						representations={activeRepresentations}
					/>
				{:else if activity.kind === 'explore' && activity.toolId === 'timbre'}
					<SoundLab
						mode="timbre"
						frequencyA={220}
						frequencyB={440}
						representations={activeRepresentations}
					/>
				{:else}
					<ImpulseTapper representations={activeRepresentations} />
				{/if}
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
			<a
				href={resolve('/topics/[topicId]', { topicId: topic.id })}
				class={buttonVariants({ variant: 'ghost', size: 'sm' }) + ' no-underline'}
			>
				← {topicTitle(topic)}
			</a>
		</div>
	</div>
{/if}
