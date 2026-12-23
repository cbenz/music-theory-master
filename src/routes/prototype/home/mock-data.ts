// Throwaway UI prototype data. No persistence, no domain coupling.
// Question: should the home screen start with the linear guided path or the topic tree?

export type Status = 'not-started' | 'in-progress' | 'done';

export type Quiz = {
	questionCount: number;
	status: Status;
	bestScore?: string;
};

export type Topic = {
	id: string;
	sectionId: string;
	title: string;
	subtitle: string;
	stepsLabel: string;
	initialStatus: Status;
	quiz: Quiz;
	// Days until the next spaced review; negative means overdue.
	reviewDueDay: number;
	virtual?: boolean;
};

export type Section = {
	id: string;
	title: string;
	description: string;
	virtual?: boolean;
	topics: Topic[];
};

export const statusLabels: Record<Status, string> = {
	'not-started': 'À faire',
	'in-progress': 'En cours',
	done: 'Terminé'
};

export const sections: Section[] = [
	{
		id: 'sound',
		title: 'Son & acoustique',
		description: 'Physique du son, timbre et interférences.',
		topics: [
			{
				id: 'sound-properties',
				sectionId: 'sound',
				title: 'Propriétés du son',
				subtitle: 'Hauteur, intensité, durée',
				stepsLabel: '4 étapes',
				initialStatus: 'done',
				quiz: { questionCount: 6, status: 'done', bestScore: '5/6' },
				reviewDueDay: -2
			},
			{
				id: 'sound-timbre',
				sectionId: 'sound',
				title: 'Timbre',
				subtitle: 'Harmoniques et couleur d’un son',
				stepsLabel: '4 étapes',
				initialStatus: 'not-started',
				quiz: { questionCount: 5, status: 'not-started' },
				reviewDueDay: 2
			},
			{
				id: 'sound-interferences',
				sectionId: 'sound',
				title: 'Interférences',
				subtitle: 'Ondes qui s’additionnent ou s’annulent',
				stepsLabel: '3 étapes',
				initialStatus: 'not-started',
				quiz: { questionCount: 4, status: 'not-started' },
				reviewDueDay: 5
			}
		]
	},
	{
		id: 'notes',
		title: 'Notes',
		description: 'Nommer, lire et situer les notes.',
		topics: [
			{
				id: 'note-to-frequency',
				sectionId: 'notes',
				title: 'Fréquence vers note',
				subtitle: 'De l’hertz au nom de la note',
				stepsLabel: '5 étapes',
				initialStatus: 'in-progress',
				quiz: { questionCount: 6, status: 'not-started' },
				reviewDueDay: 0
			},
			{
				id: 'note-names',
				sectionId: 'notes',
				title: 'Nom des notes',
				subtitle: 'Dièses, bémols et enharmonie',
				stepsLabel: '4 étapes',
				initialStatus: 'done',
				quiz: { questionCount: 5, status: 'done', bestScore: '4/5' },
				reviewDueDay: 1
			},
			{
				id: 'note-length',
				sectionId: 'notes',
				title: 'Longueur des notes',
				subtitle: 'Durée, valeurs et silences',
				stepsLabel: '4 étapes',
				initialStatus: 'done',
				quiz: { questionCount: 4, status: 'in-progress' },
				reviewDueDay: 4
			},
			{
				id: 'note-world',
				sectionId: 'notes',
				title: 'Dans le monde',
				subtitle: 'Autres noms et systèmes de lecture',
				stepsLabel: '3 étapes',
				initialStatus: 'not-started',
				quiz: { questionCount: 4, status: 'not-started' },
				reviewDueDay: 6
			}
		]
	},
	{
		id: 'rhythm',
		title: 'Rythme & métrique',
		description: 'Pulsation, valeurs et organisation du temps.',
		topics: [
			{
				id: 'rhythm-pulse',
				sectionId: 'rhythm',
				title: 'Pulsation',
				subtitle: 'Battement, tempo et ressenti',
				stepsLabel: '4 étapes',
				initialStatus: 'not-started',
				quiz: { questionCount: 5, status: 'not-started' },
				reviewDueDay: 1
			},
			{
				id: 'rhythm-values',
				sectionId: 'rhythm',
				title: 'Valeurs rythmiques',
				subtitle: 'Noires, croches et silences',
				stepsLabel: '5 étapes',
				initialStatus: 'not-started',
				quiz: { questionCount: 6, status: 'not-started' },
				reviewDueDay: 3
			},
			{
				id: 'rhythm-meter',
				sectionId: 'rhythm',
				title: 'Mesure',
				subtitle: 'Temps forts et signatures',
				stepsLabel: '4 étapes',
				initialStatus: 'not-started',
				quiz: { questionCount: 5, status: 'not-started' },
				reviewDueDay: 7
			}
		]
	},
	{
		id: 'intervals',
		title: 'Intervalles',
		description: 'Distances entre deux notes, à l’oreille et sur les surfaces.',
		topics: [
			{
				id: 'interval-recognize',
				sectionId: 'intervals',
				title: 'Reconnaître les intervalles',
				subtitle: 'Écouter et nommer une distance',
				stepsLabel: '5 étapes',
				initialStatus: 'not-started',
				quiz: { questionCount: 6, status: 'not-started' },
				reviewDueDay: 2
			},
			{
				id: 'interval-quality',
				sectionId: 'intervals',
				title: 'Qualité des intervalles',
				subtitle: 'Majeur, mineur, juste, augmenté',
				stepsLabel: '4 étapes',
				initialStatus: 'not-started',
				quiz: { questionCount: 5, status: 'not-started' },
				reviewDueDay: 8
			}
		]
	},
	{
		id: 'representations',
		title: 'Représentations',
		description: 'Collections transverses : chaque leçon renvoie au tutoriel qui la porte.',
		virtual: true,
		topics: [
			{
				id: 'rep-sheet',
				sectionId: 'representations',
				title: 'Partition',
				subtitle: 'Lire et écrire sur la portée',
				stepsLabel: 'Leçons alternées',
				initialStatus: 'in-progress',
				quiz: { questionCount: 4, status: 'not-started' },
				reviewDueDay: 3,
				virtual: true
			},
			{
				id: 'rep-keyboard',
				sectionId: 'representations',
				title: 'Clavier de piano',
				subtitle: 'Lire et manipuler les notes au clavier',
				stepsLabel: 'Leçons alternées',
				initialStatus: 'not-started',
				quiz: { questionCount: 4, status: 'not-started' },
				reviewDueDay: 5,
				virtual: true
			},
			{
				id: 'rep-grid',
				sectionId: 'representations',
				title: 'Grille de notes',
				subtitle: 'Pitch et durée sur une grille',
				stepsLabel: 'Leçons alternées',
				initialStatus: 'not-started',
				quiz: { questionCount: 4, status: 'not-started' },
				reviewDueDay: 6,
				virtual: true
			}
		]
	}
];

