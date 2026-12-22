<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import HelpSurface from './HelpSurface.svelte';
	import MiniQuiz from './MiniQuiz.svelte';
	import NotePlayground from './NotePlayground.svelte';
	import { LESSON, STEP_CONTENT, type TutorialPrototypeState } from './prototype-state.svelte';

	let { state }: { state: TutorialPrototypeState } = $props();
	const content = $derived(STEP_CONTENT[state.step]);
</script>

<div class="-mx-4 pb-16 sm:-mx-10" data-testid="variant-c">
	{#if state.finished}
		<div class="flex min-h-[60vh] items-center justify-center px-4">
			<div class="w-full max-w-lg rounded-3xl border bg-card p-8 text-center shadow-xl">
				<div
					class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-4xl text-emerald-700"
				>
					✓
				</div>
				<h1 class="text-3xl font-semibold tracking-tight">Leçon terminée !</h1>
				<p class="mt-2 text-sm text-muted-foreground">
					Vous savez maintenant nommer les notes sur le clavier.
				</p>
				<div class="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
					<a
						href={resolve('/topics/[topicId]', { topicId: LESSON.nextTopicId })}
						class={buttonVariants({ variant: 'default', size: 'lg' }) + ' no-underline'}
						data-testid="next-topic"
					>
						Sujet suivant
					</a>
					<a
						href={resolve('/topics/[topicId]', { topicId: LESSON.topicId })}
						class={buttonVariants({ variant: 'outline', size: 'lg' }) + ' no-underline'}
						data-testid="back-to-topic"
					>
						Retour au sujet
					</a>
				</div>
			</div>
		</div>
	{:else}
		<section
			class="border-b border-border/60 bg-gradient-to-b from-primary/10 via-background to-background px-3 pt-4 pb-10 sm:px-6"
		>
			<div class="mx-auto grid max-w-5xl gap-4 lg:grid-cols-[minmax(0,1fr)_13rem] lg:items-stretch">
				<div class="min-w-0">
					<div class="mb-3 flex items-center justify-between gap-3">
						<div>
							<p class="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
								{LESSON.title}
							</p>
							<h1 class="text-lg font-semibold tracking-tight sm:text-xl">
								Étape {state.step} sur {LESSON.totalSteps} · {content.title}
							</h1>
						</div>
						<div class="flex shrink-0 gap-1.5" aria-hidden="true">
							{#each [1, 2, 3] as stepNumber (stepNumber)}
								<span
									class={[
										'h-2 w-6 rounded-full sm:w-8',
										stepNumber <= state.step ? 'bg-primary' : 'bg-muted'
									]}
								></span>
							{/each}
						</div>
					</div>

					<div class="rounded-3xl border bg-card/95 p-3 shadow-xl sm:p-5">
						<NotePlayground model={state} large />
					</div>
				</div>

				{#if !state.representationLessonCompleted}
					<aside
						class="hidden flex-col justify-between rounded-2xl border bg-card/80 p-4 shadow-sm lg:sticky lg:top-24 lg:flex"
						aria-label="Aide clavier"
						data-testid="help-side-panel"
					>
						<div>
							<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
								Aide
							</p>
							<h2 class="mt-1 text-base font-semibold">Lire le clavier</h2>
							<p class="mt-2 text-xs leading-relaxed text-muted-foreground">
								Repérez le groupe de deux touches noires : le Do est juste à sa gauche.
							</p>
						</div>
						<Button
							variant="outline"
							size="sm"
							class="mt-4 w-full"
							onclick={() => state.openHelp()}
							data-testid="help-button"
						>
							Apprendre le clavier
						</Button>
					</aside>
				{/if}
			</div>

			{#if !state.representationLessonCompleted}
				<div
					class="mx-auto mt-3 flex max-w-5xl items-center justify-between gap-3 rounded-xl border bg-card/90 px-3 py-2 text-xs shadow-sm lg:hidden"
					data-testid="help-bottom-bar"
				>
					<span class="text-muted-foreground">Besoin d'aide pour lire le clavier ?</span>
					<button
						type="button"
						class="shrink-0 font-semibold text-primary underline underline-offset-4"
						onclick={() => state.openHelp()}
					>
						Apprendre le clavier
					</button>
				</div>
			{/if}
		</section>

		<div class="relative z-10 mx-auto -mt-6 max-w-3xl px-3 sm:px-6">
			<div class="rounded-2xl border bg-card p-4 shadow-xl sm:p-5">
				<div class="flex flex-col gap-4">
					<p class="text-sm leading-relaxed text-muted-foreground">{content.body}</p>

					{#if state.step === 2}
						<MiniQuiz {state} />
					{:else if state.step === 3}
						<div class="rounded-lg border-l-4 border-primary bg-accent/40 p-3 text-sm">
							Vous pouvez encore revenir au mini-quiz avec « Précédent » avant de terminer.
						</div>
					{/if}

					<div class="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
						<div class="flex items-center gap-2">
							{#if state.step > 1}
								<Button
									variant="outline"
									size="sm"
									onclick={() => state.previous()}
									data-testid="prev-button"
								>
									Précédent
								</Button>
							{/if}
							{#if state.step < 3}
								<button
									type="button"
									class="px-2 py-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
									onclick={() => state.requestSkip()}
									data-testid="skip-button"
								>
									Passer
								</button>
							{/if}
						</div>

						<div class="flex flex-col items-end gap-1">
							{#if state.step < 3}
								<Button
									disabled={!state.nextEnabled}
									onclick={() => state.next()}
									data-testid="next-button"
								>
									Suivant
								</Button>
							{:else}
								<Button onclick={() => state.finish()} data-testid="finish-button">Terminer</Button>
							{/if}
							{#if state.step < 3 && !state.nextEnabled}
								<p class="max-w-xs text-right text-[11px] text-amber-700" data-testid="gate-hint">
									{state.currentHint}
								</p>
							{/if}
						</div>
					</div>
				</div>
			</div>
		</div>

		<HelpSurface open={state.helpOpen} mode="sheet" onClose={() => state.closeHelp()} />
	{/if}
</div>
