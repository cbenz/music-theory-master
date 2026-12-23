<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import HelpPopoverButton from './HelpPopoverButton.svelte';
	import LessonBreadcrumb from './LessonBreadcrumb.svelte';
	import MiniQuiz from './MiniQuiz.svelte';
	import NotePlayground from './NotePlayground.svelte';
	import Progress from './Progress.svelte';
	import { LESSON, STEP_CONTENT, type TutorialPrototypeState } from './prototype-state.svelte';

	let { state }: { state: TutorialPrototypeState } = $props();
	const content = $derived(STEP_CONTENT[state.step]);
</script>

<div class="mx-auto w-full max-w-3xl pb-16" data-testid="variant-a">
	{#if state.finished}
		<Card.Root class="mx-auto max-w-xl">
			<Card.Header class="items-center text-center">
				<div
					class="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700"
				>
					✓
				</div>
				<Card.Title>Leçon terminée !</Card.Title>
				<Card.Description>Vous savez maintenant nommer les notes sur le clavier.</Card.Description>
			</Card.Header>
			<Card.Content class="text-center text-sm text-muted-foreground">
				{LESSON.title} · {LESSON.totalSteps} étapes
			</Card.Content>
			<Card.Footer class="flex-col gap-2 sm:flex-row sm:justify-center">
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
			</Card.Footer>
		</Card.Root>
	{:else}
		<div class="mb-4 flex items-center gap-3">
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

		<Card.Root>
			<Card.Header>
				<LessonBreadcrumb class="mb-2" />
				<Card.Title>{LESSON.title}</Card.Title>
			</Card.Header>

			<Card.Content class="space-y-5">
				<div class="space-y-1.5">
					<h2 class="text-lg font-semibold tracking-tight">{content.title}</h2>
					<p class="text-sm leading-relaxed text-muted-foreground">{content.body}</p>
				</div>

				<div class="relative rounded-xl border bg-muted/20 p-4" data-testid="representation-block">
					{#if !state.representationLessonCompleted}
						<div class="mb-1 flex justify-end">
							<HelpPopoverButton {state} />
						</div>
					{/if}
					<NotePlayground model={state} />
				</div>

				{#if state.step === 2}
					<MiniQuiz {state} />
				{:else if state.step === 3}
					<div
						class="rounded-lg border-l-4 border-primary bg-accent/40 p-3 text-sm text-foreground/90"
					>
						Vous pouvez encore revenir au mini-quiz avec « Précédent » avant de terminer.
					</div>
				{/if}
			</Card.Content>

			<Card.Footer
				class="flex flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between"
			>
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

				<div class="flex flex-col gap-1.5 sm:items-end">
					{#if state.step < 3}
						<Button
							disabled={!state.nextEnabled}
							onclick={() => state.next()}
							data-testid="next-button"
						>
							Suivant
						</Button>
						{#if !state.nextEnabled}
							<p class="max-w-xs text-xs text-amber-700 sm:text-right" data-testid="gate-hint">
								{state.currentHint}
							</p>
						{/if}
					{:else}
						<Button onclick={() => state.finish()} data-testid="finish-button">Terminer</Button>
					{/if}
				</div>
			</Card.Footer>
		</Card.Root>
	{/if}
</div>
