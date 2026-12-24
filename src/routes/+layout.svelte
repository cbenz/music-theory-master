<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, locales, type Locale } from '#lib/paraglide/runtime.js';
	import { getDueReviewItems } from '#lib/domain/index.ts';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as ButtonGroup from '#lib/components/ui/button-group/index.ts';
	import type { LayoutProps } from './$types';
	import '../routes/layout.css';

	let { children }: LayoutProps = $props();

	let locale = $state<Locale>(getLocale());
	let switching = $state<Locale | null>(null);

	onMount(() => {
		document.documentElement.lang = getLocale();
		void userDataStore.init();
	});

	async function switchLocale(nextLocale: Locale) {
		if (nextLocale === locale || switching) return;
		switching = nextLocale;
		try {
			await userDataStore.switchLocale(nextLocale);
			// ADR 0006: the locale switch reloads the document so every translated
			// string and active language button refreshes from the persisted locale.
			location.reload();
		} catch {
			switching = null;
		}
	}

	const localeLabels: Record<Locale, () => string> = {
		en: m.language_en,
		fr: m.language_fr
	};

	const dueReviewCount = $derived(
		userDataStore.data ? getDueReviewItems(userDataStore.data, new Date().toISOString()).length : 0
	);
	const hideStaff = $derived(userDataStore.data?.settings.hideStaff === true);

	function toggleHideStaff() {
		void userDataStore.setHideStaff(!hideStaff);
	}
</script>

<div class="flex min-h-screen flex-col">
	<header class="sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
		<div class="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3">
			<a
				href={resolve('/')}
				class="flex items-center gap-3 text-foreground no-underline"
				aria-label={m.app_title()}
			>
				<img src="/icons/icon.svg" alt="" width="32" height="32" class="h-8 w-8 rounded-lg" />
				<span class="text-base font-semibold tracking-tight sm:text-lg">{m.app_title()}</span>
			</a>

			<div class="flex items-center gap-2">
				<a
					href={resolve('/')}
					class={[
						'rounded-md px-2.5 py-1.5 text-sm font-medium no-underline transition-colors hover:bg-accent hover:text-accent-foreground',
						page.url.pathname === '/' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
					]}
				>
					{m.nav_topics()}
				</a>
				<a
					href={resolve('/pinned')}
					class={[
						'rounded-md px-2.5 py-1.5 text-sm font-medium no-underline transition-colors hover:bg-accent hover:text-accent-foreground',
						page.url.pathname === '/pinned'
							? 'bg-accent text-accent-foreground'
							: 'text-muted-foreground'
					]}
					data-testid="nav-pinned"
				>
					{m.nav_pinned()}
				</a>

				<a
					href={resolve('/review')}
					class={[
						'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium no-underline transition-colors hover:bg-accent hover:text-accent-foreground',
						page.url.pathname === '/review'
							? 'bg-accent text-accent-foreground'
							: 'text-muted-foreground'
					]}
					data-testid="nav-review"
				>
					{m.nav_review()}
					{#if dueReviewCount > 0}
						<span
							class="rounded-full bg-primary px-1.5 py-0.5 text-xs leading-none font-semibold text-primary-foreground tabular-nums"
							data-testid="nav-review-due-count"
						>
							{dueReviewCount}
						</span>
					{/if}
				</a>

				<a
					href={resolve('/settings')}
					class={[
						'rounded-md px-2.5 py-1.5 text-sm font-medium no-underline transition-colors hover:bg-accent hover:text-accent-foreground',
						page.url.pathname === '/settings'
							? 'bg-accent text-accent-foreground'
							: 'text-muted-foreground'
					]}
					data-testid="nav-settings"
				>
					{m.nav_settings()}
				</a>

				<Button
					variant={hideStaff ? 'default' : 'outline'}
					size="sm"
					class="h-7 px-2.5 text-xs"
					aria-pressed={hideStaff}
					onclick={toggleHideStaff}
					data-testid="hide-staff-toggle"
				>
					{m.settings_hide_staff()}
				</Button>

				<ButtonGroup.Root class="rounded-lg border bg-card p-0.5" aria-label={m.language_label()}>
					{#each locales as availableLocale (availableLocale)}
						<Button
							variant={availableLocale === locale ? 'default' : 'ghost'}
							size="sm"
							class="h-7 px-2.5 text-xs"
							aria-pressed={availableLocale === locale}
							disabled={switching !== null}
							onclick={() => switchLocale(availableLocale)}
						>
							{localeLabels[availableLocale]()}
						</Button>
					{/each}
				</ButtonGroup.Root>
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
