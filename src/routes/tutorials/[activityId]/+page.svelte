<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import LayerBadge from '#lib/components/LayerBadge.svelte';
	import TraditionBadge from '#lib/components/TraditionBadge.svelte';
	import TutorialOscillator from '#lib/components/TutorialOscillator.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		contentCatalog,
		createDefaultUserData,
		getActivity,
		getAdjacentTutorialStep,
		getProgress,
		getTopic,
		getTopicPath,
		getTutorialCurrentStep
	} from '#lib/domain/index.ts';
	import {
		activityKindLabel,
		activityTitle,
		progressStatusLabel,
		textBlockContent,
		topicTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	const activity = $derived(getActivity(contentCatalog, page.params.activityId ?? ''));
	const tutorial = $derived(activity?.kind === 'tutorial' ? activity : undefined);
	const topic = $derived(activity ? getTopic(contentCatalog, activity.topicId) : undefined);
	const path = $derived(topic ? getTopicPath(contentCatalog, topic.id) : []);

	let currentStepId = $state<string | null>(null);
	let initialized = $state(false);

	const currentStep = $derived(
		tutorial
			? (tutorial.steps.find((step) => step.id === currentStepId) ?? tutorial.steps[0])
			: undefined
	);
	const currentStepIndex = $derived(
		tutorial && currentStep ? tutorial.steps.findIndex((step) => step.id === currentStep.id) : -1
	);
	const status = $derived(
		activity && userDataStore.data
			? (getProgress(userDataStore.data, activity.id)?.status ?? 'not-started')
			: 'not-started'
	);
	const hasPrevious = $derived(currentStepIndex > 0);
	const hasNext = $derived(
		tutorial !== undefined && currentStepIndex >= 0 && currentStepIndex < tutorial.steps.length - 1
	);

	onMount(() => {
		let cancelled = false;
		void (async () => {
			await userDataStore.init();
			if (cancelled) return;
			const loaded = getActivity(contentCatalog, page.params.activityId ?? '');
			if (loaded?.kind === 'tutorial') {
				const data = userDataStore.data ?? createDefaultUserData();
				const step = getTutorialCurrentStep(loaded, data) ?? loaded.steps[0];
				if (step) {
					currentStepId = step.id;
					await userDataStore.recordTutorialStep(loaded.id, step.id);
				}
			}
			initialized = true;
		})();
		return () => {
			cancelled = true;
		};
	});

	async function go(direction: 'previous' | 'next') {
		if (!tutorial || !currentStep) return;
		const target = getAdjacentTutorialStep(tutorial, currentStep.id, direction);
		if (!target) return;
		currentStepId = target.id;
		await userDataStore.recordTutorialStep(tutorial.id, target.id);
	}
</script>

<svelte:head>
	<title>
		{tutorial ? `${activityTitle(tutorial)} · ${m.app_title()}` : m.activity_not_found()}
	</title>
</svelte:head>

{#if !tutorial || !topic}
	<Card.Root class="max-w-xl">
		<Card.Header>
			<Card.Title>{m.activity_not_found()}</Card.Title>
		</Card.Header>
		<Card.Content>
			<a href={resolve('/')} class={buttonVariants({ variant: 'outline' }) + ' no-underline'}>
				{m.back_to_topics()}
			</a>
		</Card.Content>
	</Card.Root>
{:else}
	<div class="flex flex-col gap-6">
		<nav
			aria-label="Breadcrumb"
			class="flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
		>
			<a
				href={resolve('/')}
				class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
			>
				{m.nav_topics()}
			</a>
			{#each path as ancestor (ancestor.id)}
				<span aria-hidden="true">/</span>
				<a
					href={resolve('/topics/[topicId]', { topicId: ancestor.id })}
					class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
				>
					{topicTitle(ancestor)}
				</a>
			{/each}
			<span aria-hidden="true">/</span>
			<span class="px-1 py-0.5 font-medium text-foreground">{activityTitle(tutorial)}</span>
		</nav>

		<header class="flex flex-col gap-2">
			<div class="flex flex-wrap items-center gap-2">
				<span
					class="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold tracking-wide text-secondary-foreground uppercase"
				>
					{activityKindLabel(tutorial.kind)}
				</span>
				<LayerBadge layer={tutorial.layer} />
				{#if tutorial.tradition}
					<TraditionBadge tradition={tutorial.tradition} />
				{/if}
				<span
					class="inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
					data-testid="tutorial-status"
				>
					<span
						class={[
							'inline-block h-2 w-2 rounded-full',
							status === 'done'
								? 'bg-emerald-500'
								: status === 'in-progress'
									? 'bg-amber-500'
									: 'bg-muted-foreground/40'
						]}
						aria-hidden="true"
					></span>
					{progressStatusLabel(status)}
				</span>
			</div>
			<h1 class="text-3xl font-semibold tracking-tight">{activityTitle(tutorial)}</h1>
			<p class="max-w-3xl text-base leading-relaxed text-muted-foreground">
				{m.tutorial_vibration_description()}
			</p>
		</header>

		{#if !initialized || !currentStep}
			<Card.Root>
				<Card.Content class="pt-6 text-sm text-muted-foreground">{m.loading()}</Card.Content>
			</Card.Root>
		{:else}
			<Card.Root>
				<Card.Header class="gap-3">
					<div
						class="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground"
					>
						<span data-testid="tutorial-step-counter">
							{m.tutorial_step_of()}
							{currentStepIndex + 1} / {tutorial.steps.length}
						</span>
						{#if status === 'done'}
							<span class="font-medium text-emerald-600 dark:text-emerald-400">
								{m.tutorial_completed()}
							</span>
						{/if}
					</div>
					<div class="flex gap-1.5" aria-hidden="true">
						{#each tutorial.steps as step, index (step.id)}
							<span
								class={[
									'h-1.5 flex-1 rounded-full',
									index <= currentStepIndex ? 'bg-primary' : 'bg-secondary'
								]}
							></span>
						{/each}
					</div>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					<div
						class="flex flex-col gap-4"
						data-testid="tutorial-current-step"
						data-step-id={currentStep.id}
					>
						{#each currentStep.blocks as block, index (`${currentStep.id}-${index}`)}
							{#if block.kind === 'text'}
								<p class="max-w-3xl text-base leading-relaxed">{textBlockContent(block)}</p>
							{:else if block.kind === 'oscillator'}
								<TutorialOscillator
									frequency={block.frequency}
									minFrequency={block.minFrequency}
									maxFrequency={block.maxFrequency}
								/>
							{/if}
						{/each}
					</div>
				</Card.Content>
				<Card.Footer class="flex flex-wrap items-center justify-between gap-3">
					<Button variant="outline" disabled={!hasPrevious} onclick={() => go('previous')}>
						← {m.tutorial_previous()}
					</Button>
					<Button disabled={!hasNext} onclick={() => go('next')}>
						{m.tutorial_next()} →
					</Button>
				</Card.Footer>
			</Card.Root>
		{/if}

		<div class="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
			<a
				href={resolve('/topics/[topicId]', { topicId: topic.id })}
				class={buttonVariants({ variant: 'ghost', size: 'sm' }) + ' no-underline'}
			>
				← {topicTitle(topic)}
			</a>
		</div>
	</div>
{/if}
