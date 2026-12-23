<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import ExplanationPopover from './ExplanationPopover.svelte';
	import QuestionFigure from './QuestionFigure.svelte';
	import { NOTE_NAMES, QUESTIONS, type NoteName, type QuestionDef } from './mock-questions';
	import type { AnswerTypesPrototypeState } from './prototype-state.svelte';

	// Variant C: focused question flow. One question at a time, full-width
	// focused layout, answer dock at the bottom, strong feedback states, retry,
	// progression, and a non-frank slider validated with a right-aligned Valider.

	let { state }: { state: AnswerTypesPrototypeState } = $props();

	const current = $derived(state.currentQuestion);
	const verdict = $derived(state.verdict(current.id));
	const currentIndex = $derived(state.currentIndex);
	const gateHint = $derived.by(() => {
		if (verdict === true) {
			return currentIndex === QUESTIONS.length - 1
				? 'Dernière réponse correcte — terminez le quiz.'
				: 'Bonne réponse — passez à la question suivante.';
		}
		if (verdict === false) return 'Réponse incorrecte — réessayez.';
		if (current.kind === 'choice') return 'Sélectionnez une réponse pour continuer.';
		if (current.kind === 'slider') return 'Réglez le curseur puis validez.';
		return 'Sélectionnez les notes puis validez.';
	});

	function optionClass(question: QuestionDef, optionId: string): string {
		const selected = state.selectedAnswer(question.id) === optionId;
		const result = state.verdict(question.id);
		const base =
			'inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';
		if (selected && result === true) {
			return `${base} border-emerald-600 bg-emerald-50 text-emerald-900 shadow-sm`;
		}
		if (selected && result === false) {
			return `${base} border-red-600 bg-red-50 text-red-900 shadow-sm`;
		}
		return `${base} border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent/70`;
	}

	function noteClass(question: QuestionDef, note: NoteName): string {
		const selected = state.constructSelection(question.id).includes(note);
		const result = state.verdict(question.id);
		const base =
			'flex h-11 items-center justify-center rounded-lg border-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';
		if (selected && result === true)
			return `${base} border-emerald-600 bg-emerald-50 text-emerald-900`;
		if (selected && result === false) return `${base} border-red-600 bg-red-50 text-red-900`;
		if (selected) return `${base} border-primary bg-primary text-primary-foreground`;
		return `${base} border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent/70`;
	}

	function sliderValue(question: QuestionDef): number {
		const value = state.selectedAnswer(question.id);
		if (typeof value === 'number') return value;
		return question.slider?.min ?? 0;
	}
</script>

