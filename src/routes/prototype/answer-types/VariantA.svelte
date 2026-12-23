<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import ExplanationPopover from './ExplanationPopover.svelte';
	import QuestionFigure from './QuestionFigure.svelte';
	import { NOTE_NAMES, QUESTIONS, type NoteName, type QuestionDef } from './mock-questions';
	import type { AnswerTypesPrototypeState } from './prototype-state.svelte';

	// Variant A: compact choice dock. Questions stacked in one card, answer
	// chips sized to content, grouped rows, immediate feedback, explanations
	// behind round ? popovers, actions right aligned.

	let { state }: { state: AnswerTypesPrototypeState } = $props();

	function isSelected(question: QuestionDef, optionId: string): boolean {
		return state.selectedAnswer(question.id) === optionId;
	}

	function optionClass(question: QuestionDef, optionId: string): string {
		const selected = isSelected(question, optionId);
		const verdict = state.verdict(question.id);
		const base =
			'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';
		if (selected && verdict === true) {
			return `${base} border-emerald-600 bg-emerald-50 text-emerald-900`;
		}
		if (selected && verdict === false) {
			return `${base} border-red-600 bg-red-50 text-red-900`;
		}
		return `${base} border-border bg-card text-foreground hover:bg-accent/70`;
	}

	function constructNoteClass(question: QuestionDef, note: NoteName): string {
		const selected = state.constructSelection(question.id).includes(note);
		const verdict = state.verdict(question.id);
		const base =
			'inline-flex min-w-10 items-center justify-center rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';
		if (selected && verdict === true) {
			return `${base} border-emerald-600 bg-emerald-50 text-emerald-900`;
		}
		if (selected && verdict === false) {
			return `${base} border-red-600 bg-red-50 text-red-900`;
		}
		if (selected) {
			return `${base} border-primary bg-primary text-primary-foreground`;
		}
		return `${base} border-border bg-card text-foreground hover:bg-accent/70`;
	}

	function sliderValue(question: QuestionDef): number {
		const value = state.selectedAnswer(question.id);
		if (typeof value === 'number') return value;
		return question.slider?.min ?? 0;
	}
</script>

