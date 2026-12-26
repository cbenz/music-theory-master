<script lang="ts">
	import Home from '#lib/components/catalog/Home.svelte';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.nav_topics()} · {m.app_title()}</title>
</svelte:head>

<Home />
