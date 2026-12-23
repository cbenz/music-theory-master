<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children, class: className = '' }: { children?: Snippet; class?: string } = $props();
</script>

<span
	class={[
		'reward-pop inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800',
		className
	]}
>
	{@render children?.()}
</span>

<style>
	@keyframes reward-pop {
		0% {
			opacity: 0;
			transform: scale(0.92) translateY(2px);
		}
		60% {
			transform: scale(1.03);
		}
		100% {
			opacity: 1;
			transform: scale(1) translateY(0);
		}
	}

	.reward-pop {
		animation: reward-pop 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	@media (prefers-reduced-motion: reduce) {
		.reward-pop {
			animation: none;
		}
	}
</style>
