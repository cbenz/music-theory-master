<script lang="ts">
	import { ChevronRight } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		generateQuestions,
		getAnswerControlDefinition,
		musicalObjectDisplay,
		type Question,
		type QuestionTemplate
	} from '#lib/domain/index.ts';
	import {
		discriminatePredicateLabel,
		difficultyLabel,
		messageTextWith,
		questionTypeLabel,
		quizAnswerLabel,
		questionText,
		representationLabel
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		expanded = true,
		showToggle = false,
		onToggle = undefined
	}: {
		expanded?: boolean;
		showToggle?: boolean;
		onToggle?: () => void;
	} = $props();

	const templates: QuestionTemplate[] = [
		{
			id: 'preview-note-identify',
			topicId: 'note-names',
			generator: {
				kind: 'note',
				constraints: { letters: ['C', 'D', 'E', 'G', 'A'], accidentals: [0, 1], octaves: [4] }
			},
			format: 'identify',
			perception: 'read',
			production: 'name',
			difficulty: 'easy',
			representations: ['keyboard', 'staff'],
			answerControls: ['note-selector']
		},
		{
			id: 'preview-interval-discriminate',
			topicId: 'intervals',
			generator: { kind: 'interval', constraints: { roots: ['C4'], numbers: [2, 3, 4, 5] } },
			format: 'discriminate',
			perception: 'hear',
			production: 'designate',
			difficulty: 'medium',
			representations: ['keyboard'],
			answerControls: ['note-selector'],
			discriminate: { candidateCount: 3, predicate: 'largest' }
		},
		{
			id: 'preview-chord-construct',
			topicId: 'chords',
			generator: {
				kind: 'chord',
				constraints: { roots: ['C', 'F', 'G'], types: ['major', 'minor'], inversions: [0] }
			},
			format: 'construct',
			perception: 'read',
			production: 'play',
			difficulty: 'medium',
			representations: ['keyboard'],
			answerControls: ['chord-selector']
		},
		{
			id: 'preview-note-fix',
			topicId: 'note-names',
			generator: {
				kind: 'note',
				constraints: { letters: ['C', 'D'], accidentals: [0], octaves: [4] }
			},
			format: 'fix',
			perception: 'read',
			production: 'play',
			difficulty: 'easy',
			representations: ['keyboard'],
			answerControls: ['note-selector']
		},
		{
			id: 'preview-duration-identify',
			topicId: 'note-length',
			generator: {
				kind: 'duration',
				constraints: {
					values: ['quarter', 'eighth'],
					modifiers: ['plain', 'dotted'],
					tempos: [60]
				}
			},
			format: 'identify',
			perception: 'read',
			production: 'name',
			difficulty: 'easy',
			representations: ['keyboard'],
			answerControls: ['note-selector']
		},
		{
			id: 'preview-frequency-identify',
			topicId: 'frequency',
			generator: {
				kind: 'frequency',
				constraints: { minHz: 220, maxHz: 440, stepHz: 110 }
			},
			format: 'identify',
			perception: 'hear',
			production: 'name',
			difficulty: 'medium',
			representations: ['audio'],
			answerControls: ['note-selector']
		}
	];

	let seed = $state(1);
	const questions = $derived(
		templates.flatMap((template, index) =>
			generateQuestions(template, { seed: seed + index * 37, count: 1 })
		)
	);

	function expectedAnswerText(question: Question): string {
		const generated = question.generated;
		if (!generated) return quizAnswerLabel(question.expectedAnswer.value);
		const target =
			generated.candidates?.find((candidate) => candidate.id === question.expectedAnswer.value) ??
			generated.object;
		const display = musicalObjectDisplay(target);
		const label = quizAnswerLabel(question.expectedAnswer.value);
		return label && label !== String(question.expectedAnswer.value)
			? `${display} · ${label}`
			: display;
	}
</script>

<section
	class="flex flex-col gap-4 rounded-xl border bg-card p-4"
	data-testid="bench-generated-questions"
	data-expanded={expanded ? 'true' : 'false'}
>
	<header class="flex items-start gap-2">
		{#if showToggle}
			<button
				type="button"
				class="inline-flex h-7 w-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted"
				aria-expanded={expanded}
				aria-label={m.bench_generated_questions_title()}
				data-testid="bench-generated-questions-toggle"
				onclick={onToggle}
			>
				<ChevronRight
					class={[
						'h-4 w-4 text-muted-foreground transition-transform duration-200',
						expanded ? 'rotate-90' : ''
					]}
					aria-hidden="true"
				/>
			</button>
		{/if}
		<div class="flex min-w-0 flex-col gap-1">
			<h2 class="text-lg font-semibold">{m.bench_generated_questions_title()}</h2>
			<p class="text-sm text-muted-foreground">{m.bench_generated_questions_description()}</p>
		</div>
	</header>

	<div
		class={[
			'grid transition-[grid-template-rows] duration-200 ease-out',
			expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
		]}
		aria-hidden={!expanded}
		inert={!expanded}
	>
		<div class="flex flex-col gap-4 overflow-hidden">
			<div class="flex flex-wrap items-center gap-2">
				<span class="text-sm text-muted-foreground">
					{m.preview_seed()}:
					<span class="font-medium text-foreground" data-testid="preview-seed-value">{seed}</span>
				</span>
				<Button
					variant="outline"
					size="sm"
					onclick={() => (seed += 1)}
					data-testid="preview-regenerate"
				>
					{m.preview_regenerate()}
				</Button>
			</div>

			<div class="grid gap-3 md:grid-cols-2" data-testid="generated-questions-preview">
				{#each questions as question (question.id)}
					<article
						class="flex flex-col gap-2 rounded-lg border bg-background p-3 text-sm"
						data-testid="generated-question-card"
						data-question-id={question.id}
					>
						<div class="flex flex-wrap items-center justify-between gap-2">
							<span
								class="rounded-full bg-muted px-2 py-0.5 text-xs font-medium"
								data-testid="generated-question-type-label"
							>
								{questionTypeLabel(question)}
							</span>
							{#if question.difficulty}
								<span class="text-xs text-muted-foreground">
									{m.preview_difficulty()}: {difficultyLabel(question.difficulty)}
								</span>
							{/if}
						</div>
						<p class="font-medium">{questionText(question)}</p>
						<dl class="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 text-xs">
							<dt class="text-muted-foreground">{m.preview_representation()}</dt>
							<dd>
								{question.representations
									.map((representation) => representationLabel(representation))
									.join(', ')}
							</dd>
							{#if question.answerControl}
								<dt class="text-muted-foreground">{m.preview_answer_control()}</dt>
								<dd>
									{messageTextWith(getAnswerControlDefinition(question.answerControl).messageKey) ??
										question.answerControl}
								</dd>
							{/if}
							<dt class="text-muted-foreground">{m.preview_expected_answer()}</dt>
							<dd>{expectedAnswerText(question)}</dd>
							{#if question.generated?.predicate}
								<dt class="text-muted-foreground">{m.preview_candidates()}</dt>
								<dd>
									{discriminatePredicateLabel(question.generated.predicate)}:
									{(question.generated.candidates ?? [])
										.map((candidate) => musicalObjectDisplay(candidate))
										.join(' · ')}
								</dd>
							{/if}
						</dl>
					</article>
				{/each}
			</div>
		</div>
	</div>
</section>
