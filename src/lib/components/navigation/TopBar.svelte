<script lang="ts">
	import { resolve } from '$app/paths';
	import LanguageDropdown from '#lib/components/LanguageDropdown.svelte';
	import UserMenu from '#lib/components/UserMenu.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let { dueCount = 0 }: { dueCount?: number } = $props();
</script>

<header class="sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
	<div class="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3">
		<a
			href={resolve('/')}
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

		<div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
			<Button
				href={resolve('/about')}
				variant="ghost"
				size="sm"
				class="px-2 no-underline"
				data-testid="topbar-about-link"
			>
				{m.nav_about()}
			</Button>
			<LanguageDropdown />
			<UserMenu {dueCount} />
		</div>
	</div>
</header>
