<script lang="ts">
	import { onMount } from 'svelte';
	import { installBrowserAudioPort } from '#lib/audio/browser-audio.ts';
	import { getSharedAudioContext } from '#lib/audio/audio-context.ts';
	import { preloadSampledPiano } from '#lib/audio/sampled-piano.ts';
	import { configureMetronomePreferences } from '#lib/audio/metronome.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import {
		getDueReviewItems,
		resolveMetronomeSound,
		resolveMetronomeVolume
	} from '#lib/domain/index.ts';
	import TopBar from '#lib/components/navigation/TopBar.svelte';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import { registerServiceWorker } from '#lib/pwa.ts';
	import type { LayoutProps } from './$types';
	import '../routes/layout.css';

	installBrowserAudioPort();

	let { children }: LayoutProps = $props();

	onMount(() => {
		document.documentElement.lang = getLocale();
		void userDataStore.init();
		registerServiceWorker();
		// Start fetching the local piano samples before the first playback so the
		// first click already has the sampled timbre.
		preloadSampledPiano(getSharedAudioContext());
	});

	$effect(() => {
		const settings = userDataStore.data?.settings;
		configureMetronomePreferences({
			sound: resolveMetronomeSound(settings),
			volume: resolveMetronomeVolume(settings)
		});
	});

	const dueReviewCount = $derived(
		userDataStore.data ? getDueReviewItems(userDataStore.data, new Date().toISOString()).length : 0
	);
</script>

<div class="flex min-h-screen flex-col">
	<TopBar dueCount={dueReviewCount} />

	{#if userDataStore.storageUnavailable}
		<div
			class="border-b border-destructive/30 bg-destructive/10 px-4 py-2 text-center text-sm text-destructive"
		>
			{m.storage_error()}
		</div>
	{/if}

	<main class="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-10">
		{@render children()}
	</main>

	<footer class="border-t bg-card/60">
		<div
			class="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between"
		>
			<span>{m.app_tagline()}</span>
			<span>{m.footer_license()}</span>
		</div>
	</footer>
</div>
