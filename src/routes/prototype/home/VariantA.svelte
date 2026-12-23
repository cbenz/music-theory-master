<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import { resolve } from '$app/paths';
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

<div class="space-y-4">
	<Card.Root class="overflow-hidden border-primary/15 shadow-sm">
		<div class="space-y-4 p-6 sm:p-8">
			<div class="space-y-1">
				<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Accueil</p>
				<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">Votre parcours guidé</h1>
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
		</div>
	</Card.Root>

	<Card.Root id="parcours">
		<Card.Header
			class="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 px-4 py-3"
		>
			<div class="space-y-1">
				<Card.Title class="text-base">
					{surface === 'path' ? 'Parcours guidé' : 'Sujets'}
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

	<p class="px-1 text-xs text-muted-foreground">
		<a href={resolve('/prototype/home/about')} class="underline-offset-4 hover:underline">
			À propos du périmètre musical
		</a>
	</p>
</div>
