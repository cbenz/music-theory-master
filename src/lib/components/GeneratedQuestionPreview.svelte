<script lang="ts">
	import { ChevronRight } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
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
			answerControls: ['choice-selector'],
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
			answerControls: ['chord-builder']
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
			answerControls: ['choice-selector']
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
			answerControls: ['number-input']
		},
		...(['easy', 'medium', 'hard'] as const).map((difficulty): QuestionTemplate => ({
			id: `preview-note-dictation-${difficulty}`,
			topicId: 'custom',
			generator: { kind: 'note-dictation' },
			format: 'construct',
			perception: 'hear',
			production: 'play',
			difficulty,
			representations: ['piano-roll'],
			answerControls: ['note-dictation'],
			promptRepresentation: 'audio'
		})),
		...(['easy', 'medium', 'hard'] as const).map((difficulty): QuestionTemplate => ({
			id: `preview-written-rhythm-dictation-${difficulty}`,
			topicId: 'custom',
			generator: { kind: 'written-rhythm-dictation' },
			format: 'construct',
			perception: 'hear',
			production: 'play',
			difficulty,
			representations: ['piano-roll'],
			answerControls: ['written-rhythm-dictation'],
			promptRepresentation: 'audio'
		})),
		...(['easy', 'medium', 'hard'] as const).map((difficulty): QuestionTemplate => ({
			id: `preview-tapped-rhythm-dictation-${difficulty}`,
			topicId: 'custom',
			generator: { kind: 'tapped-rhythm-dictation' },
			format: 'construct',
			perception: 'hear',
			production: 'play',
			difficulty,
			representations: ['audio'],
			answerControls: ['tapped-rhythm-dictation'],
			promptRepresentation: 'audio',
			answerMode: 'tapped',
			timing: 'live'
		})),
		...(['easy', 'medium', 'hard'] as const).flatMap((difficulty) =>
			(['staff', 'piano-roll'] as const).flatMap((promptRepresentation) =>
				[false, true].map((promptAudio): QuestionTemplate => ({
					id: `preview-tapped-rhythm-dictation-${difficulty}-${promptRepresentation}-${promptAudio ? 'audio' : 'silent'}`,
					topicId: 'custom',
					generator: { kind: 'tapped-rhythm-dictation' },
					format: 'construct',
					perception: 'hear',
					production: 'play',
					difficulty,
					representations: [promptRepresentation],
					answerControls: ['tapped-rhythm-dictation'],
					promptRepresentation,
					promptAudio,
					answerMode: 'tapped',
					timing: 'live'
				}))
			)
		),
		...(['easy', 'medium', 'hard'] as const).map((difficulty): QuestionTemplate => ({
			id: `preview-tapped-rhythm-dictation-${difficulty}-memory`,
			topicId: 'custom',
			generator: { kind: 'tapped-rhythm-dictation' },
			format: 'construct',
			perception: 'hear',
			production: 'play',
			difficulty,
			representations: ['audio'],
			answerControls: ['tapped-rhythm-dictation'],
			promptRepresentation: 'audio',
			answerMode: 'tapped',
			timing: 'memory'
		})),
		...(['easy', 'medium', 'hard'] as const).flatMap((difficulty) =>
			(['staff', 'piano-roll'] as const).map((promptRepresentation): QuestionTemplate => ({
				id: `preview-tapped-rhythm-dictation-${difficulty}-${promptRepresentation}-audio-memory`,
				topicId: 'custom',
				generator: { kind: 'tapped-rhythm-dictation' },
				format: 'construct',
				perception: 'hear',
				production: 'play',
				difficulty,
				representations: [promptRepresentation],
				answerControls: ['tapped-rhythm-dictation'],
				promptRepresentation,
				promptAudio: true,
				answerMode: 'tapped',
				timing: 'memory'
			}))
		),
		...(['easy', 'medium', 'hard'] as const).flatMap((difficulty) =>
			[
				{ idSuffix: '4-4', constraints: undefined },
				{ idSuffix: '3-4', constraints: { timeSignature: { beats: 3, beatUnit: 4 as const } } },
				{ idSuffix: '2-4', constraints: { timeSignature: { beats: 2, beatUnit: 4 as const } } }
			].flatMap((example) => {
				const generator = {
					kind: 'long-rhythm-dictation' as const,
					...(example.constraints ? { constraints: example.constraints } : {})
				};
				return [
					{
						id: `preview-long-rhythm-dictation-${difficulty}-${example.idSuffix}`,
						topicId: 'custom',
						generator,
						format: 'construct',
						perception: 'hear',
						production: 'play',
						difficulty,
						representations: ['audio'],
						answerControls: ['long-rhythm-dictation'],
						promptRepresentation: 'audio',
						answerMode: 'tapped',
						timing: 'live'
					} satisfies QuestionTemplate,
					...[false, true].map((promptAudio): QuestionTemplate => ({
						id: `preview-long-rhythm-dictation-${difficulty}-${example.idSuffix}-staff-${promptAudio ? 'audio' : 'silent'}`,
						topicId: 'custom',
						generator,
						format: 'construct',
						perception: 'hear',
						production: 'play',
						difficulty,
						representations: ['staff'],
						answerControls: ['long-rhythm-dictation'],
						promptRepresentation: 'staff',
						promptAudio,
						answerMode: 'tapped',
						timing: 'live'
					})),
					{
						id: `preview-long-rhythm-dictation-${difficulty}-${example.idSuffix}-audio-memory`,
						topicId: 'custom',
						generator,
						format: 'construct',
						perception: 'hear',
						production: 'play',
						difficulty,
						representations: ['audio'],
						answerControls: ['long-rhythm-dictation'],
						promptRepresentation: 'audio',
						answerMode: 'tapped',
						timing: 'memory'
					} satisfies QuestionTemplate,
					...(['staff', 'piano-roll'] as const).map((promptRepresentation): QuestionTemplate => ({
						id: `preview-long-rhythm-dictation-${difficulty}-${example.idSuffix}-${promptRepresentation}-audio-memory`,
						topicId: 'custom',
						generator,
						format: 'construct',
						perception: 'hear',
						production: 'play',
						difficulty,
						representations: [promptRepresentation],
						answerControls: ['long-rhythm-dictation'],
						promptRepresentation,
						promptAudio: true,
						answerMode: 'tapped',
						timing: 'memory'
					}))
				];
			})
		)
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

