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

<div class="pb-16" data-testid="variant-b">
	{#if state.finished}
		<div class="mx-auto max-w-xl rounded-2xl border bg-card p-8 text-center shadow-sm">
			<div
				class="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-700"
			>
				✓
			</div>
			<h1 class="text-2xl font-semibold tracking-tight">Leçon terminée !</h1>
			<p class="mt-2 text-sm text-muted-foreground">
				Vous savez maintenant nommer les notes sur le clavier.
			</p>
			<div class="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
				<a
					href={resolve('/topics/[topicId]', { topicId: LESSON.nextTopicId })}
					class={buttonVariants({ variant: 'default' }) + ' no-underline'}
					data-testid="next-topic"
				>
					Sujet suivant
				</a>
				<a
					href={resolve('/topics/[topicId]', { topicId: LESSON.topicId })}
					class={buttonVariants({ variant: 'outline' }) + ' no-underline'}
					data-testid="back-to-topic"
				>
					Retour au sujet
				</a>
			</div>
		</div>
	{:else}
		<div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:items-start">
			<div class="min-w-0 space-y-5">
				<header class="space-y-2 border-b pb-5">
					<p class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
						{LESSON.title} · Étape {state.step} sur {LESSON.totalSteps}
					</p>
					<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">{content.title}</h1>
					<p class="text-sm leading-relaxed text-muted-foreground sm:text-base">{content.body}</p>
				</header>

				{#if state.step === 2}
					<section aria-label="Mini-quiz" class="space-y-3">
						<h2 class="text-base font-semibold">Mini-quiz</h2>
						<MiniQuiz {state} />
					</section>
				{:else if state.step === 3}
					<div class="rounded-lg border-l-4 border-primary bg-accent/40 p-4 text-sm">
						Vous pouvez encore revenir au mini-quiz avec « Précédent » avant de terminer.
					</div>
				{/if}

				{#if !state.representationLessonCompleted}
					<p class="text-sm text-muted-foreground" data-testid="help-baseline">
						Tu ne sais pas lire le clavier ?
						<button
							type="button"
							class="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
							onclick={() => state.openHelp()}
							data-testid="help-button"
						>
							Apprendre le clavier
						</button>
					</p>
				{/if}

				<div class="space-y-2 border-t pt-5">
					<div class="flex items-center justify-between gap-3">
						<div class="flex items-center gap-2">
							{#if state.step > 1}
								<Button
									variant="outline"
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
					</div>
					{#if state.step < 3 && !state.nextEnabled}
						<p class="text-right text-xs text-amber-700" data-testid="gate-hint">
							{state.currentHint}
						</p>
					{/if}
				</div>
			</div>

			<aside class="lg:sticky lg:top-24">
				<div class="rounded-xl border bg-card p-4 shadow-sm">
					<div class="mb-3 flex items-center justify-between gap-2">
						<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
							Espace de manipulation
						</p>
						<span class="text-[10px] text-muted-foreground">Étape {state.step}/3</span>
					</div>
					<NotePlayground model={state} />
				</div>
			</aside>
		</div>

		<HelpSurface open={state.helpOpen} mode="sheet" onClose={() => state.closeHelp()} />
	{/if}
</div>
