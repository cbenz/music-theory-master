<script lang="ts">
	import { QUESTIONS } from './mock-questions';
	import type { AnswerTypesPrototypeState } from './prototype-state.svelte';

	let { state }: { state: AnswerTypesPrototypeState } = $props();

	const current = $derived(state.currentQuestion);
	const summary = $derived(
		QUESTIONS.map((question) => {
			const verdict = state.verdict(question.id);
			const mark = verdict === true ? '✓' : verdict === false ? '✗' : '—';
			const score = verdict === undefined ? '—' : `${state.questionScore(question.id)}/100`;
			return `${question.id} ${state.answerLabel(question.id)} ${mark} (${score})`;
		}).join(' · ')
	);
</script>

<div
	class="mb-6 rounded-lg border border-dashed border-foreground/30 bg-background/90 px-3 py-2 font-mono text-[11px] leading-relaxed text-foreground/85"
	data-testid="prototype-state"
>
	<div
		class="mb-1 flex flex-wrap items-center gap-2 font-sans text-[10px] font-semibold tracking-wider uppercase"
	>
		<span class="rounded bg-foreground px-1.5 py-0.5 text-background">
			Scaffold prototype state
		</span>
		<span class="rounded border border-foreground/25 px-1.5 py-0.5 font-mono normal-case">
			prototype jetable · aucune persistance
		</span>
	</div>
	<div class="flex flex-wrap gap-x-3 gap-y-1">
		<span data-testid="readout-current-question">
			<span class="font-sans font-semibold">question courante</span>
			{current.id} · {current.shortPrompt}
		</span>
		<span data-testid="readout-selected-answer">
			<span class="font-sans font-semibold">réponse</span>
			{state.answerLabel(current.id)}
		</span>
		<span data-testid="readout-correctness">
			<span class="font-sans font-semibold">justesse</span>
			{state.verdictLabel(current.id)}
		</span>
		<span data-testid="readout-explanation-open">
			<span class="font-sans font-semibold">explication</span>
			{state.isExplanationOpen(current.id) ? 'ouverte' : 'fermée'}
		</span>
		<span data-testid="readout-hint-used">
			<span class="font-sans font-semibold">indice</span>
			{state.hintUsedFor(current.id) ? 'utilisé (−10 pts)' : 'non utilisé'}
		</span>
		<span data-testid="readout-score">
			<span class="font-sans font-semibold">score total</span>
			{state.totalScore} / {state.maxScore}
		</span>
		<span data-testid="readout-question-score">
			<span class="font-sans font-semibold">points question</span>
			{state.verdict(current.id) === undefined ? '—' : state.questionScore(current.id)} / 100
			{#if state.hintUsedFor(current.id)}· potentiel {state.questionPotentialScore(
					current.id
				)}/100{/if}
		</span>
		<span>
			<span class="font-sans font-semibold">tentatives</span>
			{state.attemptCount(current.id)}
		</span>
		<span>
			<span class="font-sans font-semibold">dernière action</span>
			{state.lastAction}
		</span>
		<span>
			<span class="font-sans font-semibold">terminé</span>
			{state.finished ? 'oui' : 'non'}
		</span>
	</div>
	<div class="mt-1 text-foreground/65">
		<span class="font-sans font-semibold">toutes les questions</span>
		{summary}
	</div>
</div>
