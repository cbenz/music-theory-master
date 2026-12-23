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

<div class="relative w-full max-w-full min-w-0 overflow-x-clip pb-24" data-testid="variant-c">
	{#if state.finished}
		<div class="flex min-h-[60vh] items-center justify-center px-4">
			<div
				class="relative w-full max-w-lg overflow-hidden rounded-3xl border bg-card p-8 text-center shadow-xl"
			>
				<Confetti />
				<div
					class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-4xl text-emerald-700"
				>
					✓
				</div>
				<h1 class="text-3xl font-semibold tracking-tight">Tutoriel terminé</h1>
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
			class="w-full max-w-full border-b border-border/60 bg-gradient-to-b from-primary/10 via-background to-background px-3 pt-3 pb-4 sm:px-6"
		>
			<div class="mx-auto w-full max-w-5xl min-w-0">
				<header class="mb-2 space-y-1.5">
					<LessonBreadcrumb />
					<div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
						<h1 class="min-w-0 text-xl font-semibold tracking-tight sm:text-2xl">
							{LESSON.title}
						</h1>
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

				<div
					class="w-full max-w-full min-w-0 rounded-3xl border bg-card/95 p-3 shadow-xl"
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

		<div class="sticky bottom-[4.75rem] z-30 mx-auto mt-4 w-full max-w-3xl px-3 sm:px-6">
			<div
				class="flex max-h-[min(62vh,32rem)] w-full max-w-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-card/95 shadow-2xl backdrop-blur"
				data-testid="floating-panel"
			>
				<div class="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-3">
					<div
						class={[
							'min-w-0',
							state.step === 1
								? 'grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(15rem,20rem)] sm:items-start'
								: 'space-y-3'
						]}
					>
						<div class="min-w-0 space-y-1">
							<h2 class="text-base font-semibold tracking-tight">{content.title}</h2>
							<p class="text-sm leading-snug text-muted-foreground">{content.body}</p>
						</div>
						{#if state.step === 1}
							<div class="min-w-0">
								<MiniQuizCard {state} compact />
							</div>
						{/if}
					</div>
				</div>
				<div class="shrink-0 border-t p-3">
					<ActionBar {state} compact flush />
				</div>
			</div>
		</div>
	{/if}
</div>
