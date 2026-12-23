<script lang="ts">
	import { resolve } from '$app/paths';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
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

<div class="mx-auto w-full max-w-4xl min-w-0 pb-16" data-testid="tutorial-step">
	{#if state.finished}
		<div
			class="relative mx-auto max-w-xl overflow-hidden rounded-2xl border bg-card p-8 text-center shadow-sm"
		>
			<Confetti />
			<div
				class="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-700"
			>
				✓
			</div>
			<h1 class="text-2xl font-semibold tracking-tight">Tutoriel terminé</h1>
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
		<div class="min-w-0 space-y-5">
			<header class="space-y-3 border-b pb-5">
				<LessonBreadcrumb />
				<div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
					<h1 class="min-w-0 text-2xl font-semibold tracking-tight sm:text-3xl">{LESSON.title}</h1>
					<div class="flex min-w-0 items-center gap-3 sm:w-72">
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
				</div>
				{#if state.stepReward}
					<RewardBadge>Étape précédente validée</RewardBadge>
				{/if}
			</header>

			<div class="min-w-0 space-y-2">
				<h2 class="text-lg font-semibold tracking-tight">{content.title}</h2>
				<p class="text-sm leading-relaxed text-muted-foreground sm:text-base">{content.body}</p>
			</div>

			<div
				class="min-w-0 rounded-2xl border bg-card p-4 shadow-sm"
				data-testid="representation-block"
			>
				<div class="mb-3 flex items-start justify-between gap-3">
					<p
						class={[
							'min-w-0 text-sm leading-snug',
							state.manipulationInstructionDone ? 'font-medium text-emerald-700' : 'text-foreground'
						]}
						data-testid="manipulation-instruction"
					>
						{state.manipulationInstruction}
					</p>
					{#if !state.representationLessonCompleted}
						<HelpPopoverButton {state} />
					{/if}
				</div>
				<NotePlayground model={state} />
			</div>

			{#if state.step === 1}
				<MiniQuizCard {state} />
			{/if}

			<div class="border-t pt-4">
				<ActionBar {state} flush />
			</div>
		</div>
	{/if}
</div>