<Card.Root data-testid="bench-generated-questions" data-expanded={expanded ? 'true' : 'false'}>
	<Card.Header class="flex flex-col gap-1 px-4 py-4">
		<h2 class="text-lg leading-snug font-semibold">
			{#if showToggle}
				<button
					type="button"
					class="flex min-w-0 items-center gap-2 rounded text-left"
					aria-expanded={expanded}
					data-testid="bench-generated-questions-toggle"
					onclick={onToggle}
				>
					<ChevronRight
						class={[
							'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200',
							expanded ? 'rotate-90' : ''
						]}
						aria-hidden="true"
					/>
					<span class="min-w-0 break-words">{m.bench_generated_questions_title()}</span>
				</button>
			{:else}
				{m.bench_generated_questions_title()}
			{/if}
		</h2>
		<Card.Description class="text-sm text-muted-foreground">
			{m.bench_generated_questions_description()}
		</Card.Description>
	</Card.Header>

	<div
		class={[
			'grid transition-[grid-template-rows] duration-200 ease-out',
			expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
		]}
		aria-hidden={!expanded}
		inert={!expanded}
	>
		<Card.Content class="flex flex-col gap-4 overflow-hidden px-4 pt-0 pb-4">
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

			<div class="flex flex-col divide-y" data-testid="generated-questions-preview">
				{#each questions as question (question.id)}
					<article
						class="flex flex-col gap-2 py-3 text-sm first:pt-0 last:pb-0"
						data-testid="generated-question-card"
						data-question-id={question.id}
						data-prompt-representation={question.promptRepresentation ?? ''}
						data-prompt-audio={question.promptAudio === undefined
							? ''
							: String(question.promptAudio)}
						data-timing={question.timing ?? ''}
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
							{#if question.timing}
								<dt class="text-muted-foreground">{m.preview_timing()}</dt>
								<dd data-testid="generated-question-timing">
									{question.timing === 'memory'
										? m.dictation_timing_memory()
										: m.dictation_timing_live()}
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
		</Card.Content>
	</div>
</Card.Root>
