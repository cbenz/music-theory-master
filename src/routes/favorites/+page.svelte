<script lang="ts">
	import { resolve } from '$app/paths';
	import BackLink from '#lib/components/navigation/BackLink.svelte';
	import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.nav_favorites()} · {m.app_title()}</title>
</svelte:head>

<div class="flex flex-col gap-6" data-testid="favorites-page">
	<div class="flex flex-col gap-2">
		<BackLink href={resolve('/')} label={m.back_to_topics()} testId="favorites-back" />
		<Breadcrumb.Root aria-label={m.nav_breadcrumb()}>
			<Breadcrumb.List>
				<Breadcrumb.Item>
					<Breadcrumb.Link href={resolve('/')}>{m.nav_topics()}</Breadcrumb.Link>
				</Breadcrumb.Item>
				<Breadcrumb.Separator />
				<Breadcrumb.Item>
					<Breadcrumb.Page>{m.nav_favorites()}</Breadcrumb.Page>
				</Breadcrumb.Item>
			</Breadcrumb.List>
		</Breadcrumb.Root>
	</div>

	<header class="flex flex-col gap-2">
		<h1 class="text-3xl font-semibold tracking-tight">{m.nav_favorites()}</h1>
	</header>

	<Card.Root>
		<Card.Content class="py-6">
			<p class="text-sm text-muted-foreground" data-testid="favorites-empty">
				{m.favorites_empty()}
			</p>
		</Card.Content>
	</Card.Root>
</div>
