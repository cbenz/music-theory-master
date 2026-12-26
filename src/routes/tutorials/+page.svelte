<script lang="ts">
	import GuidedHome from '#lib/components/catalog/GuidedHome.svelte';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.home_guided_title()} · {m.app_title()}</title>
</svelte:head>

<GuidedHome />