<div class="mx-auto flex w-full max-w-2xl flex-col pb-20" data-testid="variant-c">
	{#if state.finished}
		<Card.Root data-testid="c-finished">
			<Card.Header class="items-center text-center">
				<div
					class="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700"
				>
					✓
				</div>
				<Card.Title>Quiz terminé</Card.Title>
				<Card.Description>
					Vous avez validé {state.correctCount} question{state.correctCount > 1 ? 's' : ''} sur
					{state.total}.
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-2">
				{#each QUESTIONS as question, index (question.id)}
					<div class="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm">
						<span>{index + 1}. {question.shortPrompt}</span>
						<span
							class={[
								'font-semibold',
								state.verdict(question.id) === true ? 'text-emerald-700' : 'text-red-700'
							]}
						>
							{state.answerLabel(question.id)}
							{state.verdict(question.id) === true ? '✓' : '✗'}
						</span>
					</div>
				{/each}
			</Card.Content>
			<Card.Footer class="justify-between gap-2">
				<Button variant="outline" size="sm" onclick={() => state.previousQuestion()}>Revoir</Button>
				<Button size="sm" onclick={() => state.resetAll()} data-testid="c-restart">
					Recommencer
				</Button>
			</Card.Footer>
		</Card.Root>
	{:else}
		<div class="mb-4 flex items-center gap-3">
			<span
				class="text-xs font-medium tracking-wide whitespace-nowrap text-muted-foreground uppercase"
			>
				Question {currentIndex + 1} sur {state.total}
			</span>
			<div class="flex flex-1 gap-1" aria-label="Progression du quiz">
				{#each QUESTIONS as question, index (question.id)}
					<span
						class={[
							'h-2 flex-1 rounded-full',
							index === currentIndex
								? 'bg-primary'
								: state.verdict(question.id) === true
									? 'bg-emerald-500'
									: state.verdict(question.id) === false
										? 'bg-red-400'
										: 'bg-muted'
						]}
					></span>
				{/each}
			</div>
		</div>

		<Card.Root class="overflow-visible">
			<Card.Content class="flex flex-col gap-6 p-5 sm:p-7">
				<div>
					<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
						{current.typeLabel}
					</p>
					<h1 class="mt-1.5 text-2xl leading-snug font-semibold tracking-tight">
						{current.prompt}
					</h1>
				</div>

				{#if current.visual.kind !== 'none'}
					<div class="flex justify-center py-1">
						<QuestionFigure visual={current.visual} class="scale-110" />
					</div>
				{/if}

				<div class="rounded-xl border bg-muted/25 p-4" data-testid={`c-dock-${current.id}`}>
					<p class="mb-3 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
						Dock de réponse
					</p>

					{#if current.kind === 'choice' && current.optionGroups}
						<div class="flex flex-col gap-2.5">
							{#each current.optionGroups as group, groupIndex (groupIndex)}
								<div class="flex flex-wrap items-center gap-2">
									{#if group.label}
										<span
											class="w-full text-[10px] font-medium tracking-wide text-muted-foreground uppercase sm:w-28 sm:shrink-0"
										>
											{group.label}
										</span>
									{/if}
									{#each group.options as option (option.id)}
										<button
											type="button"
											class={optionClass(current, option.id)}
											aria-pressed={state.selectedAnswer(current.id) === option.id}
											data-testid={`c-option-${current.id}-${option.id}`}
											onclick={() => state.selectChoice(current.id, option.id)}
										>
											<span>{option.label}</span>
											{#if state.selectedAnswer(current.id) === option.id && verdict === true}
												<span class="text-xs font-bold text-emerald-700">✓</span>
											{:else if state.selectedAnswer(current.id) === option.id && verdict === false}
												<span class="text-xs font-bold text-red-700">✗</span>
											{/if}
										</button>
									{/each}
									{#if groupIndex === current.optionGroups.length - 1}
										<ExplanationPopover
											id={current.id}
											explanation={current.explanation}
											open={state.isExplanationOpen(current.id)}
											onopenchange={(open: boolean) => state.setExplanationOpen(current.id, open)}
										/>
									{/if}
								</div>
							{/each}
						</div>
					{:else if current.kind === 'construct'}
						<div class="flex flex-wrap items-start gap-2">
							<div class="grid min-w-0 flex-1 grid-cols-4 gap-1.5 sm:grid-cols-7">
								{#each NOTE_NAMES as note (note)}
									<button
										type="button"
										class={noteClass(current, note)}
										aria-pressed={state.constructSelection(current.id).includes(note)}
										data-testid={`c-construct-${current.id}-${note}`}
										onclick={() => state.toggleConstructNote(current.id, note)}
									>
										{note}
									</button>
								{/each}
							</div>
							<ExplanationPopover
								id={current.id}
								explanation={current.explanation}
								open={state.isExplanationOpen(current.id)}
								onopenchange={(open: boolean) => state.setExplanationOpen(current.id, open)}
							/>
						</div>
						<p class="mt-3 text-xs text-muted-foreground" data-testid="c-construct-selection">
							{current.helper}
							Notes sélectionnées : {state.answerLabel(current.id)}
						</p>
					{:else if current.kind === 'slider' && current.slider}
						<div class="flex flex-wrap items-center gap-4">
							<input
								type="range"
								min={current.slider.min}
								max={current.slider.max}
								step={current.slider.step}
								value={sliderValue(current)}
								class="h-2 min-w-40 flex-1 cursor-pointer accent-primary"
								aria-label="Nombre de demi-tons"
								data-testid={`c-slider-${current.id}`}
								oninput={(event) => state.setSlider(current.id, Number(event.currentTarget.value))}
							/>
							<span class="min-w-28 text-right font-mono text-lg font-semibold tabular-nums">
								{sliderValue(current)}
								{current.slider.unit}
							</span>
							<ExplanationPopover
								id={current.id}
								explanation={current.explanation}
								open={state.isExplanationOpen(current.id)}
								onopenchange={(open: boolean) => state.setExplanationOpen(current.id, open)}
							/>
						</div>
						<div class="mt-2 flex justify-between font-mono text-[11px] text-muted-foreground">
							<span>{current.slider.minLabel}</span>
							<span>{current.slider.maxLabel}</span>
						</div>
					{/if}
				</div>

				<div class="flex flex-col gap-2 border-t pt-4">
					<p
						class={[
							'text-sm font-medium',
							verdict === true
								? 'text-emerald-700'
								: verdict === false
									? 'text-red-700'
									: 'text-muted-foreground'
						]}
						data-testid="c-gate-hint"
					>
						{gateHint}
					</p>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<Button
							variant="outline"
							size="sm"
							disabled={currentIndex === 0}
							onclick={() => state.previousQuestion()}
							data-testid="c-prev"
						>
							Précédent
						</Button>
						<div class="flex items-center gap-2">
							{#if current.kind !== 'choice' && verdict !== true}
								<Button
									size="sm"
									disabled={!state.canSubmit(current.id)}
									onclick={() => state.submitAnswer(current.id)}
									data-testid="c-validate"
								>
									Valider
								</Button>
							{/if}
							{#if current.kind === 'choice' || verdict === true}
								<Button
									size="sm"
									disabled={verdict !== true}
									onclick={() => state.nextQuestion()}
									data-testid="c-next"
								>
									{currentIndex === QUESTIONS.length - 1 ? 'Terminer' : 'Suivant'}
								</Button>
							{/if}
						</div>
					</div>
				</div>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
