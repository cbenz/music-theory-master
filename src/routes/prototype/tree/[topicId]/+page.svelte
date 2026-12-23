<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import * as Timeline from '#lib/components/ui/timeline/index.ts';
	import ExplorerButton from '../ExplorerButton.svelte';
	import PrototypeReadout from '../PrototypeReadout.svelte';
	import StatusDot from '../StatusDot.svelte';
	import PopoverButton from '../PopoverButton.svelte';
	import {
		findTopicPath,
		statusBadgeClass,
		statusLabels,
		tree,
		type ExploreEntry
	} from '../mock-data.ts';

	// Throwaway Topic page prototype: in production this is /topics/[topicId].
	const topicId = $derived(page.params.topicId ?? '');
	const found = $derived(findTopicPath(tree, topicId));
	const topic = $derived(found?.topic ?? null);
	const sectionTitles = $derived(found?.sectionTitles ?? []);

	let lastAction = $state('aucune action simulée');
	let buttonVariant = $state<'secondary' | 'outline' | 'ghost'>('outline');
	let openMenuId = $state<string | null>(null);

	const bestScore = '90 %';

	const sessions = [
		{ id: 's1', date: '2 mars', kind: 'Tutoriel', result: 'étapes 1 à 3 sur 4' },
		{ id: 's2', date: '5 mars', kind: 'Quiz', result: '8/10 (80 %)' },
		{ id: 's3', date: '9 mars', kind: 'Tutoriel', result: 'étapes 1 à 4 sur 4' },
		{ id: 's4', date: '12 mars', kind: 'Quiz', result: '9/10 (90 %)' }
	];

	function act(kind: string, label: string) {
		lastAction = `${kind} · ${label}`;
	}

	function setButtonVariant(variant: 'secondary' | 'outline' | 'ghost') {
		buttonVariant = variant;
	}

	function toggleExplorerMenu(id: string) {
		openMenuId = openMenuId === id ? null : id;
	}

	function closeExplorerMenu() {
		openMenuId = null;
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') openMenuId = null;
	}

	function selectExplorer(entry: ExploreEntry) {
		act('Explore', entry.label);
		openMenuId = null;
	}
</script>

<svelte:window onclick={closeExplorerMenu} onkeydown={handleWindowKeydown} />

<svelte:head>
	<title>{topic ? `${topic.title} · Prototype` : 'Sujet introuvable · Prototype'}</title>
</svelte:head>

<div class="space-y-6 pb-16">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex flex-wrap items-center gap-3">
			<a
				href={topic ? resolve(`/prototype/tree?highlight=${topic.id}`) : resolve('/prototype/tree')}
				class="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
			>
				← Retour
			</a>
			{#if topic}
				<Breadcrumb.Root>
					<Breadcrumb.List>
						<Breadcrumb.Item>
							<Breadcrumb.Link href={resolve('/prototype/tree')}>Arbre</Breadcrumb.Link>
						</Breadcrumb.Item>
						{#each sectionTitles as sectionTitle (sectionTitle)}
							<Breadcrumb.Separator />
							<Breadcrumb.Item>
								<span class="text-muted-foreground">{sectionTitle}</span>
							</Breadcrumb.Item>
						{/each}
						<Breadcrumb.Separator />
						<Breadcrumb.Item>
							<Breadcrumb.Page>{topic.title}</Breadcrumb.Page>
						</Breadcrumb.Item>
					</Breadcrumb.List>
				</Breadcrumb.Root>
			{/if}
		</div>
		<PrototypeReadout {lastAction} {buttonVariant} onButtonVariantChange={setButtonVariant} />
	</div>

	{#if topic}
		<div class="space-y-4">
			<div class="space-y-2">
				<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
					Prototype UI · Page Topic
					<span class="normal-case">(en production : /topics/{topic.id})</span>
				</p>
				<div class="flex flex-wrap items-center gap-2">
					<h1 class="text-3xl font-semibold tracking-tight">{topic.title}</h1>
					<span
						class={[
							'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
							statusBadgeClass(topic.status)
						]}
					>
						<StatusDot status={topic.status} />
						{statusLabels[topic.status]}
					</span>
				</div>
				<p class="max-w-2xl text-sm text-muted-foreground">{topic.description}</p>
			</div>

			<div class="flex flex-wrap items-center gap-3">
				<div class="inline-flex items-baseline gap-2 rounded-lg border bg-card px-3 py-2 shadow-sm">
					<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
						Meilleur score
					</span>
					<span class="text-xl font-semibold tracking-tight">{bestScore}</span>
				</div>
				<div class="flex flex-wrap items-center gap-2">
					<PopoverButton
						variant={buttonVariant}
						class="h-7 cursor-default px-2.5 text-xs"
						title="Tutoriel"
						description={`Parcourir les étapes guidées de « ${topic.title} » : manipulation, explications et mini-quiz.`}
						onclick={() => act('Tutoriel', topic.title)}
					>
						Tutoriel
					</PopoverButton>
					<PopoverButton
						variant={buttonVariant}
						class="h-7 cursor-default px-2.5 text-xs"
						title="Quiz"
						description={`Lancer une série de questions sur « ${topic.title} » et enregistrer le score.`}
						onclick={() => act('Quiz', topic.title)}
					>
						Quiz
					</PopoverButton>
					<ExplorerButton
						explorers={topic.explore}
						variant={buttonVariant}
						menuId={`topic-page-${topic.id}`}
						open={openMenuId === `topic-page-${topic.id}`}
						onToggle={toggleExplorerMenu}
						onSelect={selectExplorer}
					/>
				</div>
			</div>
		</div>

		<Card.Root class="max-w-2xl">
			<Card.Header class="gap-1">
				<Card.Title>Sessions passées</Card.Title>
			</Card.Header>
			<Card.Content>
				<Timeline.Root>
					{#each sessions as session (session.id)}
						<Timeline.Item>
							<Timeline.Separator />
							<Timeline.Content>
								<Timeline.Date>{session.date}</Timeline.Date>
								<Timeline.Title>{session.kind} · {session.result}</Timeline.Title>
							</Timeline.Content>
						</Timeline.Item>
					{/each}
				</Timeline.Root>
			</Card.Content>
		</Card.Root>
	{:else}
		<div class="space-y-2">
			<h1 class="text-2xl font-semibold">Ce sujet n’existe pas.</h1>
			<p class="text-sm text-muted-foreground">Revenez à l’arbre pour choisir un sujet.</p>
		</div>
	{/if}
</div>
