<script lang="ts">
	import {
		formatFrequency,
		MINI_QUIZ,
		noteLabel,
		type TutorialPrototypeState
	} from './prototype-state.svelte';
	import type { VariantKey } from './variants';

	let { state, variant }: { state: TutorialPrototypeState; variant: VariantKey } = $props();

	const note = $derived(state.selectedNoteData);
	const gate = $derived(
		state.step === 1
			? `${state.step1Skipped ? 'passée' : state.step1Gate ? 'ouverte' : 'fermée'} (C ${state.hasPlayedC ? '✓' : '✗'}, ${state.playedCount}/2 notes)`
			: state.step === 2
				? `${state.quizSkipped ? 'passée (skip)' : state.quizGate ? 'réussie' : 'fermée'}${state.quizLocked ? ' · verrouillée' : ''}`
				: state.finished
					? 'terminée'
					: 'dernière étape'
	);
	const quiz = $derived(
		MINI_QUIZ.map((question) => {
			const answer = state.quizAnswers[question.id] ?? '∅';
			const verdict = state.isCorrect(question);
			const mark = verdict === undefined ? '—' : verdict ? '✓' : '✗';
			return `${question.id} ${answer} ${mark}`;
		}).join(' · ')
	);
	const next = $derived(state.finished ? 'terminé' : state.nextEnabled ? 'activé' : 'désactivé');
</script>

<div
	class="mb-5 rounded-lg border border-dashed border-foreground/25 bg-background/85 px-3 py-2 font-mono text-[11px] leading-relaxed text-foreground/80"
	data-testid="prototype-state"
>
	<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
		<span
			class="rounded bg-foreground px-1.5 py-0.5 font-sans text-[10px] font-semibold tracking-wider text-background uppercase"
		>
			Proto {variant}
		</span>
		<span><span class="font-sans font-semibold">étape</span> {state.step}/3</span>
		<span>
			<span class="font-sans font-semibold">note</span>
			{noteLabel(note)}
			{formatFrequency(note.frequency)}
		</span>
		<span>
			<span class="font-sans font-semibold">jouées</span>
			{state.playedNotes.length ? state.playedNotes.join(', ') : '∅'}
		</span>
		<span><span class="font-sans font-semibold">verrou</span> {gate}</span>
		<span><span class="font-sans font-semibold">quiz</span> {quiz}</span>
		<span><span class="font-sans font-semibold">suivant</span> {next}</span>
		<span>
			<span class="font-sans font-semibold">aide</span>
			{state.helpOpen ? 'ouverte' : 'fermée'}
		</span>
		<span>
			<span class="font-sans font-semibold">terminé</span>
			{state.finished ? 'oui' : 'non'}
		</span>
		<span>
			<span class="font-sans font-semibold">clavier</span>
			{state.representationLessonCompleted ? 'terminé' : 'à faire'}
		</span>
		<button
			type="button"
			class="rounded border border-foreground/25 px-1.5 py-0.5 font-sans text-[10px] hover:bg-accent"
			onclick={() => state.toggleRepresentationLesson()}
			data-testid="toggle-representation-lesson"
		>
			{state.representationLessonCompleted
				? 'Rendre l’aide requise'
				: 'Marquer la leçon clavier terminée'}
		</button>
	</div>
</div>