export const allTopics: Topic[] = sections.flatMap((section) => section.topics);
export const realTopics: Topic[] = allTopics.filter((topic) => !topic.virtual);

export function getTopic(id: string): Topic | undefined {
	return allTopics.find((topic) => topic.id === id);
}

export function getSection(id: string): Section | undefined {
	return sections.find((section) => section.id === id);
}

// Curated order interleaves sections by difficulty. Some done topics sit
// between unfinished ones so skipping can be judged.
export const curatedPathIds = [
	'sound-properties',
	'note-to-frequency',
	'note-names',
	'rhythm-pulse',
	'sound-timbre',
	'rhythm-values',
	'note-length',
	'note-world',
	'sound-interferences',
	'interval-recognize',
	'interval-quality',
	'rhythm-meter'
];

export const pathTopics: Topic[] = curatedPathIds
	.map((id) => getTopic(id))
	.filter((topic): topic is Topic => topic !== undefined);

export function initialStatuses(): Record<string, Status> {
	return Object.fromEntries(allTopics.map((topic) => [topic.id, topic.initialStatus]));
}

export function getPathTarget(statuses: Record<string, Status>): {
	topic: Topic;
	index: number;
} | null {
	const index = pathTopics.findIndex((topic) => statuses[topic.id] !== 'done');
	if (index === -1) return null;
	return { topic: pathTopics[index], index };
}

// All non-virtual Topics whose tutorial is done, mixed across sections and
// ordered by spaced-repetition due day (most overdue first).
export function getMixedQueue(statuses: Record<string, Status>): Topic[] {
	return realTopics
		.filter((topic) => statuses[topic.id] === 'done')
		.sort((a, b) => a.reviewDueDay - b.reviewDueDay || a.title.localeCompare(b.title, 'fr'));
}

export function dueLabel(day: number): string {
	if (day < 0) return `en retard de ${-day} j`;
	if (day === 0) return 'aujourd’hui';
	return `dans ${day} j`;
}

export function quizLabel(topic: Topic): string {
	if (topic.quiz.status === 'done') {
		return topic.quiz.bestScore ? `réussi · ${topic.quiz.bestScore}` : 'réussi';
	}
	if (topic.quiz.status === 'in-progress') return 'en cours';
	return 'non commencé';
}

export function progressSummary(statuses: Record<string, Status>): {
	done: number;
	inProgress: number;
	notStarted: number;
	total: number;
} {
	let done = 0;
	let inProgress = 0;
	let notStarted = 0;
	for (const topic of realTopics) {
		const status = statuses[topic.id];
		if (status === 'done') done += 1;
		else if (status === 'in-progress') inProgress += 1;
		else notStarted += 1;
	}
	return { done, inProgress, notStarted, total: realTopics.length };
}
