import {
	allTopics,
	curatedPathIds,
	getMixedQueue,
	getPathTarget,
	getSection,
	getTopic,
	initialStatuses,
	pathTopics,
	quizLabel,
	statusLabels,
	type Status,
	type Topic
} from './mock-data.ts';

export class PrototypeState {
	statuses = $state<Record<string, Status>>(initialStatuses());
	lastAction = $state('Aucune action simulée');

	pathTarget = $derived(getPathTarget(this.statuses));
	mixedQueue = $derived(getMixedQueue(this.statuses));
	hasDoneTutorial = $derived(this.mixedQueue.length > 0);
	primaryLabel = $derived.by(() => {
		if (!this.pathTarget) return 'Parcours terminé';
		return this.hasDoneTutorial ? 'Continuer' : 'Commencer';
	});

	act(kind: string, detail: string) {
		this.lastAction = `${kind} · ${detail}`;
	}

	toggleTutorial(topicId: string) {
		const topic = getTopic(topicId);
		if (!topic) return;
		const next: Status = this.statuses[topicId] === 'done' ? 'not-started' : 'done';
		this.statuses[topicId] = next;
		this.lastAction = `Tutoriel « ${topic.title} » · ${statusLabels[next]}`;
	}

	startPrimary() {
		const target = this.pathTarget;
		if (!target) {
			this.act('Parcours terminé', 'tous les tutoriels du parcours sont terminés');
			return;
		}
		const section = getSection(target.topic.sectionId);
		this.act(
			'CTA principal',
			`ouvrir le tutoriel « ${target.topic.title} » (${section?.title ?? 'section inconnue'}, position ${target.index + 1}/${pathTopics.length})`
		);
	}

	viewPath() {
		this.act('Lien secondaire', 'Voir le parcours complet');
	}

	startMixedQuiz() {
		if (this.mixedQueue.length === 0) {
			this.act('Quiz mixte', 'CTA masqué : aucun tutoriel terminé');
			return;
		}
		const queue = this.mixedQueue.map((topic) => topic.title).join(' → ');
		this.act(
			'Quiz mixte SRS',
			`file de ${this.mixedQueue.length} sujets mélangés, du plus en retard au plus récent : ${queue}`
		);
	}

	startSoundSuggestion() {
		this.act('Suggestion son', 'ouvrir « Propriétés du son » (Son & acoustique)');
	}

	startNotesDirect() {
		const notesTopic = pathTopics.find(
			(topic) => topic.sectionId === 'notes' && this.statuses[topic.id] !== 'done'
		);
		if (!notesTopic) {
			this.act('Départ direct Notes', 'aucun tutoriel Notes restant à faire');
			return;
		}
		this.act('Départ direct Notes', `ouvrir le tutoriel « ${notesTopic.title} » (Notes)`);
	}

	openTopic(topic: Topic) {
		this.act('Ouvrir le sujet', topic.title);
	}

	startTutorial(topic: Topic) {
		this.act('Tutoriel', `${topic.title} · ${topic.stepsLabel}`);
	}

	startTopicQuiz(topic: Topic) {
		this.act(
			'Quiz du sujet',
			`${topic.title} · ${topic.quiz.questionCount} questions · ${quizLabel(topic)}`
		);
	}

	restoreInitial() {
		this.statuses = initialStatuses();
		this.lastAction = 'Scaffold · état initial restauré';
	}

	clearAllDone() {
		const next: Record<string, Status> = {};
		for (const topic of allTopics) next[topic.id] = 'not-started';
		this.statuses = next;
		this.lastAction = 'Scaffold · aucun tutoriel terminé (état « Commencer »)';
	}

	completeCuratedPath() {
		const next: Record<string, Status> = { ...this.statuses };
		for (const id of curatedPathIds) next[id] = 'done';
		this.statuses = next;
		this.lastAction = 'Scaffold · parcours marqué terminé';
	}
}
