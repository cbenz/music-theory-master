<script lang="ts">
	import { onMount } from 'svelte';
	import { installBrowserAudioPort } from '#lib/audio/browser-audio.ts';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { getDueReviewItems } from '#lib/domain/index.ts';
	import LanguageDropdown from '#lib/components/LanguageDropdown.svelte';
	import UserMenu from '#lib/components/UserMenu.svelte';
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
	});

	const dueReviewCount = $derived(
		userDataStore.data ? getDueReviewItems(userDataStore.data, new Date().toISOString()).length : 0
	);
</script>

<div class="flex min-h-screen flex-col">
	<header class="sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
		<div class="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3">
			<a
				href={resolve('/tutorials')}
				class="flex min-w-0 items-center gap-2.5 text-foreground no-underline"
				aria-label={m.app_title()}
			>
				<img
					src="/icons/icon.svg"
					alt=""
					width="32"
					height="32"
					class="h-8 w-8 shrink-0 rounded-lg"
				/>
				<span class="truncate text-base font-semibold tracking-tight sm:text-lg">
					{m.app_title()}
				</span>
			</a>

			<div class="flex shrink-0 items-center gap-2">
				<LanguageDropdown />
				<UserMenu dueCount={dueReviewCount} />
			</div>
		</div>
	</header>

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
