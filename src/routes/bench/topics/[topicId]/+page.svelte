<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import BackLink from '#lib/components/navigation/BackLink.svelte';
	import TopicContentPreview from '#lib/components/TopicContentPreview.svelte';
	import { getTopicContentModule } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	const topicId = $derived(page.params.topicId ?? '');
	const module = $derived(getTopicContentModule(topicId));
</script>

<svelte:head>
	<title>{m.bench_content_preview_title()} · {m.app_title()}</title>
</svelte:head>

<div class="flex flex-col gap-4" data-testid="content-preview-page">
	<BackLink
		href={resolve('/bench')}
		label={m.content_preview_back_to_bench()}
		testId="preview-back"
	/>

	{#if module}
		<TopicContentPreview {module} />
	{:else}
		<Card.Root class="max-w-xl">
			<Card.Header>
				<Card.Title>{m.content_preview_topic_not_found()}</Card.Title>
			</Card.Header>
			<Card.Content>
				<a
					href={resolve('/bench')}
					class={buttonVariants({ variant: 'outline' }) + ' no-underline'}
				>
					{m.content_preview_back_to_bench()}
				</a>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
