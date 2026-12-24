<script lang="ts">
	import V2Tree from '#lib/components/v2/V2Tree.svelte';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.nav_topics()} · {m.app_title()}</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<header class="flex flex-col gap-2">
		<h1 class="text-3xl font-semibold tracking-tight">{m.nav_topics()}</h1>
	</header>
	<V2Tree />
</div>
