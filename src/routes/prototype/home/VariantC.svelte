<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import { pathTopics } from './mock-data.ts';
	import type { PrototypeState } from './state.svelte.ts';
	import type { Surface } from './variants.ts';
	import SurfaceSwitch from './SurfaceSwitch.svelte';
	import PathList from './PathList.svelte';
	import SectionTree from './SectionTree.svelte';

	let { state: proto }: { state: PrototypeState } = $props();

	let surface = $state<Surface>('tree');

	function showPath() {
		surface = 'path';
		proto.viewPath();
	}
</script>

<div class="space-y-5">
	<div class="max-w-2xl space-y-1">
		<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
			Accueil · Variante C · Deux portes
		</p>
		<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">Par où commencer ?</h1>
		<p class="text-sm text-muted-foreground">
			Deux portes d’entrée, ou reprendre le parcours guidé là où il s’est arrêté.
		</p>
	</div>

	<div class="grid gap-4 md:grid-cols-2">
		<Card.Root class="border-dashed">
			<Card.Header class="space-y-1 px-4 py-4">
				<p class="text-[0.68rem] font-semibold tracking-widest text-muted-foreground uppercase">
					Suggestion non bloquante
				</p>
				<Card.Title class="text-lg">Son & acoustique</Card.Title>
				<Card.Description class="text-sm leading-relaxed">
					Entrer par la physique du son et l’écoute : hauteur, intensité, timbre et interférences.
				</Card.Description>
			</Card.Header>
			<Card.Content class="px-4 pt-0 pb-4">
				<Button variant="outline" onclick={() => proto.startSoundSuggestion()}>
					Commencer par le son
				</Button>
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header class="space-y-1 px-4 py-4">
				<p class="text-[0.68rem] font-semibold tracking-widest text-muted-foreground uppercase">
					Accès direct
				</p>
				<Card.Title class="text-lg">Notes</Card.Title>
				<Card.Description class="text-sm leading-relaxed">
					Aller droit aux notes : de la fréquence au nom, puis dièses, bémols et longueur.
				</Card.Description>
			</Card.Header>
			<Card.Content class="px-4 pt-0 pb-4">
				<Button variant="outline" onclick={() => proto.startNotesDirect()}>Ouvrir Notes</Button>
			</Card.Content>
		</Card.Root>
	</div>

	<Card.Root class="border-primary/20 bg-accent/35">
		<Card.Header class="space-y-1 px-4 py-3">
			<Card.Title class="text-base">Continuer le parcours</Card.Title>
			<Card.Description class="text-xs">
				{#if proto.pathTarget}
					Prochaine étape : {proto.pathTarget.topic.title} · position {proto.pathTarget.index +
						1}/{pathTopics.length}. Les tutoriels terminés entre deux étapes non faites sont sautés.
				{:else}
					Toutes les étapes du parcours sont terminées.
				{/if}
			</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-wrap items-center gap-2 px-4 pt-0 pb-4">
			<Button
				size="lg"
				class="h-10 px-4"
				disabled={!proto.pathTarget}
				onclick={() => proto.startPrimary()}
			>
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
		</Card.Content>
	</Card.Root>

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
						? 'Explorer librement avant de choisir une porte.'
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

	<Card.Root class="border-border/70 bg-muted/20 shadow-none">
		<Card.Content class="px-4 py-3 text-xs leading-relaxed text-muted-foreground">
			<span class="font-medium text-foreground">Périmètre musical.</span> Le parcours suit la tradition
			savante occidentale, du classique au jazz, blues, rock et pop. Les traditions musicales du monde
			sont citées comme repères, sans être évaluées ici.
		</Card.Content>
	</Card.Root>
</div>
