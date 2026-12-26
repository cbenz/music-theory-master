<script lang="ts">
	import { resolve } from '$app/paths';
	import BackLink from '#lib/components/navigation/BackLink.svelte';
	import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>{m.nav_custom_quiz()} · {m.app_title()}</title>
</svelte:head>

<div class="flex flex-col gap-6" data-testid="custom-quiz-page">
	<div class="flex flex-col gap-2">
		<BackLink href={resolve('/')} label={m.back_to_topics()} testId="custom-quiz-back" />
		<Breadcrumb.Root aria-label={m.nav_breadcrumb()}>
			<Breadcrumb.List>
				<Breadcrumb.Item>
					<Breadcrumb.Link href={resolve('/')}>{m.nav_topics()}</Breadcrumb.Link>
				</Breadcrumb.Item>
				<Breadcrumb.Separator />
				<Breadcrumb.Item>
					<Breadcrumb.Page>{m.nav_custom_quiz()}</Breadcrumb.Page>
				</Breadcrumb.Item>
			</Breadcrumb.List>
		</Breadcrumb.Root>
	</div>

	{@render children()}
</div>
