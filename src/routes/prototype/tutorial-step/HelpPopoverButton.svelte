<script lang="ts">
	import { resolve } from '$app/paths';
	import { Popover } from 'bits-ui';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import type { TutorialPrototypeState } from './prototype-state.svelte';

	let { state }: { state: TutorialPrototypeState } = $props();
</script>

{#if !state.representationLessonCompleted}
	<Popover.Root open={state.helpOpen} onOpenChange={(open) => state.setHelpOpen(open)}>
		<Popover.Trigger
			class="flex h-7 w-7 items-center justify-center rounded-full border bg-card text-sm font-semibold text-muted-foreground shadow-sm hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
			aria-label="Aide : apprendre le clavier"
			data-testid="help-button"
		>
			?
		</Popover.Trigger>
		<Popover.Portal>
			<Popover.Content
				side="bottom"
				align="end"
				sideOffset={8}
				collisionPadding={8}
				class="z-50 w-72 max-w-[calc(100vw-1rem)] rounded-xl border bg-popover p-4 text-popover-foreground shadow-xl outline-none"
				data-testid="help-surface"
			>
				<div class="flex items-start justify-between gap-3">
					<div>
						<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
							Aide
						</p>
						<h3 class="text-base font-semibold">Apprendre le clavier</h3>
					</div>
					<button
						type="button"
						class="rounded-md px-1.5 py-0.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
						aria-label="Fermer l'aide"
						onclick={() => state.closeHelp()}
					>
						✕
					</button>
				</div>
				<div class="mt-3 space-y-2 text-sm leading-relaxed">
					<p>
						Les touches blanches se nomment, de gauche à droite : <strong>
							Do, Ré, Mi, Fa, Sol, La, Si
						</strong>. Après Si vient Do, une octave plus haut.
					</p>
					<p>
						Repérez les touches noires : elles vont par groupes de deux puis de trois. Le <strong>
							Do
						</strong> se trouve juste à gauche du groupe de deux touches noires.
					</p>
					<p class="text-xs text-muted-foreground">
						Chaque note a une fréquence : La vibre à 440 Hz. Utilisez ↑ / ↓ ou glissez le doigt sur
						les touches pour changer de note.
					</p>
				</div>
				<a
					href={resolve('/prototype/tutorial-step/clavier')}
					class={buttonVariants({ variant: 'outline', size: 'sm' }) + ' mt-3 w-full no-underline'}
					data-testid="open-keyboard-tutorial"
				>
					Ouvrir le tutoriel Clavier
				</a>
			</Popover.Content>
		</Popover.Portal>
	</Popover.Root>
{/if}
