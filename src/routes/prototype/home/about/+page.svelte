<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.ts';
	import { resolve } from '$app/paths';
</script>

<svelte:head>
	<title>Prototype · À propos du périmètre musical</title>
</svelte:head>

<div class="space-y-4 pb-24">
	<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
		Prototype · Page à propos
	</p>
	<Card.Root class="max-w-2xl border-border/80 bg-muted/25 shadow-none">
		<Card.Header class="space-y-1 px-4 py-4">
			<Card.Title class="text-base">Périmètre musical</Card.Title>
			<Card.Description class="text-sm leading-relaxed">
				Le parcours suit la tradition savante occidentale, du classique au jazz, blues, rock et pop.
				Les traditions musicales du monde sont citées comme repères, sans être évaluées ici.
			</Card.Description>
		</Card.Header>
	</Card.Root>
	<p class="text-sm">
		<a href={resolve('/prototype/home')} class="underline-offset-4 hover:underline">
			Retour à l’accueil
		</a>
	</p>
</div>