<div class="mx-auto w-full max-w-3xl pb-20" data-testid="variant-a">
	<Card.Root>
		<Card.Header>
			<div class="flex flex-wrap items-start justify-between gap-2">
				<div>
					<Card.Title>Quiz — dock de choix compact</Card.Title>
					<Card.Description>
						Des pastilles ajustées au contenu, regroupées par rangées, avec retour immédiat.
					</Card.Description>
				</div>
				<span
					class="rounded-full border border-dashed border-foreground/30 px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
				>
					variante A
				</span>
			</div>
		</Card.Header>

		<Card.Content class="divide-y">
			{#each QUESTIONS as question, index (question.id)}
				<section
					class={[
						'flex flex-col gap-3 py-5 first:pt-1 last:pb-1',
						state.currentQuestion.id === question.id ? 'relative' : ''
					]}
					data-testid={`a-question-${question.id}`}
				>
					<div class="flex flex-wrap items-start gap-x-3 gap-y-1">
						<span
							class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-[11px] font-semibold text-muted-foreground"
						>
							{index + 1}
						</span>
						<div class="min-w-0 flex-1">
							<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
								{question.typeLabel}
							</p>
							<h2 class="text-base leading-snug font-medium">{question.prompt}</h2>
							{#if question.helper}
								<p class="mt-0.5 text-xs text-muted-foreground">{question.helper}</p>
							{/if}
						</div>
						{#if question.visual.kind !== 'none'}
							<QuestionFigure visual={question.visual} />
						{/if}
					</div>

					{#if question.kind === 'choice' && question.optionGroups}
						<div class="flex flex-col gap-2 sm:pl-8">
							{#each question.optionGroups as group, groupIndex (groupIndex)}
								<div class="flex flex-wrap items-center gap-1.5">
									{#if group.label}
										<span
											class="mr-1 w-24 shrink-0 text-[10px] font-medium tracking-wide text-muted-foreground uppercase"
										>
											{group.label}
										</span>
									{/if}
									{#each group.options as option (option.id)}
										<button
											type="button"
											class={optionClass(question, option.id)}
											aria-pressed={isSelected(question, option.id)}
											data-testid={`a-option-${question.id}-${option.id}`}
											onclick={() => state.selectChoice(question.id, option.id)}
										>
											<span>{option.label}</span>
											{#if isSelected(question, option.id) && state.verdict(question.id) === true}
												<span class="text-xs font-bold text-emerald-700">✓</span>
											{:else if isSelected(question, option.id) && state.verdict(question.id) === false}
												<span class="text-xs font-bold text-red-700">✗</span>
											{/if}
										</button>
									{/each}
									{#if groupIndex === question.optionGroups.length - 1}
										<ExplanationPopover
											id={question.id}
											explanation={question.explanation}
											open={state.isExplanationOpen(question.id)}
											onopenchange={(open: boolean) => state.setExplanationOpen(question.id, open)}
										/>
									{/if}
								</div>
							{/each}
						</div>
					{:else if question.kind === 'construct'}
						<div class="flex flex-col gap-2 sm:pl-8">
							<div class="flex flex-wrap items-center gap-1.5">
								{#each NOTE_NAMES as note (note)}
									<button
										type="button"
										class={constructNoteClass(question, note)}
										aria-pressed={state.constructSelection(question.id).includes(note)}
										data-testid={`a-construct-${question.id}-${note}`}
										onclick={() => state.toggleConstructNote(question.id, note)}
									>
										{note}
									</button>
								{/each}
								<ExplanationPopover
									id={question.id}
									explanation={question.explanation}
									open={state.isExplanationOpen(question.id)}
									onopenchange={(open: boolean) => state.setExplanationOpen(question.id, open)}
								/>
							</div>
							<div class="flex flex-wrap items-center justify-between gap-2">
								<span class="text-xs text-muted-foreground">
									{#if state.verdict(question.id) === false}Incorrect — ajustez puis validez à
										nouveau.
									{:else if state.verdict(question.id) === true}Correct.
									{:else}Sélection : {state.answerLabel(question.id)}
									{/if}
								</span>
								<Button
									size="sm"
									disabled={!state.canSubmit(question.id) || state.verdict(question.id) === true}
									onclick={() => state.submitAnswer(question.id)}
									data-testid={`a-validate-${question.id}`}
								>
									Valider
								</Button>
							</div>
						</div>
					{:else if question.kind === 'slider' && question.slider}
						<div class="flex flex-col gap-2 sm:pl-8">
							<div class="flex flex-wrap items-center gap-3">
								<input
									type="range"
									min={question.slider.min}
									max={question.slider.max}
									step={question.slider.step}
									value={sliderValue(question)}
									class="h-2 min-w-40 flex-1 cursor-pointer accent-primary"
									aria-label="Nombre de demi-tons"
									data-testid={`a-slider-${question.id}`}
									oninput={(event) =>
										state.setSlider(question.id, Number(event.currentTarget.value))}
								/>
								<span class="min-w-24 text-right font-mono text-sm">
									{sliderValue(question)} demi-tons
								</span>
								<ExplanationPopover
									id={question.id}
									explanation={question.explanation}
									open={state.isExplanationOpen(question.id)}
									onopenchange={(open: boolean) => state.setExplanationOpen(question.id, open)}
								/>
							</div>
							<div class="flex flex-wrap items-center justify-between gap-2">
								<span class="text-xs text-muted-foreground">
									{#if state.verdict(question.id) === false}Incorrect — réglez le curseur puis
										validez.
									{:else if state.verdict(question.id) === true}Correct.
									{:else}Ajustez la valeur puis validez.
									{/if}
								</span>
								<Button
									size="sm"
									disabled={!state.canSubmit(question.id) || state.verdict(question.id) === true}
									onclick={() => state.submitAnswer(question.id)}
									data-testid={`a-validate-${question.id}`}
								>
									Valider
								</Button>
							</div>
						</div>
					{/if}
				</section>
			{/each}
		</Card.Content>

		<Card.Footer
			class="flex flex-col gap-2 border-t pt-5 sm:flex-row sm:items-end sm:justify-between"
		>
			<Button variant="outline" size="sm" disabled data-testid="a-prev">Précédent</Button>
			<div class="flex flex-col items-start gap-1.5 sm:items-end">
				<p
					class={[
						'text-xs font-medium',
						state.allCorrect ? 'text-emerald-700' : 'text-muted-foreground'
					]}
					data-testid="a-gate-hint"
				>
					{state.allCorrect
						? 'Toutes les réponses sont correctes : vous pouvez continuer.'
						: 'Répondez correctement à chaque question pour débloquer Suivant.'}
				</p>
				<Button
					size="sm"
					disabled={!state.allCorrect || state.finished}
					onclick={() => (state.finished = true)}
					data-testid="a-next"
				>
					{state.finished ? 'Quiz validé ✓' : 'Suivant'}
				</Button>
			</div>
		</Card.Footer>
	</Card.Root>
</div>
