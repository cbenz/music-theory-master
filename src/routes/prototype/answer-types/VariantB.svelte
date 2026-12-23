<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import ExplanationPopover from './ExplanationPopover.svelte';
	import QuestionFigure from './QuestionFigure.svelte';
	import { NOTE_NAMES, QUESTIONS, type NoteName, type QuestionDef } from './mock-questions';
	import type { AnswerTypesPrototypeState } from './prototype-state.svelte';

	// Variant B: direct manipulation workspace. A question rail on the left, a
	// large keyboard / note grid / interval diagram / chord surface on the right,
	// compact secondary choices where needed, explanation popovers and immediate
	// feedback on choice clicks.

	let { state }: { state: AnswerTypesPrototypeState } = $props();

	const current = $derived(state.currentQuestion);
	const verdict = $derived(state.verdict(current.id));
	const currentIndex = $derived(state.currentIndex);
	const choiceOptions = $derived(current.optionGroups?.flatMap((group) => group.options) ?? []);
	const gateHint = $derived.by(() => {
		if (state.finished) return 'Parcours terminé : toutes les questions ont été validées.';
		if (verdict === true) return 'Réponse correcte — vous pouvez continuer.';
		if (verdict === false) return 'Réponse incorrecte — réessayez.';
		if (current.kind === 'choice') return 'Choisissez une réponse : le retour est immédiat.';
		if (current.kind === 'slider') return 'Ajustez la valeur puis validez.';
		return 'Sélectionnez les notes puis validez.';
	});

	function choiceClass(question: QuestionDef, optionId: string): string {
		const selected = state.selectedAnswer(question.id) === optionId;
		const result = state.verdict(question.id);
		const base =
			'border font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';
		if (selected && result === true)
			return `${base} border-emerald-600 bg-emerald-50 text-emerald-900`;
		if (selected && result === false) return `${base} border-red-600 bg-red-50 text-red-900`;
		return `${base} border-border bg-card text-foreground hover:bg-accent/70`;
	}

	function keyClass(question: QuestionDef, note: NoteName): string {
		const selected = state.constructSelection(question.id).includes(note);
		const result = state.verdict(question.id);
		const base =
			'flex h-16 items-end justify-center rounded-b-lg border px-1 pb-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-20';
		if (selected && result === true)
			return `${base} border-emerald-600 bg-emerald-50 text-emerald-900`;
		if (selected && result === false) return `${base} border-red-600 bg-red-50 text-red-900`;
		if (selected) return `${base} border-primary bg-primary text-primary-foreground`;
		return `${base} border-border bg-card text-foreground hover:bg-accent/70`;
	}

	function noteChoiceClass(question: QuestionDef, optionId: string): string {
		const selected = state.selectedAnswer(question.id) === optionId;
		const result = state.verdict(question.id);
		const base =
			'flex h-16 items-end justify-center rounded-b-lg border px-1 pb-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-20';
		if (selected && result === true)
			return `${base} border-emerald-600 bg-emerald-50 text-emerald-900`;
		if (selected && result === false) return `${base} border-red-600 bg-red-50 text-red-900`;
		return `${base} border-border bg-card text-foreground hover:bg-accent/70`;
	}

	function intervalStopClass(question: QuestionDef, optionId: string): string {
		const selected = state.selectedAnswer(question.id) === optionId;
		const result = state.verdict(question.id);
		const base =
			'flex flex-col items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';
		if (selected && result === true) return `${base} bg-emerald-50 text-emerald-900`;
		if (selected && result === false) return `${base} bg-red-50 text-red-900`;
		return `${base} text-muted-foreground hover:bg-accent/60 hover:text-foreground`;
	}

	function intervalDotClass(question: QuestionDef, optionId: string): string {
		const selected = state.selectedAnswer(question.id) === optionId;
		const result = state.verdict(question.id);
		const base = 'flex h-5 w-5 items-center justify-center rounded-full border-2 text-[10px]';
		if (selected && result === true) return `${base} border-emerald-600 bg-emerald-600 text-white`;
		if (selected && result === false) return `${base} border-red-600 bg-red-600 text-white`;
		if (selected) return `${base} border-primary bg-primary`;
		return `${base} border-border bg-card`;
	}

	function sliderValue(question: QuestionDef): number {
		const value = state.selectedAnswer(question.id);
		if (typeof value === 'number') return value;
		return question.slider?.min ?? 0;
	}

	function goNext() {
		if (currentIndex < QUESTIONS.length - 1) {
			state.setCurrent(QUESTIONS[currentIndex + 1].id);
		} else {
			state.finished = true;
		}
	}
