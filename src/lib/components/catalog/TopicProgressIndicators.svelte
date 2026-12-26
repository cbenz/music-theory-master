<script lang="ts">
	import { deriveTopicAward, deriveTopicCompletion, type UserData } from '#lib/domain/index.ts';
	import { awardTierLabel, formatScoreOn10, statusLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import StatusDot from './StatusDot.svelte';

	let {
		data,
		topicId,
		class: className = ''
	}: {
		data: UserData;
		topicId: string;
		class?: string;
	} = $props();

	const completion = $derived(deriveTopicCompletion(data, topicId));
	const award = $derived(deriveTopicAward(data, topicId));
</script>

<span
	class={['inline-flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground', className]}
	data-testid={`topic-indicators-${topicId}`}
>
	<span
		class="inline-flex items-center gap-1"
		data-testid={`topic-status-indicator-${topicId}`}
		data-status={completion.status}
	>
		<StatusDot status={completion.status} />
		<span>{statusLabel(completion.status)}</span>
	</span>
	<span data-testid={`topic-score-indicator-${topicId}`}>
		{#if completion.bestScoreOn10 !== undefined}
			{m.topic_score_value({ score: formatScoreOn10(completion.bestScoreOn10) })}
		{:else}
			{m.topic_score_none()}
		{/if}
	</span>
	{#if award.tier}
		<span
			class="inline-flex items-center rounded-full border border-amber-600/30 bg-amber-500/10 px-2 py-0.5 font-medium text-amber-900 dark:text-amber-100"
			data-testid={`topic-award-indicator-${topicId}`}
			data-award={award.tier}
		>
			{awardTierLabel(award.tier)}
		</span>
	{/if}
</span>
