<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import * as Card from '#lib/components/ui/card/index.ts';
	import * as Timeline from '#lib/components/ui/timeline/index.ts';
	import ExplorerButton from '../ExplorerButton.svelte';
	import PrototypeReadout from '../PrototypeReadout.svelte';
	import StatusDot from '../StatusDot.svelte';
	import TooltipButton from '../TooltipButton.svelte';
	import { findTopicPath, tree, type ExploreEntry } from '../mock-data.ts';

	// Throwaway Topic page prototype: in production this is /topics/[topicId].
	const topicId = $derived(page.params.topicId ?? '');
	const found = $derived(findTopicPath(tree, topicId));
	const topic = $derived(found?.topic ?? null);
	const sectionTitles = $derived(found?.sectionTitles ?? []);

	let lastAction = $state('aucune action simulée');
	let buttonVariant = $state<'secondary' | 'outline' | 'ghost'>('outline');
	let openMenuId = $state<string | null>(null);

	const sessions = [
		{ id: 's1', date: '2 mars', kind: 'Tutoriel', detail: 'Étapes 1 à 3', score: 55, label: 'S1' },
		{ id: 's2', date: '5 mars', kind: 'Quiz', detail: '8 questions', score: 72, label: 'S2' },
		{
			id: 's3',
			date: '9 mars',
			kind: 'Tutoriel',
			detail: 'Mini-quiz réussi',
			score: 80,
			label: 'S3'
		},
		{ id: 's4', date: '12 mars', kind: 'Quiz', detail: '10 questions', score: 90, label: 'S4' }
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
		<a
			href={topic ? resolve(`/prototype/tree?highlight=${topic.id}`) : resolve('/prototype/tree')}
			class="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
		>
			← Retour
		</a>
		<PrototypeReadout {lastAction} {buttonVariant} onButtonVariantChange={setButtonVariant} />
	</div>

	{#if topic}
		<div class="space-y-3">
			<div class="space-y-2">
				<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
					Prototype UI · Page Topic
					<span class="normal-case">(en production : /topics/{topic.id})</span>
				</p>
				<div class="flex flex-wrap items-center gap-2">
					<h1 class="text-3xl font-semibold tracking-tight">{topic.title}</h1>
					<StatusDot status={topic.status} />
				</div>
				<p class="max-w-2xl text-sm text-muted-foreground">{topic.description}</p>
				{#if sectionTitles.length > 0}
					<p class="text-xs text-muted-foreground">{sectionTitles.join(' › ')}</p>
				{/if}
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<TooltipButton
					variant={buttonVariant}
					class="h-7 cursor-default px-2.5 text-xs"
					tooltip={`Ouvrir le tutoriel « ${topic.title} »`}
					onclick={() => act('Tutoriel', topic.title)}
				>
					Tutoriel
				</TooltipButton>
				<TooltipButton
					variant={buttonVariant}
					class="h-7 cursor-default px-2.5 text-xs"
					tooltip={`Lancer le quiz de « ${topic.title} »`}
					onclick={() => act('Quiz', topic.title)}
				>
					Quiz
				</TooltipButton>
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

		<Card.Root class="max-w-2xl">
			<Card.Header class="gap-1">
				<Card.Title>Sessions passées / progression</Card.Title>
				<Card.Description>
					Bloc factice du prototype — les graphiques et l’historique vivent sur la page du Topic,
					pas dans l’arbre.
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-5">
				<div class="grid gap-3 text-sm sm:grid-cols-3">
					<div class="rounded-lg border bg-muted/30 p-3">
						<p class="text-xs text-muted-foreground">Sessions passées</p>
						<p class="text-xl font-semibold">4</p>
					</div>
					<div class="rounded-lg border bg-muted/30 p-3">
						<p class="text-xs text-muted-foreground">Progression tutoriel</p>
						<p class="text-xl font-semibold">3 / 4 étapes</p>
					</div>
					<div class="rounded-lg border bg-muted/30 p-3">
						<p class="text-xs text-muted-foreground">Dernier score</p>
						<p class="text-xl font-semibold">90 %</p>
					</div>
				</div>

				<div>
					<p class="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
						Progression des dernières sessions
					</p>
					<div class="flex h-32 items-end gap-3 rounded-lg border bg-background/60 p-3">
						{#each sessions as session (session.id)}
							<div class="flex h-full flex-1 flex-col items-center justify-end gap-1">
								<span class="text-[0.65rem] text-muted-foreground">{session.score} %</span>
								<div
									class="w-full max-w-12 rounded-t bg-primary/60"
									style:height={`${Math.round(session.score * 0.55)}px`}
								></div>
								<span class="text-[0.62rem] text-muted-foreground">{session.label}</span>
							</div>
						{/each}
					</div>
				</div>

				<div>
					<p class="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
						Timeline des sessions
					</p>
					<Timeline.Root>
						{#each sessions as session (session.id)}
							<Timeline.Item>
								<Timeline.Separator />
								<Timeline.Content>
									<Timeline.Date>{session.date}</Timeline.Date>
									<Timeline.Title>{session.kind}</Timeline.Title>
									<Timeline.Description>
										{session.detail} · {session.score} %
									</Timeline.Description>
								</Timeline.Content>
							</Timeline.Item>
						{/each}
					</Timeline.Root>
				</div>
			</Card.Content>
		</Card.Root>
	{:else}
		<div class="space-y-2">
			<h1 class="text-2xl font-semibold">Ce sujet n’existe pas.</h1>
			<p class="text-sm text-muted-foreground">Revenez à l’arbre pour choisir un sujet.</p>
		</div>
	{/if}
</div>
