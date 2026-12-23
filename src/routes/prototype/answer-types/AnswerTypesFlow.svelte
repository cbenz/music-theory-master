<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import AnswerButton from './AnswerButton.svelte';
	import type { AnswerButtonTone } from './answer-button-styles';
	import HintPopover from './HintPopover.svelte';
	import NoteButtons from './NoteButtons.svelte';
	import NoteSelector from './NoteSelector.svelte';
	import QuestionFigure from './QuestionFigure.svelte';
	import { QUESTIONS, splitNoteAnswer, type NoteName, type QuestionDef } from './mock-questions';
	import type { AnswerTypesPrototypeState } from './prototype-state.svelte';

	// Throwaway answer-input prototype: one focused question at a time, split
	// into a question card and a response card, with immediate feedback, retry,
	// hint penalty and progression across mixed answer types.

	let { state }: { state: AnswerTypesPrototypeState } = $props();

	const current = $derived(state.currentQuestion);
	const verdict = $derived(state.verdict(current.id));
	const currentIndex = $derived(state.currentIndex);
	const answer = $derived(state.selectedAnswer(current.id));
	const chordDraft = $derived(state.chordDraft(current.id));
	const noteAnswerParts = $derived(splitNoteAnswer(typeof answer === 'string' ? answer : null));
	const correctNoteParts = $derived(
		splitNoteAnswer(current.kind === 'note' && current.note ? current.note.correct : null)
	);
	const notePartVerdict = $derived(
		verdict !== undefined && noteAnswerParts.note && correctNoteParts.note
			? noteAnswerParts.note === correctNoteParts.note
			: undefined
	);
	const accidentalPartVerdict = $derived(
		verdict !== undefined && noteAnswerParts.note && correctNoteParts.note
			? noteAnswerParts.accidental === correctNoteParts.accidental
			: undefined
	);
	const rootAnswerParts = $derived(splitNoteAnswer(chordDraft.root ?? null));
	const correctRootParts = $derived(
		splitNoteAnswer(current.kind === 'chord' && current.chord ? current.chord.correctRoot : null)
	);
	const chordRootNoteVerdict = $derived(
		rootAnswerParts.note && correctRootParts.note
			? rootAnswerParts.note === correctRootParts.note
			: undefined
	);
	const chordRootAccidentalVerdict = $derived(
		rootAnswerParts.note && correctRootParts.note
			? rootAnswerParts.accidental === correctRootParts.accidental
			: undefined
	);
	const chordQualityVerdict = $derived(
		current.kind === 'chord' && current.chord && chordDraft.quality
			? chordDraft.quality === current.chord.correctQuality
			: undefined
	);

	const gateHint = $derived.by(() => {
		if (verdict === true) {
			return currentIndex === QUESTIONS.length - 1
				? 'Dernière réponse correcte — terminez le quiz.'
				: 'Bonne réponse — passez à la question suivante.';
		}
		if (verdict === false) return 'Réponse incorrecte — réessayez.';
		if (current.kind === 'choice') return 'Sélectionnez une réponse pour continuer.';
		if (current.kind === 'note') {
			if (current.note?.allowAccidentals && typeof answer === 'string' && answer) {
				return 'Choisissez l’altération pour continuer.';
			}
			return 'Choisissez une note pour continuer.';
		}
		if (current.kind === 'chord') {
			return 'Choisissez la fondamentale, son altération et la nature de l’accord.';
		}
		if (current.kind === 'construct') return 'Sélectionnez les notes puis validez.';
		return 'Saisissez une valeur puis validez.';
	});

	function choiceTone(question: QuestionDef, optionId: string): AnswerButtonTone {
		const selected = state.selectedAnswer(question.id) === optionId;
		if (!selected) return 'default';
		const result = state.verdict(question.id);
		if (result === true) return 'correct';
		if (result === false) return 'incorrect';
		return 'selected';
	}

	function qualityTone(question: QuestionDef, qualityId: string): AnswerButtonTone {
		const selected = state.chordDraft(question.id).quality === qualityId;
		if (!selected) return 'default';
		if (chordQualityVerdict === true) return 'correct';
		if (chordQualityVerdict === false) return 'incorrect';
		return 'selected';
	}

	function numberValue(question: QuestionDef): number | '' {
		const value = state.selectedAnswer(question.id);
		return typeof value === 'number' ? value : '';
	}
</script>

