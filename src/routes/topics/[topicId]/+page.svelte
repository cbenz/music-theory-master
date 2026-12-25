<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.ts';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import * as Timeline from '#lib/components/ui/timeline/index.ts';
	import ExplorerAction from '#lib/components/v2/ExplorerAction.svelte';
	import StatusDot from '#lib/components/v2/StatusDot.svelte';
	import TreeAction from '#lib/components/v2/TreeAction.svelte';
	import {
		contentCatalogV2,
		createDefaultUserData,
		deriveV2TopicCompletion,
		getV2Topic,
		getV2TopicPath,
		type Section
	} from '#lib/domain/index.ts';
	import {
		v2ActivityDescription,
		v2SectionTitle,
		v2StatusLabel,
		v2TopicTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	const topic = $derived(getV2Topic(contentCatalogV2, page.params.topicId ?? ''));
	const path = $derived(topic ? getV2TopicPath(contentCatalogV2, topic.id) : []);
	const sections = $derived(path.filter((node): node is Section => !('activity' in node)));
	const data = $derived(userDataStore.data ?? createDefaultUserData());
	const completion = $derived(topic ? deriveV2TopicCompletion(data, topic.id) : undefined);
	const progress = $derived(topic ? data.topicProgress[topic.id] : undefined);
	const bestScore = $derived(completion?.bestScore);

	type SessionEntry = {
		id: string;
		at: string;
		kind: string;
		result: string;
	};

	const sessions = $derived.by((): SessionEntry[] => {
		if (!topic) return [];
		const entries: SessionEntry[] = [];
		for (const [index, session] of (progress?.quiz.recentSessions ?? []).entries()) {
			const percent = session.total > 0 ? Math.round((session.score / session.total) * 100) : 0;
			entries.push({
				id: `quiz-${index}-${session.at}`,
				at: session.at,
				kind: m.activity_kind_quiz(),
				result: m.v2_session_quiz_result({
					score: session.score,
					total: session.total,
					percent
				})
			});
		}
		if (progress?.tutorial.completedAt) {
			entries.push({
				id: `tutorial-${progress.tutorial.completedAt}`,
				at: progress.tutorial.completedAt,
				kind: m.activity_kind_tutorial(),
				result: m.v2_session_tutorial_title()
			});
		}
		return entries.sort((left, right) => Date.parse(right.at) - Date.parse(left.at));
	});

	function formatDate(iso: string): string {
		const date = new Date(iso);
		if (Number.isNaN(date.getTime())) return iso;
		return new Intl.DateTimeFormat(getLocale(), {
			dateStyle: 'medium',
			timeStyle: 'short'
		}).format(date);
	}

	function statusBadgeClass(status: string): string {
		if (status === 'done') {
			return 'border-emerald-600/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200';
		}
		if (status === 'in-progress') {
			return 'border-amber-600/30 bg-amber-500/10 text-amber-800 dark:text-amber-200';
		}
		return 'border-border bg-secondary text-secondary-foreground';
	}
</script>

<svelte:head>
	<title>
		{topic ? `${v2TopicTitle(topic)} · ${m.app_title()}` : m.app_title()}
	</title>
</svelte:head>

{#if !topic || !completion}
	<Card.Root class="max-w-xl">
		<Card.Header>
			<Card.Title>{m.topic_not_found()}</Card.Title>
		</Card.Header>
		<Card.Content>
			<a href={resolve('/')} class={buttonVariants({ variant: 'outline' }) + ' no-underline'}>
				{m.back_to_topics()}
			</a>
		</Card.Content>
	</Card.Root>
{:else}
	<div class="flex flex-col gap-6 pb-16" data-testid="v2-topic-page">
		<div class="flex flex-wrap items-center gap-3">
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				href={`${resolve('/')}?highlight=${encodeURIComponent(topic?.id ?? '')}`}
				class={buttonVariants({ variant: 'ghost', size: 'sm' }) + ' no-underline'}
				data-testid="topic-back"
			>
				← {m.v2_back_to_tree()}
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
			<Breadcrumb.Root aria-label={m.nav_breadcrumb()}>
				<Breadcrumb.List>
					<Breadcrumb.Item>
						<Breadcrumb.Link href={resolve('/')}>{m.nav_topics()}</Breadcrumb.Link>
					</Breadcrumb.Item>
					{#each sections as section (section.id)}
						<Breadcrumb.Separator />
						<Breadcrumb.Item>
							<span class="text-muted-foreground">{v2SectionTitle(section)}</span>
						</Breadcrumb.Item>
					{/each}
					<Breadcrumb.Separator />
					<Breadcrumb.Item>
						<Breadcrumb.Page>{v2TopicTitle(topic)}</Breadcrumb.Page>
					</Breadcrumb.Item>
				</Breadcrumb.List>
			</Breadcrumb.Root>
		</div>

		<header class="flex flex-col gap-3">
			<div class="flex flex-wrap items-center gap-2">
				<h1 class="text-3xl font-semibold tracking-tight">{v2TopicTitle(topic)}</h1>
				<span
					class={[
						'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
						statusBadgeClass(completion.status)
					]}
					data-testid="topic-status-badge"
					data-status={completion.status}
				>
					<StatusDot status={completion.status} />
					{v2StatusLabel(completion.status)}
				</span>
			</div>
			<p class="max-w-2xl text-sm leading-relaxed text-muted-foreground">
				{v2ActivityDescription(topic.activity)}
			</p>
		</header>

		<div class="flex flex-wrap items-center gap-3">
			<div
				class="inline-flex items-baseline gap-2 rounded-lg border bg-card px-3 py-2 shadow-sm"
				data-testid="topic-best-score"
			>
				<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{m.v2_best_score()}
				</span>
				<span class="text-xl font-semibold tracking-tight tabular-nums">
					{#if bestScore !== undefined}
						{bestScore} %
					{:else}
						{m.v2_best_score_none()}
					{/if}
				</span>
			</div>
			<div
				class="flex flex-wrap items-center gap-2"
				role="group"
				aria-label={m.v2_topic_actions_label()}
			>
				<TreeAction
					title={m.activity_kind_tutorial()}
					description={m.v2_topic_tutorial_description({ topic: v2TopicTitle(topic) })}
					ariaLabel={`${m.activity_kind_tutorial()} · ${v2TopicTitle(topic)}`}
					href={resolve('/tutorials/[activityId]', { activityId: topic.id })}
					testId="topic-page-tutorial"
				>
					{m.activity_kind_tutorial()}
				</TreeAction>
				<TreeAction
					title={m.activity_kind_quiz()}
					description={m.v2_topic_quiz_description({ topic: v2TopicTitle(topic) })}
					ariaLabel={`${m.activity_kind_quiz()} · ${v2TopicTitle(topic)}`}
					href={resolve('/topics/[topicId]/quiz', { topicId: topic.id })}
					testId="topic-page-quiz"
				>
					{m.activity_kind_quiz()}
				</TreeAction>
				<ExplorerAction explorers={topic.explore ?? []} testId="topic-page-explorer" />
			</div>
		</div>

		<Card.Root class="max-w-2xl" data-testid="topic-sessions">
			<Card.Header class="gap-1">
				<Card.Title>{m.v2_sessions_heading()}</Card.Title>
			</Card.Header>
			<Card.Content>
				{#if sessions.length === 0}
					<p class="text-sm text-muted-foreground">{m.quiz_stat_no_sessions()}</p>
				{:else}
					<Timeline.Root>
						{#each sessions as session (session.id)}
							<Timeline.Item>
								<Timeline.Separator />
								<Timeline.Content>
									<Timeline.Date>{formatDate(session.at)}</Timeline.Date>
									<Timeline.Title>{session.kind} · {session.result}</Timeline.Title>
								</Timeline.Content>
							</Timeline.Item>
						{/each}
					</Timeline.Root>
				{/if}
			</Card.Content>
		</Card.Root>
	</div>
{/if}
