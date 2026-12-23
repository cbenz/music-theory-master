<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { answerButtonClass, type AnswerButtonTone } from './answer-button-styles';

	let {
		tone = 'default',
		type = 'button',
		class: className,
		children,
		...rest
	}: HTMLButtonAttributes & {
		tone?: AnswerButtonTone;
		class?: string;
		children?: Snippet;
	} = $props();
</script>

<button {type} class={[answerButtonClass(tone), className]} {...rest}>
	{@render children?.()}
</button>
