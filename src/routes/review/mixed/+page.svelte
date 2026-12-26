<script lang="ts">
	import { resolve } from '$app/paths';
	import BackLink from '#lib/components/navigation/BackLink.svelte';
	import QuizFlow from '#lib/components/QuizFlow.svelte';
	import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.ts';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.quiz_mixed_title()} · {m.app_title()}</title>
</svelte:head>

<div class="flex flex-col gap-6" data-testid="mixed-quiz-page">
	<div class="flex flex-col gap-2">
		<BackLink href={resolve('/review')} label={m.nav_review()} testId="mixed-quiz-back" />
		<Breadcrumb.Root aria-label={m.nav_breadcrumb()}>
			<Breadcrumb.List>
				<Breadcrumb.Item>
					<Breadcrumb.Link href={resolve('/review')}>{m.nav_review()}</Breadcrumb.Link>
				</Breadcrumb.Item>
				<Breadcrumb.Separator />
				<Breadcrumb.Item>
					<Breadcrumb.Page>{m.quiz_mixed_title()}</Breadcrumb.Page>
				</Breadcrumb.Item>
			</Breadcrumb.List>
		</Breadcrumb.Root>
	</div>
	<QuizFlow mode="mixed" />
</div>
