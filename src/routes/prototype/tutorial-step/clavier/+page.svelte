<script lang="ts">
	import { resolve } from '$app/paths';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
</script>

<div class="mx-auto w-full max-w-xl py-6" data-testid="keyboard-tutorial-placeholder">
	<Card.Root>
		<Card.Header>
			<p class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
				Placeholder du prototype
			</p>
			<Card.Title>Tutoriel Clavier</Card.Title>
			<Card.Description>
				Tutoriel spécialisé de la représentation Clavier, à remplacer par le vrai parcours.
			</Card.Description>
		</Card.Header>
		<Card.Content class="space-y-3 text-sm text-muted-foreground">
			<p>
				Ce parcours expliquera comment lire les touches blanches et noires, repérer Do et retrouver
				les notes sur le clavier.
			</p>
		</Card.Content>
		<Card.Footer>
			<a
				href={resolve('/prototype/tutorial-step')}
				class={buttonVariants({ variant: 'outline' }) + ' no-underline'}
				data-testid="back-to-prototype"
			>
				Retour au tutoriel
			</a>
		</Card.Footer>
	</Card.Root>
</div>
