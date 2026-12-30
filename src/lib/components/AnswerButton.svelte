<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { Button, type ButtonProps } from '#lib/components/ui/button/index.ts';
	import { cn } from '#lib/utils.ts';
	import { answerButtonToneClass, type AnswerButtonTone } from './answer-button-tone.ts';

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
</script>

<Button
	variant="outline"
	{type}
	class={cn(
		'h-10 min-w-11 rounded-lg border px-3 text-base leading-none font-semibold transition-colors',
		answerButtonToneClass(tone),
		className
	)}
	{...rest as ButtonProps}
>
	{@render children?.()}
</Button>
