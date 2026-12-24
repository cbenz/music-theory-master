<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import ChordsExplorer from '#lib/components/ChordsExplorer.svelte';
	import EnvelopeExplorer from '#lib/components/EnvelopeExplorer.svelte';
	import HearingRange from '#lib/components/HearingRange.svelte';
	import ImpulseTapper from '#lib/components/ImpulseTapper.svelte';
	import IntervalExplorer from '#lib/components/IntervalExplorer.svelte';
	import LayerBadge from '#lib/components/LayerBadge.svelte';
	import NoteNamesExplorer from '#lib/components/NoteNamesExplorer.svelte';
	import RhythmExplorer from '#lib/components/rhythm/RhythmExplorer.svelte';
	import NotationNudge from '#lib/components/NotationNudge.svelte';
	import RepresentationToggles from '#lib/components/RepresentationToggles.svelte';
	import SoundLab from '#lib/components/SoundLab.svelte';
	import SoundProperties from '#lib/components/SoundProperties.svelte';
	import StringExperiment from '#lib/components/StringExperiment.svelte';
	import TraditionBadge from '#lib/components/TraditionBadge.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		contentCatalog,
		contentCatalogV2,
		defaultNoteNaming,
		findV2Explore,
		getActivity,
		getEffectiveAllowedRepresentationsForActivity,
		getProgress,
		getTopic,
		getTopicPath,
		getV2TopicPath,
		isNotationNudgeVisible,
		normalizeRepresentation,
		resolveActivityRepresentation,
		type ExploreActivity,
		type Representation,
		type V2Topic
	} from '#lib/domain/index.ts';
	import {
		activityDescription,
		activityKindLabel,
		activityTitle,
		topicTitle,
		v2SectionTitle,
		v2TopicTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	const activityId = $derived(page.params.activityId ?? '');
	const v1Activity = $derived(getActivity(contentCatalog, activityId));
	const v2Location = $derived(v1Activity ? undefined : findV2Explore(contentCatalogV2, activityId));
	const activity = $derived.by((): ExploreActivity | undefined => {
		if (v1Activity?.kind === 'explore') return v1Activity;
		if (!v2Location) return undefined;
		const { explore } = v2Location;
		return {
			kind: 'explore',
			id: explore.id,
			...(explore.titleKey !== undefined ? { titleKey: explore.titleKey } : {}),
			...(explore.descriptionKey !== undefined ? { descriptionKey: explore.descriptionKey } : {}),
			topicId: v2Location.topic?.id ?? v2Location.section.id,
			layer: explore.layer,
			...(explore.tradition !== undefined ? { tradition: explore.tradition } : {}),
			toolId: explore.toolId,
			representations: explore.representations,
			requiresNotation: false as const,
			...(explore.keyboardNoteNames !== undefined
				? { keyboardNoteNames: explore.keyboardNoteNames }
				: {})
		};
	});
	const v1Topic = $derived(activity ? getTopic(contentCatalog, activity.topicId) : undefined);
	const v1Path = $derived(v1Topic ? getTopicPath(contentCatalog, v1Topic.id) : []);
	const v2Topic = $derived(
		v2Location?.topic ?? (activity ? findV2TopicForActivity(activity.id) : undefined)
	);
	const v2Path = $derived(v2Topic ? getV2TopicPath(contentCatalogV2, v2Topic.id) : []);
	const crumbs = $derived.by((): Array<{ id: string; label: string; topicId?: string }> => {
		if (v1Topic) {
			return v1Path.map((topic) => ({ id: topic.id, label: topicTitle(topic), topicId: topic.id }));
		}
		return v2Path.map((node) => ({
			id: node.id,
			label: 'activity' in node ? v2TopicTitle(node) : v2SectionTitle(node),
			...(('activity' in node ? { topicId: node.id } : {}) as { topicId?: string })
		}));
	});
	const backTopicId = $derived(v1Topic?.id ?? v2Topic?.id);
	const backLabel = $derived(
		v1Topic ? topicTitle(v1Topic) : v2Topic ? v2TopicTitle(v2Topic) : m.nav_topics()
	);
	function findV2TopicForActivity(id: string): V2Topic | undefined {
		for (const topic of contentCatalogV2.topics) {
			if ((topic.explore ?? []).some((explore) => explore.id === id)) return topic;
		}
		return undefined;
	}

	const supported = $derived(
		activity?.kind === 'explore' &&
			(activity.toolId === 'frequency' ||
				activity.toolId === 'note-names' ||
				activity.toolId === 'chords' ||
				activity.toolId === 'interval-identification' ||
				activity.toolId === 'interval-construction' ||
				activity.toolId === 'interference' ||
				activity.toolId === 'timbre' ||
				activity.toolId === 'sound-lab' ||
				activity.toolId === 'sound-properties' ||
				activity.toolId === 'hearing-range' ||
				activity.toolId === 'string-experiment' ||
				activity.toolId === 'rhythm-duration' ||
				activity.toolId === 'rhythm-tempo' ||
				activity.toolId === 'rhythm-measure' ||
				activity.toolId === 'rhythm-values' ||
				activity.toolId === 'rhythm-lab' ||
				activity.toolId === 'rhythm-tracks' ||
				activity.toolId === 'envelope')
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
		if (activity && supported) {
			void userDataStore.recordVisit(activity.id);
		}
	});
</script>

<svelte:head>
	<title>
		{activity && supported
			? `${activityTitle(activity)} · ${m.app_title()}`
			: m.activity_not_found()}
	</title>
</svelte:head>

{#if !activity || !supported}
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
			{#each crumbs as ancestor (ancestor.id)}
				<span aria-hidden="true">/</span>
				{#if ancestor.topicId}
					<a
						href={resolve('/topics/[topicId]', { topicId: ancestor.topicId })}
						class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
					>
						{ancestor.label}
					</a>
				{:else}
					<span class="px-1 py-0.5">{ancestor.label}</span>
				{/if}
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
				{:else if activity.kind === 'explore' && activity.toolId === 'frequency'}
					{m.explore_frequency_title()}
				{:else}
					{activityTitle(activity)}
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
						allowViewToggles
					/>
				{:else if activity.kind === 'explore' && activity.toolId === 'timbre'}
					<SoundLab
						mode="timbre"
						frequencyA={220}
						frequencyB={440}
						representations={activeRepresentations}
						allowViewToggles
					/>
				{:else if activity.kind === 'explore' && activity.toolId === 'sound-lab'}
					<SoundLab mode="lab" representations={activeRepresentations} allowViewToggles editable />
				{:else if activity.kind === 'explore' && activity.toolId === 'sound-properties'}
					<SoundProperties />
				{:else if activity.kind === 'explore' && activity.toolId === 'hearing-range'}
					<HearingRange />
				{:else if activity.kind === 'explore' && activity.toolId === 'string-experiment'}
					<StringExperiment />
				{:else if activity.kind === 'explore' && activity.toolId === 'envelope'}
					<EnvelopeExplorer />
				{:else if activity.kind === 'explore' && activity.toolId.startsWith('rhythm-')}
					<RhythmExplorer toolId={activity.toolId} />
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
			{#if backTopicId}
				<a
					href={resolve('/topics/[topicId]', { topicId: backTopicId })}
					class={buttonVariants({ variant: 'ghost', size: 'sm' }) + ' no-underline'}
				>
					← {backLabel}
				</a>
			{:else}
				<a
					href={resolve('/')}
					class={buttonVariants({ variant: 'ghost', size: 'sm' }) + ' no-underline'}
				>
					← {backLabel}
				</a>
			{/if}
		</div>
	</div>
{/if}
