<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import { progressSummary } from './mock-data.ts';
	import type { PrototypeState } from './state.svelte.ts';
	import type { Surface } from './variants.ts';
	import SurfaceSwitch from './SurfaceSwitch.svelte';
	import PathList from './PathList.svelte';
	import SectionTree from './SectionTree.svelte';

	let { state: proto }: { state: PrototypeState } = $props();

	let surface = $state<Surface>('tree');
	const summary = $derived(progressSummary(proto.statuses));

	function showPath() {
		surface = 'path';
		proto.viewPath();
	}
</script>

<div class="space-y-5">
	<section
		class="flex flex-col gap-4 rounded-xl border bg-card/85 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
	>
		<div class="min-w-0 space-y-1">
			<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
				Accueil · Variante B · Arbre d’abord
			</p>
			<h1 class="text-2xl font-semibold tracking-tight">Explorer les sujets</h1>
			<p class="text-sm text-muted-foreground">
				{summary.done}/{summary.total} tutoriels terminés
				{#if proto.pathTarget}
					· prochaine étape : <span class="font-medium text-foreground">
						{proto.pathTarget.topic.title}
					</span>
				{:else}
					· parcours terminé
				{/if}
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<Button disabled={!proto.pathTarget} onclick={() => proto.startPrimary()}>
				{proto.primaryLabel}
			</Button>
			{#if proto.hasDoneTutorial}
				<Button variant="outline" onclick={() => proto.startMixedQuiz()}>
					Quiz mixte · {proto.mixedQueue.length} sujets
				</Button>
			{/if}
			<a
				href="#vue"
				class={buttonVariants({ variant: 'link', size: 'sm' })}
				onclick={(event) => {
					event.preventDefault();
					showPath();
				}}
			>
				Voir le parcours
			</a>
		</div>
	</section>

	<Card.Root id="vue">
		<Card.Header
			class="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 px-4 py-3"
		>
			<div class="space-y-1">
				<Card.Title class="text-base">
					{surface === 'tree' ? 'Arbre des sujets' : 'Parcours guidé'}
				</Card.Title>
				<Card.Description class="text-xs">
					{surface === 'tree'
						? 'Sections et sujets, avec le tutoriel et le quiz de chaque sujet.'
						: 'Ordre recommandé, sections entremêlées par difficulté.'}
				</Card.Description>
			</div>
			<SurfaceSwitch
				value={surface}
				onChange={(next: Surface) => {
					surface = next;
				}}
			/>
		</Card.Header>
		<Card.Content class="px-3 pt-0 pb-4">
			{#if surface === 'tree'}
				<SectionTree state={proto} />
			{:else}
				<PathList state={proto} />
			{/if}
		</Card.Content>
	</Card.Root>

	<div class="grid gap-4 md:grid-cols-2">
		<Card.Root class="border-dashed bg-card/70">
			<Card.Header class="space-y-1 px-4 py-3">
				<Card.Title class="text-sm">Suggestion : commencer par le son</Card.Title>
				<Card.Description class="text-xs leading-relaxed">
					La physique du son donne une première écoute utile, sans bloquer l’accès aux autres
					sujets. Les Notes restent accessibles directement.
				</Card.Description>
			</Card.Header>
			<Card.Content class="flex flex-wrap gap-2 px-4 pt-0 pb-4">
				<Button variant="outline" size="sm" onclick={() => proto.startSoundSuggestion()}>
					Commencer par le son
				</Button>
				<Button variant="ghost" size="sm" onclick={() => proto.startNotesDirect()}>
					Aller aux Notes
				</Button>
			</Card.Content>
		</Card.Root>

		<Card.Root class="border-border/80 bg-muted/20 shadow-none">
			<Card.Header class="space-y-1 px-4 py-3">
				<Card.Title class="text-sm">Périmètre musical</Card.Title>
				<Card.Description class="text-xs leading-relaxed">
					Le parcours suit la tradition savante occidentale, du classique au jazz, blues, rock et
					pop. Les traditions musicales du monde sont citées comme repères, sans être évaluées ici.
				</Card.Description>
			</Card.Header>
		</Card.Root>
	</div>
</div>
