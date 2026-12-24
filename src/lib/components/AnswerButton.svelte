<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type AnswerButtonTone = 'default' | 'selected' | 'correct' | 'incorrect';

	let {
		tone = 'default',
		class: className = '',
		children,
		type = 'button',
		...rest
	}: HTMLButtonAttributes & {
		tone?: AnswerButtonTone;
		class?: string;
		children?: Snippet;
	} = $props();

	const toneClasses: Record<AnswerButtonTone, string> = {
		default: 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent/70',
		selected: 'border-primary bg-accent text-accent-foreground',
		correct:
			'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-100',
		incorrect: 'border-red-600 bg-red-50 text-red-900 dark:bg-red-950/50 dark:text-red-100'
	};
</script>

<button
	{type}
	class={[
		'inline-flex h-10 min-w-11 items-center justify-center rounded-lg border px-3 text-base leading-none font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60',
		toneClasses[tone],
		className
	]}
	{...rest}
>
	{@render children?.()}
</button>
