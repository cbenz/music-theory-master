<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		contentCatalogV2,
		deriveV2TopicCompletion,
		getV2Section,
		type UserData,
		type V2Topic
	} from '#lib/domain/index.ts';
	import { v2ActivityDescription, v2SectionTitle, v2TopicTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import StatusDot from './StatusDot.svelte';

	let {
		topics,
		targetId,
		data
	}: {
		topics: V2Topic[];
		targetId?: string;
		data: UserData;
	} = $props();

	const catalog = contentCatalogV2;

	function completionFor(topicId: string) {
		return deriveV2TopicCompletion(data, topicId);
	}

	function sectionFor(topic: V2Topic) {
		return topic.parentId ? getV2Section(catalog, topic.parentId) : undefined;
	}
</script>

<div class="space-y-3" data-testid="guided-path-list">
	<div class="flex flex-wrap items-center justify-between gap-2 px-1">
		<p class="text-xs text-muted-foreground">{m.home_path_count({ count: topics.length })}</p>
		{#if targetId}
			<p class="text-xs text-muted-foreground">
				{m.home_path_next({ topic: v2TopicTitle(topics.find((topic) => topic.id === targetId)!) })}
			</p>
		{:else}
			<p class="text-xs font-medium text-emerald-700 dark:text-emerald-400">
				{m.home_path_complete()}
			</p>
		{/if}
	</div>

	<ol class="space-y-1">
		{#each topics as topic, index (topic.id)}
			<li
				data-testid={`path-row-${topic.id}`}
				data-next={topic.id === targetId ? 'true' : undefined}
				class={[
					'rounded-lg border px-3 py-2.5 transition-colors',
					topic.id === targetId
						? 'border-primary/25 bg-accent/50'
						: 'border-transparent hover:bg-muted/60'
				].join(' ')}
			>
				<div class="flex items-start gap-2">
					<span
						class="w-6 shrink-0 pt-0.5 text-right font-mono text-xs text-muted-foreground tabular-nums"
					>
						{index + 1}.
					</span>
					<div class="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
						<div class="min-w-0 flex-1">
							<div class="flex flex-wrap items-center gap-2">
								<a
									href={resolve('/topics/[topicId]', { topicId: topic.id })}
									class="text-sm font-medium break-words text-foreground underline-offset-4 hover:underline"
									data-testid={`path-title-${topic.id}`}
								>
									{v2TopicTitle(topic)}
								</a>
								<StatusDot status={completionFor(topic.id).status} />
								{#if topic.id === targetId}
									<span
										class="rounded-full bg-primary px-2 py-0.5 text-[0.65rem] font-semibold text-primary-foreground"
										data-testid="path-next-badge"
									>
										{m.home_next_badge()}
									</span>
								{/if}
							</div>
							<p class="mt-0.5 text-xs text-muted-foreground">
								{#if sectionFor(topic)}{v2SectionTitle(sectionFor(topic)!)} ·{/if}
								{v2ActivityDescription(topic.activity)}
							</p>
						</div>
						<div class="flex flex-wrap items-center gap-1.5">
							<Button
								variant="outline"
								size="sm"
								href={resolve('/tutorials/[activityId]', { activityId: topic.id })}
								data-testid={`path-tutorial-${topic.id}`}
							>
								{m.activity_kind_tutorial()}
							</Button>
							<Button
								variant="outline"
								size="sm"
								href={resolve('/topics/[topicId]/quiz', { topicId: topic.id })}
								data-testid={`path-quiz-${topic.id}`}
							>
								{m.activity_kind_quiz()}
							</Button>
						</div>
					</div>
				</div>
			</li>
		{/each}
	</ol>
</div>