<div class="mx-auto flex w-full max-w-2xl flex-col pb-20" data-testid="answer-types-flow">
	{#if state.finished}
		<Card.Root data-testid="finished">
			<Card.Header class="items-center text-center">
				<div
					class="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700"
				>
					✓
				</div>
				<Card.Title>Quiz terminé</Card.Title>
				<Card.Description>
					Score final : {state.totalScore} / {state.maxScore} · {state.correctCount} question{state.correctCount >
					1
						? 's'
						: ''} sur {state.total} correcte{state.correctCount > 1 ? 's' : ''}.
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-2">
				{#each QUESTIONS as question, index (question.id)}
					<div
						class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-sm"
					>
						<span class="min-w-0 flex-1">
							{index + 1}. {question.shortPrompt}
							<span class="ml-1 text-muted-foreground">
								— {state.answerLabel(question.id)}
							</span>
						</span>
						<span class="flex items-center gap-2 text-xs">
							{#if state.hintUsedFor(question.id)}
								<span class="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-900">
									indice −10 pts
								</span>
							{/if}
							<span
								class={[
									'font-mono font-semibold',
									state.verdict(question.id) === true ? 'text-emerald-700' : 'text-red-700'
								]}
							>
								{state.questionScore(question.id)} / 100
								{state.verdict(question.id) === true ? '✓' : '✗'}
							</span>
						</span>
					</div>
				{/each}
			</Card.Content>
			<Card.Footer class="justify-between gap-2">
				<Button variant="outline" size="sm" onclick={() => state.previousQuestion()}>Revoir</Button>
				<Button size="sm" onclick={() => state.resetAll()} data-testid="restart">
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

		<div class="flex flex-col gap-4">
			<Card.Root data-testid="question-card">
				<Card.Header>
					<div class="flex flex-wrap items-start justify-between gap-3">
						<div class="min-w-0 flex-1">
							<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
								{current.typeLabel}
							</p>
							<div class="mt-1 flex items-start gap-2">
								<Card.Title class="text-2xl leading-snug tracking-tight">
									{current.prompt}
								</Card.Title>
								<HintPopover
									id={current.id}
									explanation={current.explanation}
									open={state.isExplanationOpen(current.id)}
									onopenchange={(open: boolean) => state.setExplanationOpen(current.id, open)}
								/>
							</div>
							{#if current.helper}
								<p class="mt-1.5 text-sm text-muted-foreground">{current.helper}</p>
							{/if}
						</div>
						<div class="flex flex-col items-start gap-1 sm:items-end">
							<span
								class="rounded-full border bg-card px-2.5 py-1 text-xs font-medium tabular-nums"
								data-testid="total-score"
							>
								Score : {state.totalScore} / {state.maxScore}
							</span>
							<span
								class="rounded-full border border-dashed px-2.5 py-1 text-[11px] text-muted-foreground tabular-nums"
								data-testid="question-score"
							>
								Question : {verdict === undefined ? '—' : state.questionScore(current.id)} / 100
							</span>
						</div>
					</div>
				</Card.Header>
				<Card.Content class="flex flex-col gap-3">
					{#if current.visual.kind !== 'none'}
						<div class="flex justify-center py-1">
							<QuestionFigure visual={current.visual} />
						</div>
					{/if}
					<div
						class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"
					>
						<span>Barème : 100 pts par question, −10 pts si un indice est utilisé.</span>
						{#if state.hintUsedFor(current.id)}
							<span
								class="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-900"
								data-testid="hint-penalty"
							>
								Indice utilisé : −10 pts
							</span>
						{/if}
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root data-testid="response-card">
				<Card.Header>
					<Card.Title class="text-base">Votre réponse</Card.Title>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					{#key current.id}
						{#if current.kind === 'note' && current.note}
							<NoteSelector
								questionId={current.id}
								selected={typeof answer === 'string' ? answer : null}
								allowAccidentals={current.note.allowAccidentals}
								allowNatural={current.note.allowNatural ?? true}
								accidentalDisplay={current.note.accidentalDisplay ?? 'symbols'}
								noteVerdict={notePartVerdict}
								accidentalVerdict={accidentalPartVerdict}
								onselect={(value: string, complete?: boolean) =>
									state.selectNoteAnswer(current.id, value, complete ?? true)}
							/>
						{:else if current.kind === 'choice' && current.options}
							<div class="flex flex-wrap gap-1.5" role="group" aria-label="Options de réponse">
								{#each current.options as option (option.id)}
									<AnswerButton
										tone={choiceTone(current, option.id)}
										aria-pressed={state.selectedAnswer(current.id) === option.id}
										data-testid={`option-${current.id}-${option.id}`}
										onclick={() => state.selectChoice(current.id, option.id)}
									>
										{option.label}
									</AnswerButton>
								{/each}
							</div>
						{:else if current.kind === 'chord' && current.chord}
							<div class="flex flex-col gap-4">
								<div class="flex min-w-0 flex-col gap-2">
									<p class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
										Fondamentale
									</p>
									<NoteSelector
										questionId={`${current.id}-root`}
										selected={chordDraft.root ?? null}
										allowAccidentals={current.chord.allowAccidentals}
										allowNatural={current.chord.allowNatural ?? true}
										accidentalDisplay={current.chord.accidentalDisplay ?? 'symbols'}
										noteVerdict={chordRootNoteVerdict}
										accidentalVerdict={chordRootAccidentalVerdict}
										onselect={(root: string, complete?: boolean) =>
											state.setChordRoot(current.id, root, complete ?? true)}
									/>
								</div>
								<div class="flex min-w-0 flex-col gap-2">
									<p class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
										Nature de l’accord
									</p>
									<div class="flex flex-wrap gap-1.5" role="group" aria-label="Nature de l’accord">
										{#each current.chord.qualities as quality (quality.id)}
											<AnswerButton
												tone={qualityTone(current, quality.id)}
												aria-pressed={chordDraft.quality === quality.id}
												data-testid={`quality-${current.id}-${quality.id}`}
												onclick={() => state.setChordQuality(current.id, quality.id)}
											>
												{quality.label}
											</AnswerButton>
										{/each}
									</div>
								</div>
							</div>
							<p class="text-xs text-muted-foreground" data-testid="chord-selection">
								Accord sélectionné : {state.answerLabel(current.id)}
							</p>
						{:else if current.kind === 'construct'}
							<div class="flex flex-wrap items-start gap-2">
								<div class="min-w-0 flex-1">
									<NoteButtons
										selected={state.constructSelection(current.id)}
										{verdict}
										prefix={current.id}
										ariaLabel="Notes de l’accord"
										onnoteclick={(note: NoteName) => state.toggleConstructNote(current.id, note)}
									/>
								</div>
								<Button
									size="sm"
									disabled={!state.canSubmit(current.id) || verdict === true}
									onclick={() => state.submitAnswer(current.id)}
									data-testid="validate"
								>
									Valider
								</Button>
							</div>
						{:else if current.kind === 'number' && current.number}
							<div class="flex flex-col gap-1.5">
								<label
									class="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
									for="answer-number"
								>
									Nombre de demi-tons
								</label>
								<div class="flex w-fit flex-wrap items-center gap-1.5">
									<input
										id="answer-number"
										type="number"
										min={current.number.min}
										max={current.number.max}
										step={current.number.step}
										value={numberValue(current)}
										placeholder={`${current.number.min}–${current.number.max}`}
										class={[
											'h-10 w-24 rounded-md border px-3 text-center font-mono text-base shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
											verdict === true
												? 'border-emerald-600 bg-emerald-50 text-emerald-900'
												: verdict === false
													? 'border-red-600 bg-red-50 text-red-900'
													: 'border-input bg-card'
										]}
										data-testid={`number-${current.id}`}
										oninput={(event) =>
											state.setNumber(
												current.id,
												event.currentTarget.value === '' ? null : Number(event.currentTarget.value)
											)}
									/>
									<span class="text-sm text-muted-foreground">{current.number.unit}</span>
									<Button
										size="sm"
										disabled={!state.canSubmit(current.id) || verdict === true}
										onclick={() => state.submitAnswer(current.id)}
										data-testid="validate"
									>
										Valider
									</Button>
								</div>
							</div>
						{/if}
					{/key}
				</Card.Content>
			</Card.Root>

			<div class="flex flex-col gap-2 pt-1" data-testid="question-navigation">
				<p
					class={[
						'text-sm font-medium',
						verdict === true
							? 'text-emerald-700'
							: verdict === false
								? 'text-red-700'
								: 'text-muted-foreground'
					]}
					data-testid="gate-hint"
				>
					{gateHint}
				</p>
				<div class="flex flex-wrap items-center justify-between gap-2">
					<Button
						variant="outline"
						size="sm"
						disabled={currentIndex === 0}
						onclick={() => state.previousQuestion()}
						data-testid="prev"
					>
						Précédent
					</Button>
					<Button
						size="sm"
						disabled={verdict !== true}
						onclick={() => state.nextQuestion()}
						data-testid="next"
					>
						{currentIndex === QUESTIONS.length - 1 ? 'Terminer' : 'Suivant'}
					</Button>
				</div>
			</div>
		</div>
	{/if}
</div>
