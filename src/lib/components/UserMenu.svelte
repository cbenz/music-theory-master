<script lang="ts">
	import { resolve } from '$app/paths';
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
		<span aria-hidden="true">♪</span>
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-56" data-testid="user-menu-content">
		<DropdownMenu.Label>{m.user_menu_label()}</DropdownMenu.Label>
		<DropdownMenu.Separator />
		<DropdownMenu.Item textValue={m.nav_pinned()}>
			{#snippet child({ props })}
				<a href={resolve('/pinned')} {...props} data-testid="user-menu-pinned">
					<span aria-hidden="true">☆</span>
					<span>{m.nav_pinned()}</span>
				</a>
			{/snippet}
		</DropdownMenu.Item>
		<DropdownMenu.Item textValue={m.nav_review()}>
			{#snippet child({ props })}
				<a href={resolve('/quizzes')} {...props} data-testid="user-menu-review">
					<span aria-hidden="true">↻</span>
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
		<DropdownMenu.Separator />
		<DropdownMenu.Item textValue={m.nav_data()}>
			{#snippet child({ props })}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a href={`${resolve('/settings')}#data`} {...props} data-testid="user-menu-data">
					<span aria-hidden="true">⇅</span>
					<span>{m.nav_data()}</span>
				</a>
			{/snippet}
		</DropdownMenu.Item>
		<DropdownMenu.Item textValue={m.nav_settings()}>
			{#snippet child({ props })}
				<a href={resolve('/settings')} {...props} data-testid="user-menu-settings">
					<span aria-hidden="true">⚙</span>
					<span>{m.nav_settings()}</span>
				</a>
			{/snippet}
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
