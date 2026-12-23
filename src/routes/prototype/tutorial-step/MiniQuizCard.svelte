<script lang="ts">
	import { tick } from 'svelte';
	import * as Card from '#lib/components/ui/card/index.ts';
	import MiniQuiz from './MiniQuiz.svelte';
	import RewardBadge from './RewardBadge.svelte';
	import { MINI_QUIZ, type TutorialPrototypeState } from './prototype-state.svelte';

	let { state: model, compact = false }: { state: TutorialPrototypeState; compact?: boolean } =
		$props();

	let rootEl = $state<HTMLDivElement | undefined>(undefined);
	let lastFocusRequest = 0;

	$effect(() => {
		const request = model.quizFocusRequest;
		if (request === 0 || request === lastFocusRequest) return;
		lastFocusRequest = request;
		if (model.quizLocked) return;
		void tick().then(() => {
			requestAnimationFrame(() => {
				if (!rootEl) return;
				rootEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
				rootEl
					.querySelector<HTMLButtonElement>('[data-quiz-option]:not(:disabled)')
					?.focus({ preventScroll: true });
			});
		});
	});
</script>

<div
	bind:this={rootEl}
	class="min-w-0"
	data-testid="mini-quiz-card"
	data-revealed={model.quizRevealed}
>
	<Card.Root
		class={model.quizRevealed
			? compact
				? 'overflow-hidden shadow-none'
				: 'overflow-hidden shadow-sm'
			: 'overflow-hidden border-dashed bg-muted/30 text-muted-foreground shadow-none'}
	>
		<Card.Header class={compact ? 'space-y-1 p-3' : 'space-y-1 p-4'}>
			<h2 class={['leading-snug font-semibold', compact ? 'text-sm' : 'text-base']}>
				Mini-quiz — {MINI_QUIZ.length} questions pour débloquer la suite
			</h2>
			<div class="text-xs text-muted-foreground" data-testid="mini-quiz-status">
				{#if !model.quizRevealed}
					Verrouillé : jouez Do puis une autre note pour l'ouvrir.
				{:else if model.quizPassed}
					<RewardBadge>Checkpoint réussi</RewardBadge>
				{:else if model.quizSkipped && model.quizLocked}
					Étape passée : réponses verrouillées
				{:else if model.quizSkipped}
					Étape passée
				{:else if model.quizLocked}
					Réponses verrouillées
				{:else}
					{model.quizSolvedCount}/{MINI_QUIZ.length} réponses justes
				{/if}
			</div>
		</Card.Header>
		{#if model.quizRevealed}
			<Card.Content
				id="mini-quiz-panel"
				class={compact ? 'border-t p-3 pt-3' : 'border-t p-4 pt-4'}
			>
				<div class="quiz-reveal">
					<MiniQuiz state={model} />
				</div>
			</Card.Content>
		{/if}
	</Card.Root>
</div>

<style>
	@keyframes quiz-reveal {
		from {
			opacity: 0;
			transform: translateY(-6px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.quiz-reveal {
		animation: quiz-reveal 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	@media (prefers-reduced-motion: reduce) {
		.quiz-reveal {
			animation: none;
		}
	}
</style>
