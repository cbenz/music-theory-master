<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.ts';
	import MiniQuiz from './MiniQuiz.svelte';
	import RewardBadge from './RewardBadge.svelte';
	import { MINI_QUIZ, type TutorialPrototypeState } from './prototype-state.svelte';

	let { state, compact = false }: { state: TutorialPrototypeState; compact?: boolean } = $props();
</script>

<Card.Root
	class={compact ? 'overflow-hidden shadow-none' : 'overflow-hidden shadow-sm'}
	data-testid="mini-quiz-card"
>
	<Card.Header class="p-0">
		<button
			type="button"
			class={[
				'flex w-full items-center justify-between gap-3 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
				compact ? 'p-3' : 'p-4'
			]}
			aria-expanded={state.quizExpanded}
			aria-controls="mini-quiz-panel"
			onclick={() => state.toggleQuizExpanded()}
			data-testid="mini-quiz-toggle"
		>
			<span class="flex min-w-0 flex-col items-start gap-1">
				<span class={['font-semibold', compact ? 'text-sm' : 'text-base']}>
					Mini-quiz — {MINI_QUIZ.length} questions pour débloquer la suite
				</span>
				<span class="text-xs text-muted-foreground">
					{#if state.quizPassed}
						<RewardBadge>Checkpoint réussi</RewardBadge>
					{:else if state.quizSkipped && state.quizLocked}
						Étape passée : réponses verrouillées
					{:else if state.quizSkipped}
						Étape passée
					{:else if state.quizLocked}
						Réponses verrouillées
					{:else}
						{state.quizSolvedCount}/{MINI_QUIZ.length} réponses justes
					{/if}
				</span>
			</span>
			<span
				class={[
					'shrink-0 text-base text-muted-foreground transition-transform duration-200',
					state.quizExpanded ? 'rotate-180' : ''
				]}
				aria-hidden="true"
			>
				⌄
			</span>
		</button>
	</Card.Header>
	{#if state.quizExpanded}
		<Card.Content id="mini-quiz-panel" class={compact ? 'border-t p-3 pt-3' : 'border-t p-4 pt-4'}>
			<MiniQuiz {state} />
		</Card.Content>
	{/if}
</Card.Root>
