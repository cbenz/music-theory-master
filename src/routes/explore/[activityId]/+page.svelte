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
		contentCatalogV2,
		defaultNoteNaming,
		findV2Explore,
		getEffectiveAllowedRepresentationsForActivity,
		getV2TopicPath,
		isNotationNudgeVisible,
		normalizeRepresentation,
		resolveActivityRepresentation,
		type Explore,
		type Representation
	} from '#lib/domain/index.ts';
	import {
		v2ExploreDescription,
		v2ExploreLabel,
		v2SectionTitle,
		v2TopicTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	const activityId = $derived(page.params.activityId ?? '');
	const location = $derived(findV2Explore(contentCatalogV2, activityId));
	const explore = $derived<Explore | undefined>(location?.explore);
	const v2Topic = $derived(location?.topic);
	const v2Path = $derived(v2Topic ? getV2TopicPath(contentCatalogV2, v2Topic.id) : []);
	const crumbs = $derived(
		v2Path.map((node) => ({
			id: node.id,
			label: 'activity' in node ? v2TopicTitle(node) : v2SectionTitle(node),
			...(('activity' in node ? { topicId: node.id } : {}) as { topicId?: string })
		}))
	);
	const backTopicId = $derived(v2Topic?.id);
	const backLabel = $derived(v2Topic ? v2TopicTitle(v2Topic) : m.nav_topics());

	const supported = $derived(
		explore
			? [
					'frequency',
					'note-names',
					'chords',
					'interval-identification',
					'interval-construction',
					'interference',
					'timbre',
					'sound-lab',
					'sound-properties',
					'hearing-range',
					'string-experiment',
					'rhythm-duration',
					'rhythm-tempo',
					'rhythm-measure',
					'rhythm-values',
					'rhythm-lab',
					'rhythm-tracks',
					'envelope'
				].includes(explore.toolId)
			: false
	);
	const hideStaff = $derived(userDataStore.data?.settings.hideStaff === true);
	const noteNaming = $derived(
		userDataStore.data?.settings.noteNaming ?? defaultNoteNaming(getLocale())
	);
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
			void userDataStore.recordV2ExploreVisit(explore.id);
		}
	});
</script>

<svelte:head>
	<title>
		{explore && supported
			? `${v2ExploreLabel(explore)} · ${m.app_title()}`
			: m.activity_not_found()}
	</title>
</svelte:head>

{#if !explore || !supported}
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
			<span class="px-1 py-0.5 font-medium text-foreground">{v2ExploreLabel(explore)}</span>
		</nav>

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
			<h1 class="text-3xl font-semibold tracking-tight">{v2ExploreLabel(explore)}</h1>
			<p class="max-w-3xl text-base leading-relaxed text-muted-foreground">
				{v2ExploreDescription(explore)}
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
				{#if explore.toolId === 'note-names'}
					<NoteNamesExplorer
						representations={explore.representations}
						requiresNotation={explore.requiresNotation}
						{hideStaff}
						data={userDataStore.data}
						{noteNaming}
						{globalKeyboardNoteNames}
						{keyboardNoteNamesOverride}
						{activeRepresentations}
					/>
				{:else if explore.toolId === 'chords'}
					<ChordsExplorer
						representations={explore.representations}
						requiresNotation={explore.requiresNotation}
						{hideStaff}
						{activeRepresentations}
					/>
				{:else if explore.toolId === 'interval-identification'}
					<IntervalExplorer
						mode="identify"
						representations={explore.representations}
						requiresNotation={explore.requiresNotation}
						{hideStaff}
						{noteNaming}
						{globalKeyboardNoteNames}
						{keyboardNoteNamesOverride}
						{activeRepresentations}
					/>
				{:else if explore.toolId === 'interval-construction'}
					<IntervalExplorer
						mode="construct"
						representations={explore.representations}
						requiresNotation={explore.requiresNotation}
						{hideStaff}
						{noteNaming}
						{globalKeyboardNoteNames}
						{keyboardNoteNamesOverride}
						{activeRepresentations}
					/>
				{:else if explore.toolId === 'interference'}
					<SoundLab
						mode="interference"
						frequencyA={440}
						frequencyB={444}
						representations={activeRepresentations}
						allowViewToggles
					/>
				{:else if explore.toolId === 'timbre'}
					<SoundLab
						mode="timbre"
						frequencyA={220}
						frequencyB={440}
						representations={activeRepresentations}
						allowViewToggles
					/>
				{:else if explore.toolId === 'sound-lab'}
					<SoundLab mode="lab" representations={activeRepresentations} allowViewToggles editable />
				{:else if explore.toolId === 'sound-properties'}
					<SoundProperties />
				{:else if explore.toolId === 'hearing-range'}
					<HearingRange />
				{:else if explore.toolId === 'string-experiment'}
					<StringExperiment />
				{:else if explore.toolId === 'envelope'}
					<EnvelopeExplorer />
				{:else if explore.toolId.startsWith('rhythm-')}
					<RhythmExplorer toolId={explore.toolId} />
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
