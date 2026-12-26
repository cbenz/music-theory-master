<script lang="ts">
	import { resolve } from '$app/paths';
	import BackLink from '#lib/components/navigation/BackLink.svelte';
	import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	const westernMusicWikipediaUrl = 'https://en.wikipedia.org/wiki/Western_music';
</script>

<svelte:head>
	<title>{m.about_title()} · {m.app_title()}</title>
</svelte:head>

<div class="flex max-w-3xl flex-col gap-6" data-testid="about-page">
	<div class="flex flex-col gap-2">
		<BackLink href={resolve('/')} label={m.back_to_topics()} testId="about-back" />
		<Breadcrumb.Root aria-label={m.nav_breadcrumb()}>
			<Breadcrumb.List>
				<Breadcrumb.Item>
					<Breadcrumb.Link href={resolve('/')}>{m.nav_topics()}</Breadcrumb.Link>
				</Breadcrumb.Item>
				<Breadcrumb.Separator />
				<Breadcrumb.Item>
					<Breadcrumb.Page>{m.nav_about()}</Breadcrumb.Page>
				</Breadcrumb.Item>
			</Breadcrumb.List>
		</Breadcrumb.Root>
	</div>

	<header class="flex flex-col gap-2">
		<h1 class="text-3xl font-semibold tracking-tight">{m.about_title()}</h1>
		<p class="text-base leading-relaxed text-muted-foreground">{m.about_intro()}</p>
	</header>

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.about_goal_title()}</Card.Title>
		</Card.Header>
		<Card.Content>
			<p class="text-sm leading-relaxed text-muted-foreground">{m.about_goal_body()}</p>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.about_maintainer_title()}</Card.Title>
		</Card.Header>
		<Card.Content class="flex flex-col gap-4">
			<p class="text-sm leading-relaxed text-muted-foreground">{m.about_maintainer_body()}</p>
			<p class="text-sm leading-relaxed text-muted-foreground">{m.about_origin_body()}</p>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.about_cultures_title()}</Card.Title>
		</Card.Header>
		<Card.Content class="flex flex-col gap-4">
			<p class="text-sm leading-relaxed text-muted-foreground">
				{m.about_cultures_diversity()}
			</p>
			<p class="text-sm leading-relaxed text-muted-foreground">
				{m.about_cultures_scope()}
				<a
					href={westernMusicWikipediaUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="font-medium text-foreground underline"
					data-testid="about-wikipedia-link"
				>
					{m.about_cultures_wikipedia()}
				</a>
			</p>
			<div class="flex flex-col gap-1.5">
				<h2 class="text-sm font-semibold tracking-tight">
					{m.about_cultures_uncovered_title()}
				</h2>
				<p class="text-sm leading-relaxed text-muted-foreground">
					{m.about_cultures_uncovered_body()}
				</p>
			</div>
		</Card.Content>
	</Card.Root>
</div>
