<script lang="ts">
	import { resolve } from '$app/paths';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import ActionBar from './ActionBar.svelte';
	import Confetti from './Confetti.svelte';
	import HelpPopoverButton from './HelpPopoverButton.svelte';
	import LessonBreadcrumb from './LessonBreadcrumb.svelte';
	import MiniQuizCard from './MiniQuizCard.svelte';
	import NotePlayground from './NotePlayground.svelte';
	import Progress from './Progress.svelte';
	import RewardBadge from './RewardBadge.svelte';
	import { LESSON, STEP_CONTENT, type TutorialPrototypeState } from './prototype-state.svelte';

	let { state }: { state: TutorialPrototypeState } = $props();
	const content = $derived(STEP_CONTENT[state.step]);
</script>

<div class="mx-auto w-full max-w-3xl min-w-0 pb-16" data-testid="variant-a">
	{#if state.finished}
		<Card.Root class="relative mx-auto max-w-xl overflow-hidden">
			<Confetti />
			<Card.Header class="items-center text-center">
				<div
					class="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700"
				>
					✓
				</div>
				<Card.Title>Tutoriel terminé</Card.Title>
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
				class="h-2 min-w-0 flex-1"
				aria-label="Progression du tutoriel"
			/>
		</div>

		{#if state.stepReward}
			<div class="mb-3">
				<RewardBadge>Étape précédente validée</RewardBadge>
			</div>
		{/if}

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
			</Card.Content>
		</Card.Root>

		{#if state.step === 1}
			<div class="mt-4">
				<MiniQuizCard {state} />
			</div>
		{/if}

		<div class="mt-4 rounded-xl border bg-card px-6 py-5 shadow-sm">
			<ActionBar {state} flush />
		</div>
	{/if}
</div>
