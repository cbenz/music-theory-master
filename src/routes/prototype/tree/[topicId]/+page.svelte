<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import * as Card from '#lib/components/ui/card/index.ts';
	import StatusDot from '../StatusDot.svelte';
	import { findTopicPath, tree } from '../mock-data.ts';

	// Throwaway Topic page prototype: in production this is /topics/[topicId].
	const topicId = $derived(page.params.topicId ?? '');
	const found = $derived(findTopicPath(tree, topicId));
	const topic = $derived(found?.topic ?? null);
	const sectionTitles = $derived(found?.sectionTitles ?? []);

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
</script>

<svelte:head>
	<title>{topic ? `${topic.title} · Prototype` : 'Sujet introuvable · Prototype'}</title>
</svelte:head>

<div class="space-y-6 pb-16">
	<a
		href={resolve('/prototype/tree')}
		class="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
	>
		← Retour à l’arbre
	</a>

	{#if topic}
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

				<ol class="space-y-2 border-l border-border pl-4">
					{#each sessions as session (session.id)}
						<li class="relative text-sm">
							<span class="absolute top-1.5 -left-[1.32rem] h-2 w-2 rounded-full bg-primary"></span>
							<span class="font-medium">{session.date}</span>
							—
							<span>{session.kind}</span>
							<span class="text-muted-foreground">
								· {session.detail} ({session.score} %)
							</span>
						</li>
					{/each}
				</ol>
			</Card.Content>
		</Card.Root>
	{:else}
		<div class="space-y-2">
			<h1 class="text-2xl font-semibold">Ce sujet n’existe pas.</h1>
			<p class="text-sm text-muted-foreground">Revenez à l’arbre pour choisir un sujet.</p>
		</div>
	{/if}
</div>
