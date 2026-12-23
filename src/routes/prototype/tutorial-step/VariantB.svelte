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
		<div class="mx-auto w-full max-w-4xl space-y-5">
			<header class="space-y-3 border-b pb-5">
				<LessonBreadcrumb />
				<div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
					<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">{LESSON.title}</h1>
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

			<div class="space-y-2">
				<h2 class="text-lg font-semibold tracking-tight">{content.title}</h2>
				<p class="text-sm leading-relaxed text-muted-foreground sm:text-base">{content.body}</p>
			</div>

			<div class="rounded-2xl border bg-card p-4 shadow-sm" data-testid="representation-block">
				{#if !state.representationLessonCompleted}
					<div class="mb-1 flex justify-end">
						<HelpPopoverButton {state} />
					</div>
				{/if}
				<NotePlayground model={state} />
			</div>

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

			<div class="space-y-2 border-t pt-5">
				<div class="flex items-center justify-between gap-3">
					<div class="flex items-center gap-2">
						{#if state.step > 1}
							<Button variant="outline" onclick={() => state.previous()} data-testid="prev-button">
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
	{/if}
</div>
