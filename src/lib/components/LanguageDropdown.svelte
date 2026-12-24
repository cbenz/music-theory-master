<script lang="ts">
	import { getLocale, type Locale } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';
	import { cn } from '#lib/utils.ts';

	let {
		class: className = '',
		alwaysShowLabel = false
	}: {
		class?: string;
		alwaysShowLabel?: boolean;
	} = $props();

	const options: { locale: Locale; flag: string; label: string }[] = [
		{ locale: 'en', flag: '🇬🇧', label: 'English' },
		{ locale: 'fr', flag: '🇫🇷', label: 'Français' }
	];

	let locale = $state<Locale>(getLocale());
	let switching = $state<Locale | null>(null);

	const current = $derived(options.find((option) => option.locale === locale) ?? options[0]);

	async function switchLocale(nextLocale: Locale) {
		if (nextLocale === locale || switching) return;
		switching = nextLocale;
		try {
			await userDataStore.switchLocale(nextLocale);
			// ADR 0006: the locale switch reloads the document so every translated
			// string and the active language refresh from the persisted locale.
			location.reload();
		} catch {
			switching = null;
		}
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class={cn(
			'inline-flex h-9 items-center gap-2 rounded-md border bg-background px-2.5 text-sm font-medium transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50',
			className
		)}
		aria-label={`${m.language_label()}: ${current.label}`}
		disabled={switching !== null}
		data-testid="language-menu-trigger"
	>
		<span aria-hidden="true">{current.flag}</span>
		<span class={alwaysShowLabel ? '' : 'hidden sm:inline'}>{current.label}</span>
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-44" data-testid="language-menu-content">
		{#each options as option (option.locale)}
			<DropdownMenu.Item
				onSelect={() => switchLocale(option.locale)}
				disabled={switching !== null}
				data-testid={`language-option-${option.locale}`}
			>
				<span aria-hidden="true">{option.flag}</span>
				<span>{option.label}</span>
				<span class="ml-auto text-xs" aria-hidden="true">
					{option.locale === locale ? '✓' : ''}
				</span>
			</DropdownMenu.Item>
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>