</script>

<div
	class="mx-auto grid w-full max-w-4xl gap-4 pb-20 lg:grid-cols-[13rem_1fr]"
	data-testid="variant-b"
>
	<aside class="lg:sticky lg:top-24 lg:self-start" aria-label="Questions du prototype">
		<Card.Root class="p-2">
			<p
				class="px-2 pt-1 pb-2 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase"
			>
				Parcours · direct
			</p>
			<ol class="flex gap-1 overflow-x-auto lg:flex-col">
				{#each QUESTIONS as question, index (question.id)}
					<li class="shrink-0 lg:shrink">
						<button
							type="button"
							class={[
								'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors',
								state.currentQuestion.id === question.id
									? 'bg-accent font-semibold text-accent-foreground'
									: 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
							]}
							aria-current={state.currentQuestion.id === question.id ? 'step' : undefined}
							data-testid={`b-rail-${question.id}`}
							onclick={() => state.setCurrent(question.id)}
						>
							<span class="font-mono text-[10px]">{index + 1}</span>
							<span class="flex-1 whitespace-nowrap">{question.shortPrompt}</span>
							<span
								class={[
									'flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold',
									state.verdict(question.id) === true
										? 'bg-emerald-100 text-emerald-700'
										: state.verdict(question.id) === false
											? 'bg-red-100 text-red-700'
											: 'bg-muted text-muted-foreground'
								]}
							>
								{state.verdict(question.id) === true
									? '✓'
									: state.verdict(question.id) === false
										? '✗'
										: '·'}
							</span>
						</button>
					</li>
				{/each}
			</ol>
		</Card.Root>
	</aside>

	<Card.Root class="overflow-hidden">
		<Card.Content class="flex flex-col gap-4 p-5 sm:p-6">
			<div class="flex items-start justify-between gap-3">
				<div class="min-w-0">
					<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
						{current.typeLabel} · question {currentIndex + 1}/{state.total}
					</p>
					<h1 class="mt-1 text-xl leading-snug font-semibold tracking-tight">
						{current.prompt}
					</h1>
					{#if current.helper}
						<p class="mt-1 text-sm text-muted-foreground">{current.helper}</p>
					{/if}
				</div>
				<ExplanationPopover
					id={current.id}
					explanation={current.explanation}
					open={state.isExplanationOpen(current.id)}
					onopenchange={(open: boolean) => state.setExplanationOpen(current.id, open)}
				/>
			</div>

			<div
				class="rounded-2xl border bg-muted/25 p-4 sm:p-6"
				data-testid={`b-surface-${current.id}`}
			>
				{#if current.kind === 'choice' && current.visual.kind === 'note'}
					<div class="flex flex-col items-center gap-5">
						<QuestionFigure visual={current.visual} />
						<div
							class="grid w-full max-w-lg grid-cols-7 gap-1"
							role="group"
							aria-label="Clavier des notes"
						>
							{#each choiceOptions as option (option.id)}
								<button
									type="button"
									class={noteChoiceClass(current, option.id)}
									aria-pressed={state.selectedAnswer(current.id) === option.id}
									data-testid={`b-key-${current.id}-${option.id}`}
									onclick={() => state.selectChoice(current.id, option.id)}
								>
									{option.label}
								</button>
							{/each}
						</div>
					</div>
				{:else if current.kind === 'choice' && current.visual.kind === 'interval'}
					<div class="flex flex-col items-center gap-6">
						<div class="flex items-center gap-5">
							<span
								class="rounded-full border-2 border-primary px-4 py-1.5 text-base font-semibold"
							>
								{current.visual.root}
							</span>
							<div class="flex flex-col items-center gap-0.5 text-muted-foreground">
								<span class="h-px w-16 bg-border"></span>
								<span class="text-[10px] uppercase">intervalle ?</span>
								<span class="h-px w-16 bg-border"></span>
							</div>
							<span
								class="rounded-full border-2 border-primary px-4 py-1.5 text-base font-semibold"
							>
								{current.visual.second}
							</span>
						</div>
						<div class="relative w-full max-w-xl pt-2">
							<div class="absolute top-[1.65rem] right-6 left-6 h-0.5 bg-border"></div>
							<div
								class="relative grid grid-cols-3 gap-2 sm:grid-cols-6"
								role="group"
								aria-label="Degrés de l’intervalle"
							>
								{#each choiceOptions as option (option.id)}
									<button
										type="button"
										class={intervalStopClass(current, option.id)}
										aria-pressed={state.selectedAnswer(current.id) === option.id}
										data-testid={`b-interval-${current.id}-${option.id}`}
										onclick={() => state.selectChoice(current.id, option.id)}
									>
										<span class={intervalDotClass(current, option.id)}>
											{state.selectedAnswer(current.id) === option.id && verdict === true
												? '✓'
												: state.selectedAnswer(current.id) === option.id && verdict === false
													? '✗'
													: ''}
										</span>
										<span>{option.label}</span>
									</button>
								{/each}
							</div>
						</div>
					</div>
				{:else if current.kind === 'choice' && current.visual.kind === 'chord'}
					<div
						class="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-center sm:gap-8"
					>
						<QuestionFigure visual={current.visual} />
						<div
							class="grid w-full max-w-xs grid-cols-2 gap-2"
							role="group"
							aria-label="Choix d’accord"
						>
							{#each choiceOptions as option (option.id)}
								<button
									type="button"
									class={['rounded-xl px-3 py-2.5 text-sm', choiceClass(current, option.id)]}
									aria-pressed={state.selectedAnswer(current.id) === option.id}
									data-testid={`b-chord-${current.id}-${option.id}`}
									onclick={() => state.selectChoice(current.id, option.id)}
								>
									{option.label}
								</button>
							{/each}
						</div>
					</div>
				{:else if current.kind === 'construct'}
					<div class="flex flex-col gap-4">
						<div
							class="mx-auto grid w-full max-w-xl grid-cols-7 gap-1 rounded-xl border bg-card p-2"
							role="group"
							aria-label="Clavier des notes"
						>
							{#each NOTE_NAMES as note (note)}
								<button
									type="button"
									class={keyClass(current, note)}
									aria-pressed={state.constructSelection(current.id).includes(note)}
									data-testid={`b-construct-${current.id}-${note}`}
									onclick={() => state.toggleConstructNote(current.id, note)}
								>
									{note}
								</button>
							{/each}
						</div>
						<p
							class="text-center text-xs text-muted-foreground"
							data-testid="b-construct-selection"
						>
							Notes sélectionnées : {state.answerLabel(current.id)}
						</p>
					</div>
				{:else if current.kind === 'slider' && current.slider}
					<div class="mx-auto flex w-full max-w-xl flex-col gap-4 py-2">
						<div class="text-center">
							<span class="font-mono text-4xl font-semibold tabular-nums">
								{sliderValue(current)}
							</span>
							<span class="ml-2 text-sm text-muted-foreground">{current.slider.unit}</span>
						</div>
						<input
							type="range"
							min={current.slider.min}
							max={current.slider.max}
							step={current.slider.step}
							value={sliderValue(current)}
							class="h-2 w-full cursor-pointer accent-primary"
							aria-label="Nombre de demi-tons"
							data-testid={`b-slider-${current.id}`}
							oninput={(event) => state.setSlider(current.id, Number(event.currentTarget.value))}
						/>
						<div class="flex justify-between font-mono text-[11px] text-muted-foreground">
							<span>{current.slider.minLabel}</span>
							<span>{current.slider.maxLabel}</span>
						</div>
					</div>
				{/if}
			</div>

			<div class="flex flex-col gap-2 border-t pt-4">
				<p
					class={[
						'text-xs font-medium',
						verdict === true
							? 'text-emerald-700'
							: verdict === false
								? 'text-red-700'
								: 'text-muted-foreground'
					]}
					data-testid="b-gate-hint"
				>
					{gateHint}
				</p>
				<div class="flex flex-wrap items-center justify-between gap-2">
					<Button
						variant="outline"
						size="sm"
						disabled={currentIndex === 0 || state.finished}
						onclick={() => state.setCurrent(QUESTIONS[currentIndex - 1].id)}
						data-testid="b-prev"
					>
						Précédent
					</Button>
					<div class="flex items-center gap-2">
						{#if current.kind !== 'choice' && verdict !== true}
							<Button
								size="sm"
								disabled={!state.canSubmit(current.id)}
								onclick={() => state.submitAnswer(current.id)}
								data-testid={`b-validate-${current.id}`}
							>
								Valider
							</Button>
						{/if}
						<Button
							size="sm"
							disabled={verdict !== true || state.finished}
							onclick={goNext}
							data-testid="b-next"
						>
							{state.finished
								? 'Parcours terminé ✓'
								: currentIndex === QUESTIONS.length - 1
									? 'Terminer'
									: 'Suivant'}
						</Button>
					</div>
				</div>
			</div>
		</Card.Content>
	</Card.Root>
</div>
