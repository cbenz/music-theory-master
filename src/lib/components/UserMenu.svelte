<script lang="ts">
	import { resolve } from '$app/paths';
	import { History, Settings, SlidersHorizontal, Star, UserRound } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';

	let { dueCount = 0 }: { dueCount?: number } = $props();
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class="inline-flex h-9 w-9 items-center justify-center rounded-full border bg-background text-sm font-semibold transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
		aria-label={m.user_menu_label()}
		data-testid="user-menu-trigger"
	>
		<UserRound class="h-5 w-5" aria-hidden="true" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-56" data-testid="user-menu-content">
		<DropdownMenu.Label>{m.user_menu_label()}</DropdownMenu.Label>
		<DropdownMenu.Separator />
		<DropdownMenu.Item textValue={m.nav_favorites()}>
			{#snippet child({ props })}
				<a href={resolve('/favorites')} {...props} data-testid="user-menu-favorites">
					<Star class="h-4 w-4" aria-hidden="true" />
					<span>{m.nav_favorites()}</span>
				</a>
			{/snippet}
		</DropdownMenu.Item>
		<DropdownMenu.Item textValue={m.nav_review()}>
			{#snippet child({ props })}
				<a href={resolve('/review')} {...props} data-testid="user-menu-review">
					<History class="h-4 w-4" aria-hidden="true" />
					<span>{m.nav_review()}</span>
					{#if dueCount > 0}
						<span
							class="ml-auto rounded-full bg-primary px-1.5 py-0.5 text-xs leading-none font-semibold text-primary-foreground tabular-nums"
							data-testid="user-menu-review-due-count"
						>
							{dueCount}
						</span>
					{/if}
				</a>
			{/snippet}
		</DropdownMenu.Item>
		<DropdownMenu.Item textValue={m.nav_custom_quiz()}>
			{#snippet child({ props })}
				<a href={resolve('/custom-quiz')} {...props} data-testid="user-menu-custom-quiz">
					<SlidersHorizontal class="h-4 w-4" aria-hidden="true" />
					<span>{m.nav_custom_quiz()}</span>
				</a>
			{/snippet}
		</DropdownMenu.Item>
		<DropdownMenu.Separator />
		<DropdownMenu.Item textValue={m.nav_settings()}>
			{#snippet child({ props })}
				<a href={resolve('/settings')} {...props} data-testid="user-menu-settings">
					<Settings class="h-4 w-4" aria-hidden="true" />
					<span>{m.nav_settings()}</span>
				</a>
			{/snippet}
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
