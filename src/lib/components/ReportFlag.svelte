<script lang="ts">
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.ts';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import {
		formatReportBlock,
		REPORT_REPOSITORY_URL,
		type ReportContext
	} from '#lib/domain/index.ts';
	import { cn } from '#lib/utils.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		reportContext,
		prominent = false,
		testId = 'report-flag'
	}: {
		reportContext: ReportContext;
		prominent?: boolean;
		testId?: string;
	} = $props();

	let open = $state(false);
	let copied = $state(false);
	let copyFailed = $state(false);

	const block = $derived(formatReportBlock(reportContext));
	const fields = $derived.by(() => {
		const entries: Array<{ key: string; label: string; value: string }> = [
			{ key: 'url', label: m.report_field_url(), value: reportContext.url },
			{ key: 'locale', label: m.report_field_locale(), value: reportContext.locale }
		];
		if (reportContext.topic) {
			entries.push({ key: 'topic', label: m.report_field_topic(), value: reportContext.topic });
		}
		if (reportContext.activity) {
			entries.push({
				key: 'activity',
				label: m.report_field_activity(),
				value: reportContext.activity
			});
		}
		if (reportContext.step) {
			entries.push({ key: 'step', label: m.report_field_step(), value: reportContext.step });
		}
		if (reportContext.question) {
			entries.push({
				key: 'question',
				label: m.report_field_question(),
				value: reportContext.question
			});
		}
		if (reportContext.selectedAnswer) {
			entries.push({
				key: 'selected-answer',
				label: m.report_field_answer(),
				value: reportContext.selectedAnswer
			});
		}
		return entries;
	});

	$effect(() => {
		if (!open) {
			copied = false;
			copyFailed = false;
		}
	});

	async function copy() {
		copyFailed = false;
		try {
			if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
			await navigator.clipboard.writeText(block);
			copied = true;
		} catch {
			copied = false;
			copyFailed = true;
		}
	}
</script>

<AlertDialog.Root bind:open>
	<AlertDialog.Trigger
		class={cn(
			buttonVariants({
				variant: prominent ? 'outline' : 'ghost',
				size: prominent ? 'sm' : 'icon-sm'
			}),
			prominent ? 'text-muted-foreground' : 'text-muted-foreground'
		)}
		aria-label={m.report_flag_label()}
		data-testid={testId}
	>
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
			data-lucide="flag"
		>
			<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
			<line x1="4" x2="4" y1="22" y2="15" />
		</svg>
		{#if prominent}
			<span>{m.report_flag_label()}</span>
		{/if}
	</AlertDialog.Trigger>
	<AlertDialog.Content class="max-w-xl" data-testid={`${testId}-dialog`}>
		<AlertDialog.Header>
			<AlertDialog.Title>{m.report_title()}</AlertDialog.Title>
			<AlertDialog.Description>{m.report_description()}</AlertDialog.Description>
		</AlertDialog.Header>

		<div class="flex min-w-0 flex-col gap-4">
			<div class="flex flex-col gap-1.5 text-sm leading-relaxed">
				<p data-testid={`${testId}-software-note`}>{m.report_software_note()}</p>
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					href={REPORT_REPOSITORY_URL}
					target="_blank"
					rel="noopener noreferrer"
					class="w-fit font-medium text-foreground underline"
					data-testid={`${testId}-github-link`}
				>
					{m.report_github_link()}
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			</div>

			<div class="flex flex-col gap-2">
				<h2 class="text-sm font-semibold tracking-tight">{m.report_context_heading()}</h2>
				<dl
					class="grid gap-1 rounded-lg border bg-muted/30 p-3 text-xs sm:grid-cols-[auto_1fr] sm:gap-x-3"
				>
					{#each fields as field (field.key)}
						<div class="contents" data-testid={`${testId}-field-${field.key}`}>
							<dt class="font-medium text-muted-foreground">{field.label}</dt>
							<dd class="min-w-0 break-words">{field.value}</dd>
						</div>
					{/each}
				</dl>
			</div>

			<div class="flex flex-col gap-2">
				<label class="text-sm font-semibold tracking-tight" for={`${testId}-block`}>
					{m.report_block_label()}
				</label>
				<textarea
					id={`${testId}-block`}
					readonly
					value={block}
					rows="9"
					class="w-full resize-none rounded-lg border bg-background p-3 font-mono text-xs leading-relaxed"
					data-testid={`${testId}-block`}></textarea>
				<div class="flex flex-wrap items-center gap-2">
					<Button size="sm" onclick={copy} data-testid={`${testId}-copy`}>
						{copied ? m.report_copied() : m.report_copy()}
					</Button>
					{#if copyFailed}
						<p
							class="text-xs font-medium text-destructive"
							role="alert"
							data-testid={`${testId}-copy-error`}
						>
							{m.report_copy_failed()}
						</p>
					{/if}
				</div>
			</div>
		</div>

		<AlertDialog.Footer>
			<AlertDialog.Cancel data-testid={`${testId}-close`}>{m.report_close()}</AlertDialog.Cancel>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
