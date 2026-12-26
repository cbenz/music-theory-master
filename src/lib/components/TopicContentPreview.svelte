<script lang="ts">
	import { ArrowRight } from '@lucide/svelte';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		getAnswerControlDefinition,
		resolveTopicContent,
		type Question,
		type TopicContentModule
	} from '#lib/domain/index.ts';
	import {
		activityTitle,
		difficultyLabel,
		messageTextWith,
		questionText,
		questionTypeLabel,
		quizAnswerLabel,
		representationLabel,
		statementText,
		textBlockContent,
		topicTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let { module, seed = 0 }: { module: TopicContentModule; seed?: number } = $props();

	const topic = $derived(resolveTopicContent(module, { seed }));
	const activity = $derived(topic.activity);

	function sourceLabel(source: TopicContentModule['quiz']['kind']): string {
		return source === 'draft'
			? m.content_preview_source_draft()
			: m.content_preview_source_templates();
	}

	function expectedAnswerLabel(question: Question): string {
		return quizAnswerLabel(question.expectedAnswer.value);
	}

	function answerControlLabel(question: Question): string {
		if (!question.answerControl) return '';
		const definition = getAnswerControlDefinition(question.answerControl);
		return messageTextWith(definition.messageKey) ?? question.answerControl;
	}
</script>

<section class="flex flex-col gap-6" data-testid="topic-content-preview" data-topic-id={module.id}>
	<header class="flex flex-col gap-1">
		<h1 class="text-2xl font-semibold tracking-tight">{topicTitle(module)}</h1>
		<p class="text-sm text-muted-foreground">
			{activityTitle(module.activity)} · {module.id}
		</p>
	</header>

	<Card.Root
		data-testid="content-preview-quiz-config"
		data-quiz-length={module.quiz.length}
		data-quiz-difficulty={module.quiz.difficulty}
		data-quiz-source={module.quiz.kind}
	>
		<Card.Header class="gap-1">
			<Card.Title>{m.content_preview_quiz_config_title()}</Card.Title>
		</Card.Header>
		<Card.Content>
			<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
				<dt class="text-muted-foreground">{m.content_preview_quiz_length()}</dt>
				<dd class="font-medium" data-testid="content-preview-quiz-length">{module.quiz.length}</dd>
				<dt class="text-muted-foreground">{m.content_preview_quiz_difficulty()}</dt>
				<dd class="font-medium" data-testid="content-preview-quiz-difficulty">
					{difficultyLabel(module.quiz.difficulty)}
				</dd>
				<dt class="text-muted-foreground">{m.content_preview_quiz_source()}</dt>
				<dd class="font-medium" data-testid="content-preview-quiz-source">
					{sourceLabel(module.quiz.kind)}
				</dd>
				<dt class="text-muted-foreground">{m.content_preview_pool_size()}</dt>
				<dd class="font-medium" data-testid="content-preview-pool-size">
					{activity.pool.questions.length}
				</dd>
			</dl>
		</Card.Content>
	</Card.Root>

	<section class="flex flex-col gap-3" data-testid="content-preview-steps">
		<h2 class="text-lg font-semibold">{m.content_preview_steps_title()}</h2>
		<ol class="flex flex-col gap-3">
			{#each module.steps as step, index (step.id)}
				<li
					class="flex flex-col gap-2 rounded-lg border bg-card p-3 text-sm"
					data-testid="content-preview-step"
					data-step-id={step.id}
				>
					<div class="flex flex-wrap items-baseline justify-between gap-2">
						<span class="font-medium">{statementText(step.title) || step.id}</span>
						<span class="text-xs text-muted-foreground">
							{index + 1} · {module.steps.length}
						</span>
					</div>
					{#if step.body}
						<p class="text-muted-foreground">{statementText(step.body)}</p>
					{/if}
					{#if step.instruction}
						<p>{statementText(step.instruction)}</p>
					{/if}
					<div class="flex flex-wrap gap-1.5 text-xs">
						{#each step.representations as representation (representation)}
							<span class="rounded-full bg-muted px-2 py-0.5">
								{representationLabel(representation)}
							</span>
						{/each}
					</div>
					<div class="flex flex-col gap-1 text-xs">
						<span class="font-medium text-muted-foreground">
							{m.content_preview_step_blocks()}:
						</span>
						<ul class="flex flex-col gap-1">
							{#each step.blocks as block, blockIndex (blockIndex)}
								<li data-testid="content-preview-block" data-block-kind={block.kind}>
									<span class="font-mono">{block.kind}</span>
									{#if block.kind === 'text'}
										<span> · {textBlockContent(block)}</span>
									{/if}
								</li>
							{/each}
						</ul>
					</div>
					{#if step.checkpoint}
						<p class="text-xs" data-testid="content-preview-checkpoint">
							<span class="font-medium text-muted-foreground">
								{m.content_preview_step_checkpoint()}:
							</span>
							{#if step.checkpoint.action}
								{step.checkpoint.action.requiredNotes?.join(', ') ??
									step.checkpoint.action.minDistinctNotes ??
									step.checkpoint.action.minInteractions ??
									''}
							{/if}
							{#if step.checkpoint.question}
								<span data-testid="content-preview-checkpoint-question">
									{questionText(step.checkpoint.question)}
								</span>
							{/if}
						</p>
					{/if}
					{#if step.tutorialLink}
						<p class="text-xs" data-testid="content-preview-tutorial-link">
							<span class="font-medium text-muted-foreground">
								{m.content_preview_step_tutorial_link()}:
							</span>
							{statementText(step.tutorialLink)}
							<ArrowRight class="inline h-3.5 w-3.5" aria-hidden="true" />
							{step.tutorialLink.topicId}
						</p>
					{/if}
				</li>
			{/each}
		</ol>
	</section>

	<section class="flex flex-col gap-3" data-testid="content-preview-questions">
		<h2 class="text-lg font-semibold">{m.content_preview_questions_title()}</h2>
		<div class="flex flex-col gap-3">
			{#each activity.pool.questions as question (question.id)}
				<article
					class="flex flex-col gap-1.5 rounded-lg border bg-card p-3 text-sm"
					data-testid="content-preview-question"
					data-question-id={question.id}
				>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<span class="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
							{questionTypeLabel(question)}
						</span>
						{#if question.difficulty}
							<span class="text-xs text-muted-foreground">
								{difficultyLabel(question.difficulty)}
							</span>
						{/if}
					</div>
					<p class="font-medium">{questionText(question)}</p>
					<p class="text-xs text-muted-foreground">
						{question.representations
							.map((representation) => representationLabel(representation))
							.join(', ')}
						{#if question.answerControl}
							· {answerControlLabel(question)}
						{/if}
						· {expectedAnswerLabel(question)}
					</p>
				</article>
			{/each}
		</div>
	</section>
</section>
