<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import LayerBadge from '#lib/components/LayerBadge.svelte';
	import QuestionView from '#lib/components/QuestionView.svelte';
	import TraditionBadge from '#lib/components/TraditionBadge.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		contentCatalog,
		defaultNoteNaming,
		getTopic,
		listPinnedQuestions,
		replayPinnedQuestion
	} from '#lib/domain/index.ts';
	import {
		questionText,
		quizAnswerLabel,
		representationLabel,
		topicTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	type ReplayState = {
		correct: boolean;
		expected: unknown;
	};

	let replays = $state<Record<string, ReplayState>>({});

	const pinned = $derived(
		(userDataStore.data ? [...listPinnedQuestions(userDataStore.data)].reverse() : []).map(
			(item) => ({
				...item,
				topic: getTopic(contentCatalog, item.question.topicId),
				replay: replays[item.id]
			})
		)
	);
	const loading = $derived(!userDataStore.ready || !userDataStore.data);
	const hideStaff = $derived(userDataStore.data?.settings.hideStaff === true);
	const noteNaming = $derived(
		userDataStore.data?.settings.noteNaming ?? defaultNoteNaming(getLocale())
	);
	const globalKeyboardNoteNames = $derived(userDataStore.data?.settings.keyboardNoteNames ?? true);

	onMount(() => {
		void userDataStore.init();
	});

	function answerPinned(pinnedId: string, value: unknown) {
		const data = userDataStore.data;
		if (!data) return;
		const result = replayPinnedQuestion(data, pinnedId, value);
		replays = {
			...replays,
			[pinnedId]: { correct: result.correct, expected: result.expectedAnswer.value }
		};
	}

	async function unpin(pinnedId: string) {
		await userDataStore.unpinQuestion(pinnedId);
		replays = Object.fromEntries(Object.entries(replays).filter(([key]) => key !== pinnedId));
	}

	function formatDate(iso: string): string {
		const date = new Date(iso);
		if (Number.isNaN(date.getTime())) return iso;
		return new Intl.DateTimeFormat(getLocale(), {
			dateStyle: 'medium',
			timeStyle: 'short'
		}).format(date);
	}
</script>

<svelte:head>
	<title>{m.pinned_title()} · {m.app_title()}</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<nav
		aria-label={m.nav_breadcrumb()}
		class="flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
	>
		<a
			href={resolve('/')}
			class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
		>
			{m.nav_topics()}
		</a>
		<span aria-hidden="true">/</span>
		<span class="px-1 py-0.5 font-medium text-foreground">{m.nav_pinned()}</span>
	</nav>

	<header class="flex flex-col gap-2">
		<h1 class="text-3xl font-semibold tracking-tight">{m.pinned_title()}</h1>
		<p class="max-w-3xl text-base leading-relaxed text-muted-foreground">
			{m.pinned_description()}
		</p>
	</header>

	{#if loading}
		<p class="text-sm text-muted-foreground">{m.loading()}</p>
	{:else if pinned.length === 0}
		<Card.Root>
			<Card.Content class="flex flex-col gap-4 py-6">
				<p class="text-sm text-muted-foreground" data-testid="pinned-empty">{m.pinned_empty()}</p>
				<div>
					<a
						href={resolve('/topics/[topicId]', { topicId: 'sound-acoustics' })}
						class={buttonVariants({ variant: 'outline' }) + ' no-underline'}
					>
						{m.nav_topics()}
					</a>
				</div>
			</Card.Content>
		</Card.Root>
	{:else}
		<div class="flex flex-col gap-4" data-testid="pinned-list">
			{#each pinned as item (item.id)}
				<Card.Root data-testid="pinned-item" data-pinned-id={item.id}>
					<Card.Header class="gap-3">
						<div class="flex flex-wrap items-center gap-2">
							<LayerBadge layer={item.question.layer} />
							{#if item.question.tradition}
								<TraditionBadge tradition={item.question.tradition} />
							{/if}
							<span
								class="rounded-full border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
								data-testid="pinned-representation"
							>
								{m.pinned_representation()}: {representationLabel(
									item.question.representations.default
								)}
							</span>
						</div>
						<Card.Title class="text-lg leading-snug">{questionText(item.question)}</Card.Title>
						<Card.Description class="text-xs">
							{#if item.topic}
								{m.pinned_topic()}: {topicTitle(item.topic)}
								·
							{/if}
							{m.pinned_pinned_at()}
							{formatDate(item.pinnedAt)}
						</Card.Description>
					</Card.Header>
					<Card.Content class="flex flex-col gap-4">
						<div class="flex flex-col gap-2">
							<h2 class="text-sm font-semibold">{m.pinned_replay_title()}</h2>
							<QuestionView
								question={item.question}
								mode="pinned"
								{hideStaff}
								{noteNaming}
								{globalKeyboardNoteNames}
								onAnswer={(value: unknown) => answerPinned(item.id, value)}
							/>
							{#if item.replay}
								<div
									class={[
										'rounded-lg border p-3 text-sm',
										item.replay.correct
											? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
											: 'border-destructive/40 bg-destructive/10 text-destructive'
									]}
									data-testid="pinned-feedback"
									data-correct={item.replay.correct ? 'true' : 'false'}
								>
									<p class="font-semibold">
										{item.replay.correct ? m.quiz_feedback_correct() : m.quiz_feedback_incorrect()}
									</p>
									{#if !item.replay.correct}
										<p class="mt-1">
											{m.quiz_feedback_expected()}
											{quizAnswerLabel(item.replay.expected, { noteNaming })}
										</p>
									{/if}
								</div>
							{/if}
							<p class="text-xs text-muted-foreground">{m.pinned_replay_hint()}</p>
						</div>
					</Card.Content>
					<Card.Footer class="justify-end">
						<Button
							variant="outline"
							size="sm"
							onclick={() => unpin(item.id)}
							data-testid="pinned-unpin"
						>
							{m.pinned_unpin()}
						</Button>
					</Card.Footer>
				</Card.Root>
			{/each}
		</div>
	{/if}
</div>
