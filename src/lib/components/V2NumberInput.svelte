<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		initial = null,
		min,
		max,
		step = 'any',
		unit,
		disabled = false,
		tone = 'default',
		onSubmit
	}: {
		initial?: number | null;
		min?: number;
		max?: number;
		step?: number | string;
		unit?: string;
		disabled?: boolean;
		tone?: 'default' | 'correct' | 'incorrect';
		onSubmit: (value: number) => void;
	} = $props();

	let edited = $state<string | null>(null);
	const raw = $derived(
		edited ?? (initial === null || initial === undefined ? '' : String(initial))
	);
	const numeric = $derived(raw === '' ? null : Number(raw));
	const valid = $derived(numeric !== null && Number.isFinite(numeric));

	function submit() {
		if (disabled || !valid || numeric === null) return;
		onSubmit(numeric);
	}
</script>

<div class="flex flex-wrap items-center gap-3">
	<input
		type="number"
		{min}
		{max}
		{step}
		value={raw}
		oninput={(event) => (edited = event.currentTarget.value)}
		{disabled}
		class={[
			'h-10 w-24 rounded-lg border px-3 text-center font-mono text-base outline-none focus-visible:ring-2 focus-visible:ring-ring',
			tone === 'correct'
				? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-100'
				: tone === 'incorrect'
					? 'border-red-600 bg-red-50 text-red-900 dark:bg-red-950/50 dark:text-red-100'
					: 'border-input bg-card text-foreground'
		]}
		data-testid="v2-quiz-number-input"
	/>
	{#if unit}
		<span class="text-sm text-muted-foreground" data-testid="v2-quiz-number-unit">{unit}</span>
	{/if}
	<Button size="sm" disabled={disabled || !valid} onclick={submit} data-testid="v2-quiz-validate">
		{m.v2_quiz_validate()}
	</Button>
</div>
