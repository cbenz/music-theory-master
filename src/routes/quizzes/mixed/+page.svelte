<script lang="ts">
	import { resolve } from '$app/paths';
	import V2QuizFlow from '#lib/components/V2QuizFlow.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.v2_quiz_mixed_title()} · {m.app_title()}</title>
</svelte:head>

<div class="flex flex-col gap-6" data-testid="mixed-quiz-page">
	<nav
		aria-label={m.nav_breadcrumb()}
		class="flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
	>
		<a
			href={resolve('/quizzes')}
			class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
		>
			{m.nav_quizzes()}
		</a>
		<span aria-hidden="true">/</span>
		<span class="px-1 py-0.5 font-medium text-foreground">{m.v2_quiz_mixed_title()}</span>
	</nav>
	<V2QuizFlow mode="mixed" />
	<div>
		<Button href={resolve('/quizzes')} variant="ghost" size="sm">{m.nav_quizzes()}</Button>
	</div>
</div>
