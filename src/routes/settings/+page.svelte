<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { exportUserData, UserDataImportError } from '#lib/domain/index.ts';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	type Feedback = { kind: 'success' | 'error'; message: string };

	let feedback = $state<Feedback | null>(null);
	let importing = $state(false);

	const loading = $derived(!userDataStore.ready || !userDataStore.data);

	onMount(() => {
		void userDataStore.init();
	});

	function exportData() {
		const data = userDataStore.data;
		if (!data) return;
		const json = exportUserData(data);
		const blob = new Blob([json], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const anchor = document.createElement('a');
		anchor.href = url;
		anchor.download = `music-theory-master-${new Date().toISOString().slice(0, 10)}.json`;
		document.body.append(anchor);
		anchor.click();
		anchor.remove();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
		feedback = { kind: 'success', message: m.data_export_success() };
	}

	function importErrorMessage(error: unknown): string {
		if (error instanceof UserDataImportError) {
			if (error.code === 'invalid-json') return m.data_import_error_invalid_json();
			if (error.code === 'unsupported-version') {
				return m.data_import_error_unsupported_version();
			}
		}
		return m.data_import_error_invalid_data();
	}

	async function handleImport(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		importing = true;
		feedback = null;
		try {
			const text = await file.text();
			await userDataStore.importData(text);
			feedback = { kind: 'success', message: m.data_import_success() };
		} catch (error) {
			feedback = { kind: 'error', message: importErrorMessage(error) };
		} finally {
			importing = false;
			input.value = '';
		}
	}
</script>

<svelte:head>
	<title>{m.settings_title()} · {m.app_title()}</title>
</svelte:head>

<div class="flex max-w-3xl flex-col gap-6">
	<header class="flex flex-col gap-2">
		<h1 class="text-3xl font-semibold tracking-tight">{m.settings_title()}</h1>
		<p class="text-base leading-relaxed text-muted-foreground">{m.settings_description()}</p>
	</header>

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.settings_title()}</Card.Title>
			<Card.Description>{m.data_import_hint()}</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-4">
			<div class="flex flex-wrap items-center gap-3">
				<Button onclick={exportData} disabled={loading} data-testid="export-data">
					{m.data_export()}
				</Button>

				<label
					for="import-data-input"
					class={buttonVariants({ variant: 'outline' }) +
						(loading || importing ? ' pointer-events-none opacity-50' : ' cursor-pointer')}
				>
					{importing ? m.data_importing() : m.data_import()}
				</label>
				<input
					id="import-data-input"
					type="file"
					accept="application/json,.json"
					class="sr-only"
					onchange={handleImport}
					disabled={loading || importing}
					data-testid="import-data-input"
				/>
			</div>

			{#if feedback}
				<p
					role={feedback.kind === 'error' ? 'alert' : 'status'}
					class={[
						'rounded-md border px-3 py-2 text-sm',
						feedback.kind === 'error'
							? 'border-destructive/30 bg-destructive/10 text-destructive'
							: 'border-primary/20 bg-primary/5 text-foreground'
					]}
					data-testid="data-feedback"
					data-feedback-kind={feedback.kind}
				>
					{feedback.message}
				</p>
			{/if}
		</Card.Content>
	</Card.Root>
</div>
