<script lang="ts">
	import { resolve } from '$app/paths';
	import { buttonVariants } from '#lib/components/ui/button/index.ts';
	import ReviewQueue from '#lib/components/ReviewQueue.svelte';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.review_title()} · {m.app_title()}</title>
</svelte:head>

<div class="flex flex-col gap-8" data-testid="review-route">
	<header class="flex flex-col gap-2">
		<h1 class="text-3xl font-semibold tracking-tight">{m.review_title()}</h1>
		<p class="max-w-3xl text-base leading-relaxed text-muted-foreground">
			{m.review_description()}
		</p>
	</header>
	<ReviewQueue />
	<div class="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
		<a
			href={resolve('/quizzes')}
			class={buttonVariants({ variant: 'ghost', size: 'sm' }) + ' no-underline'}
		>
			← {m.nav_quizzes()}
		</a>
	</div>
</div>
