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

	let surface = $state<Surface>('path');

	function showPath() {
		surface = 'path';
		proto.viewPath();
	}
</script>

<div class="space-y-5">
	<Card.Root class="overflow-hidden border-primary/15 shadow-sm">
		<div class="space-y-4 p-6 sm:p-8">
			<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
				Accueil · Variante A · Parcours d’abord
			</p>
			<div class="max-w-2xl space-y-2">
				<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">Votre parcours guidé</h1>
				<p class="text-sm leading-relaxed text-muted-foreground sm:text-base">
					{#if proto.pathTarget}
						Reprenez au bon endroit : les tutoriels déjà terminés sont sautés automatiquement.
					{:else}
						Tous les tutoriels du parcours sont terminés. Entretenez-les avec le quiz mixte.
					{/if}
				</p>
			</div>
			<div class="flex flex-wrap items-center gap-3">
				<Button
					size="lg"
					class="h-11 px-5"
					disabled={!proto.pathTarget}
					onclick={() => proto.startPrimary()}
				>
					{proto.primaryLabel}
				</Button>
				{#if proto.hasDoneTutorial}
					<Button
						variant="outline"
						size="lg"
						class="h-11 px-5"
						onclick={() => proto.startMixedQuiz()}
					>
						Quiz mixte · {proto.mixedQueue.length} sujets
					</Button>
				{/if}
				<a
					href="#parcours"
					class={buttonVariants({ variant: 'link' })}
					onclick={(event) => {
						event.preventDefault();
						showPath();
					}}
				>
					Voir le parcours
				</a>
			</div>
			<p class="text-xs text-muted-foreground">
				{#if proto.pathTarget}
					Prochaine étape :
					<span class="font-medium text-foreground">{proto.pathTarget.topic.title}</span> · position {proto
						.pathTarget.index + 1}/{pathTopics.length}
				{:else}
					Parcours terminé · toutes les étapes sont faites
				{/if}
			</p>
		</div>
	</Card.Root>

	<div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
		<Card.Root id="parcours">
			<Card.Header
				class="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 px-4 py-3"
			>
				<div class="space-y-1">
					<Card.Title class="text-base">
						{surface === 'path' ? 'Parcours guidé' : 'Arbre des sujets'}
					</Card.Title>
					<Card.Description class="text-xs">
						{surface === 'path'
							? 'Ordre recommandé, sections entremêlées par difficulté.'
							: 'Sections et sujets ; le parcours reste accessible par le sélecteur.'}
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
				{#if surface === 'path'}
					<PathList state={proto} />
				{:else}
					<SectionTree state={proto} />
				{/if}
			</Card.Content>
		</Card.Root>

		<aside class="space-y-4">
			<Card.Root class="border-dashed bg-card/70">
				<Card.Header class="space-y-1 px-4 py-3">
					<Card.Title class="text-sm">Commencer par le son ?</Card.Title>
					<Card.Description class="text-xs leading-relaxed">
						Suggestion pour entrer par la physique et l’écoute. Vous pouvez aussi aller directement
						aux Notes.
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

			<Card.Root class="border-border/80 bg-muted/25 shadow-none">
				<Card.Header class="space-y-1 px-4 py-3">
					<Card.Title class="text-sm">Périmètre musical</Card.Title>
					<Card.Description class="text-xs leading-relaxed">
						Le parcours suit la tradition savante occidentale, du classique au jazz, blues, rock et
						pop. Les traditions musicales du monde sont citées comme repères, sans être évaluées
						ici.
					</Card.Description>
				</Card.Header>
			</Card.Root>
		</aside>
	</div>
</div>
