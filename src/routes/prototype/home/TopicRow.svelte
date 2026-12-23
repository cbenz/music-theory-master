<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { getSection, quizLabel, statusLabels, type Status, type Topic } from './mock-data.ts';
	import type { PrototypeState } from './state.svelte.ts';
	import StatusDot from './StatusDot.svelte';
	import PopoverAction from './PopoverAction.svelte';

	let {
		topic,
		status,
		state,
		position,
		sectionTitle,
		next = false
	}: {
		topic: Topic;
		status: Status;
		state: PrototypeState;
		position?: number;
		sectionTitle?: string;
		next?: boolean;
	} = $props();

	const resolvedSectionTitle = $derived(sectionTitle ?? getSection(topic.sectionId)?.title ?? '');
</script>

<li
	class={[
		'rounded-lg border px-3 py-2.5 transition-colors',
		next ? 'border-primary/25 bg-accent/50' : 'border-transparent hover:bg-muted/60'
	]}
>
	<div class="flex items-start gap-2">
		{#if position !== undefined}
			<span
				class="w-6 shrink-0 pt-0.5 text-right font-mono text-xs text-muted-foreground tabular-nums"
			>
				{position}.
			</span>
		{/if}
		<div class="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
			<div class="min-w-0 flex-1">
				<div class="flex flex-wrap items-center gap-2">
					<a
						href={`#topic-${topic.id}`}
						class="text-sm font-medium break-words text-foreground underline-offset-4 hover:underline"
						onclick={(event) => {
							event.preventDefault();
							state.openTopic(topic);
						}}
					>
						{topic.title}
					</a>
					<StatusDot {status} />
					{#if next}
						<span
							class="rounded-full bg-primary px-2 py-0.5 text-[0.65rem] font-semibold text-primary-foreground"
						>
							Prochain
						</span>
					{/if}
				</div>
				<p class="mt-0.5 text-xs text-muted-foreground">
					{#if resolvedSectionTitle}{resolvedSectionTitle} ·
					{/if}{topic.subtitle}
				</p>
			</div>
			<div class="flex flex-wrap items-center gap-1.5">
				<PopoverAction
					class="h-7 px-2.5 text-xs"
					title="Tutoriel"
					description={`Parcourir « ${topic.title} » : ${topic.stepsLabel}, statut ${statusLabels[status].toLowerCase()}.`}
					onclick={() => state.startTutorial(topic)}
				>
					Tutoriel
				</PopoverAction>
				<PopoverAction
					class="h-7 px-2.5 text-xs"
					title="Quiz du sujet"
					description={`Série ciblée sur « ${topic.title} » · ${topic.quiz.questionCount} questions · ${quizLabel(topic)}. Distinct du quiz mixte.`}
					onclick={() => state.startTopicQuiz(topic)}
				>
					Quiz
				</PopoverAction>
				<Button
					variant="outline"
					size="sm"
					class="h-7 px-2.5 text-xs"
					aria-label={status === 'done'
						? `Repasser le tutoriel « ${topic.title} » à faire`
						: `Marquer le tutoriel « ${topic.title} » terminé`}
					title={status === 'done'
						? 'Cliquer pour repasser ce tutoriel à faire'
						: 'Cliquer pour marquer ce tutoriel terminé'}
					onclick={() => state.toggleTutorial(topic.id)}
				>
					{status === 'done' ? 'À refaire' : 'Marquer fait'}
				</Button>
			</div>
		</div>
	</div>
</li>
