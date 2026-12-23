<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import HelpPopoverButton from './HelpPopoverButton.svelte';
	import LessonBreadcrumb from './LessonBreadcrumb.svelte';
	import MiniQuiz from './MiniQuiz.svelte';
	import NotePlayground from './NotePlayground.svelte';
	import Progress from './Progress.svelte';
	import { LESSON, STEP_CONTENT, type TutorialPrototypeState } from './prototype-state.svelte';

	let { state }: { state: TutorialPrototypeState } = $props();
	const content = $derived(STEP_CONTENT[state.step]);
</script>

<div class="-mx-4 pb-24 sm:-mx-10" data-testid="variant-c">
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
			class="border-b border-border/60 bg-gradient-to-b from-primary/10 via-background to-background px-3 pt-3 pb-5 sm:px-6"
		>
			<div class="mx-auto max-w-5xl">
				<header class="mb-2 space-y-1.5">
					<LessonBreadcrumb />
					<div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
						<h1 class="text-xl font-semibold tracking-tight sm:text-2xl">{LESSON.title}</h1>
						<div class="flex items-center gap-3 sm:w-72">
							<span
								class="shrink-0 text-xs font-medium tracking-wide whitespace-nowrap text-muted-foreground uppercase"
							>
								Étape {state.step} sur {LESSON.totalSteps}
							</span>
							<Progress
								value={state.step}
								max={LESSON.totalSteps}
								class="h-2 flex-1"
								aria-label="Progression de la leçon"
							/>
						</div>
					</div>
				</header>

				<div
					class="rounded-3xl border bg-card/95 p-3 shadow-xl sm:p-5"
					data-testid="representation-block"
				>
					{#if !state.representationLessonCompleted}
						<div class="mb-1 flex justify-end">
							<HelpPopoverButton {state} />
						</div>
					{/if}
					<NotePlayground model={state} large />
				</div>
			</div>
		</section>

		<div
			class="sticky bottom-[4.75rem] z-30 mx-auto mt-4 w-[calc(100%-1.5rem)] max-w-3xl sm:w-auto sm:px-6"
		>
			<div
				class="max-h-[min(70vh,36rem)] overflow-y-auto rounded-2xl border bg-card/95 p-4 shadow-2xl backdrop-blur"
				data-testid="floating-panel"
			>
				<div class="flex flex-col gap-4">
					<div class="space-y-1">
						<h2 class="text-base font-semibold tracking-tight">{content.title}</h2>
						<p class="text-sm leading-snug text-muted-foreground">{content.body}</p>
					</div>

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
	{/if}
</div>
