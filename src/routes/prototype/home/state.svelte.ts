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
	everCompleted = $state<Record<string, boolean>>(
		Object.fromEntries(allTopics.map((topic) => [topic.id, topic.initialStatus === 'done']))
	);
	lastAction = $state('Aucune action simulée');

	pathTarget = $derived(getPathTarget(this.statuses));
	mixedQueue = $derived(getMixedQueue(this.statuses));
	hasDoneTutorial = $derived(this.mixedQueue.length > 0);
	primaryLabel = $derived.by(() => {
		if (!this.pathTarget) return 'Parcours terminé';
		return this.hasDoneTutorial ? 'Prochain tutoriel' : 'Commencer';
	});

	act(kind: string, detail: string) {
		this.lastAction = `${kind} · ${detail}`;
	}

	canMarkDone(topicId: string): boolean {
		return this.everCompleted[topicId] === true;
	}

	setTutorialStatus(topicId: string, status: Status) {
		const topic = getTopic(topicId);
		if (!topic) return;
		if (status === 'done' && !this.canMarkDone(topicId)) {
			this.lastAction = `Tutoriel « ${topic.title} » · Terminé indisponible avant une première complétion`;
			return;
		}
		this.statuses[topicId] = status;
		if (status === 'done') this.everCompleted[topicId] = true;
		this.lastAction = `Tutoriel « ${topic.title} » · ${statusLabels[status]}`;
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
			this.act('Prochain quiz', 'CTA masqué : aucun tutoriel terminé');
			return;
		}
		const queue = this.mixedQueue.map((topic) => topic.title).join(' → ');
		this.act(
			'Prochain quiz (SRS)',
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
		this.everCompleted = Object.fromEntries(
			allTopics.map((topic) => [topic.id, topic.initialStatus === 'done'])
		);
		this.lastAction = 'Scaffold · état initial restauré';
	}

	clearAllDone() {
		const next: Record<string, Status> = {};
		const neverDone: Record<string, boolean> = {};
		for (const topic of allTopics) {
			next[topic.id] = 'not-started';
			neverDone[topic.id] = false;
		}
		this.statuses = next;
		this.everCompleted = neverDone;
		this.lastAction = 'Scaffold · aucun tutoriel terminé (état « Commencer »)';
	}

	completeCuratedPath() {
		const next: Record<string, Status> = { ...this.statuses };
		const ever: Record<string, boolean> = { ...this.everCompleted };
		for (const id of curatedPathIds) {
			next[id] = 'done';
			ever[id] = true;
		}
		this.statuses = next;
		this.everCompleted = ever;
		this.lastAction = 'Scaffold · parcours marqué terminé';
	}
}
