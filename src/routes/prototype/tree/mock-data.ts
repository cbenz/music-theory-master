// Throwaway UI prototype data. No persistence, no domain coupling.
// Question: what should the new tree (Sections, mixed-activity Topics,
// virtual Representations collections) and Topic detail preview look like?

export type Layer = 'physical' | 'psychoacoustic' | 'cultural';

export type Status = 'not-started' | 'in-progress' | 'done';

export type ExploreEntry = {
	id: string;
	label: string;
	layers: Layer[];
};

export type PreviewItem = {
	id: string;
	label: string;
	layers: Layer[];
};

export type TopicNode = {
	kind: 'topic';
	id: string;
	title: string;
	description: string;
	status: Status;
	explore: ExploreEntry[];
	items: PreviewItem[];
	virtual?: boolean;
	alternation?: string;
};

export type SectionNode = {
	kind: 'section';
	id: string;
	title: string;
	virtual?: boolean;
	children: TreeNode[];
	explore: ExploreEntry[];
	sectionQuiz?: { id: string; label: string };
};

export type TreeNode = SectionNode | TopicNode;

export const layerOrder: Layer[] = ['physical', 'psychoacoustic', 'cultural'];

export const layerLabels: Record<Layer, string> = {
	physical: 'Physique',
	psychoacoustic: 'Psychoacoustique',
	cultural: 'Culturel'
};

export const statusLabels: Record<Status, string> = {
	'not-started': 'Jamais commencé',
	'in-progress': 'En cours',
	done: 'Terminé'
};

export function topicLayers(topic: TopicNode): Layer[] {
	const present = new Set<Layer>();
	for (const item of topic.items) {
		for (const layer of item.layers) present.add(layer);
	}
	return layerOrder.filter((layer) => present.has(layer));
}

export function filteredItems(topic: TopicNode, activeLayers: Layer[]): PreviewItem[] {
	if (activeLayers.length === 0) return topic.items;
	return topic.items.filter((item) => item.layers.some((layer) => activeLayers.includes(layer)));
}

export function toggleLayer(activeLayers: Layer[], layer: Layer): Layer[] {
	return activeLayers.includes(layer)
		? activeLayers.filter((entry) => entry !== layer)
		: [...activeLayers, layer];
}

export function statusDotClass(status: Status): string {
	if (status === 'done') return 'bg-emerald-600';
	if (status === 'in-progress') return 'bg-amber-500';
	return 'bg-muted-foreground/35';
}

export function statusBadgeClass(status: Status): string {
	if (status === 'done') return 'border-emerald-600/30 bg-emerald-50 text-emerald-800';
	if (status === 'in-progress') return 'border-amber-600/30 bg-amber-50 text-amber-800';
	return 'border-border bg-secondary text-secondary-foreground';
}

function collectSectionIds(nodes: TreeNode[], ids: string[]) {
	for (const node of nodes) {
		if (node.kind === 'section') {
			ids.push(node.id);
			collectSectionIds(node.children, ids);
		}
	}
}

export function allSectionIds(tree: TreeNode[]): string[] {
	const ids: string[] = [];
	collectSectionIds(tree, ids);
	return ids;
}

export function findTopicPath(
	tree: TreeNode[],
	topicId: string
): {
	topic: TopicNode;
	sectionTitles: string[];
	sectionIds: string[];
	sectionExplore: ExploreEntry[];
} | null {
	function walk(
		nodes: TreeNode[],
		sectionTitles: string[],
		sectionIds: string[],
		sectionExplore: ExploreEntry[]
	): {
		topic: TopicNode;
		sectionTitles: string[];
		sectionIds: string[];
		sectionExplore: ExploreEntry[];
	} | null {
		for (const node of nodes) {
			if (node.kind === 'section') {
				const found = walk(
					node.children,
					[...sectionTitles, node.title],
					[...sectionIds, node.id],
					[...sectionExplore, ...node.explore]
				);
				if (found) return found;
			} else if (node.id === topicId) {
				return { topic: node, sectionTitles, sectionIds, sectionExplore };
			}
		}
		return null;
	}
	return walk(tree, [], [], []);
}

export const tree: TreeNode[] = [
	{
		kind: 'section',
		id: 'sound-acoustics',
		title: 'Son & acoustique',
		explore: [
			{ id: 'explore-sound-lab', label: 'Labo sonore', layers: ['physical', 'psychoacoustic'] }
		],
		sectionQuiz: { id: 'quiz-sound-acoustics', label: 'Quiz de section' },
		children: [
			{
				kind: 'topic',
				id: 'sound-properties',
				title: 'Propriétés du son',
				description: 'Ce qu’est un son et comment il se décrit.',
				status: 'done',
				explore: [
					{
						id: 'explore-frequency-slider',
						label: 'Curseur de fréquence',
						layers: ['physical', 'psychoacoustic']
					}
				],
				items: [
					{
						id: 'sound-properties-1',
						label: 'Onde et vibration',
						layers: ['physical']
					},
					{
						id: 'sound-properties-2',
						label: 'Hauteur, intensité, timbre',
						layers: ['psychoacoustic']
					},
					{
						id: 'sound-properties-3',
						label: 'Mots du son',
						layers: ['cultural']
					},
					{
						id: 'sound-properties-4',
						label: 'Établir une fréquence',
						layers: ['physical', 'psychoacoustic']
					}
				]
			},
			{
				kind: 'topic',
				id: 'timbre',
				title: 'Timbre',
				description: 'Reconnaître la couleur d’un instrument.',
				status: 'in-progress',
				explore: [
					{
						id: 'explore-harmonic-mixer',
						label: 'Mélangeur d’harmoniques',
						layers: ['physical', 'psychoacoustic']
					},
					{
						id: 'explore-live-spectrum',
						label: 'Spectre en temps réel',
						layers: ['physical']
					}
				],
				items: [
					{
						id: 'timbre-1',
						label: 'Harmoniques d’une corde',
						layers: ['physical']
					},
					{
						id: 'timbre-2',
						label: 'Reconnaître une famille d’instruments',
						layers: ['psychoacoustic', 'cultural']
					},
					{
						id: 'timbre-3',
						label: 'Attaque et enveloppe',
						layers: ['physical', 'psychoacoustic']
					}
				]
			},
			{
				kind: 'topic',
				id: 'interference',
				title: 'Interférences',
				description: 'Quand deux ondes se rencontrent.',
				status: 'not-started',
				explore: [],
				items: [
					{
						id: 'interference-1',
						label: 'Deux ondes qui s’additionnent',
						layers: ['physical']
					},
					{
						id: 'interference-2',
						label: 'Battements',
						layers: ['physical', 'psychoacoustic']
					},
					{
						id: 'interference-3',
						label: 'Accord juste et tempéré',
						layers: ['psychoacoustic', 'cultural']
					}
				]
			}
		]
	},
	{
		kind: 'section',
		id: 'notes',
		title: 'Notes',
		explore: [
			{
				id: 'explore-frequency-table',
				label: 'Table des fréquences',
				layers: ['physical', 'cultural']
			},
			{
				id: 'explore-scale-table',
				label: 'Table des gammes',
				layers: ['psychoacoustic', 'cultural']
			}
		],
		sectionQuiz: { id: 'quiz-notes', label: 'Quiz de section' },
		children: [
			{
				kind: 'topic',
				id: 'frequency-to-note',
				title: 'Fréquence vers note',
				description: 'Passer d’une fréquence à une note nommée.',
				status: 'in-progress',
				explore: [
					{
						id: 'explore-frequency-keyboard',
						label: 'Clavier de fréquences',
						layers: ['psychoacoustic', 'cultural']
					}
				],
				items: [
					{
						id: 'frequency-note-1',
						label: 'Fréquence pure et hauteur',
						layers: ['physical', 'psychoacoustic']
					},
					{
						id: 'frequency-note-2',
						label: 'Repère du la 440',
						layers: ['cultural']
					},
					{
						id: 'frequency-note-3',
						label: 'Lire une fréquence sur le clavier',
						layers: ['psychoacoustic']
					},
					{
						id: 'frequency-note-4',
						label: 'Demi-tons égaux',
						layers: ['physical']
					}
				]
			},
			{
				kind: 'topic',
				id: 'note-names',
				title: 'Nom des notes',
				description: 'Nommer les notes dans la pratique occidentale.',
				status: 'done',
				explore: [],
				items: [
					{
						id: 'note-names-1',
						label: 'Nommer une note sur la portée',
						layers: ['psychoacoustic', 'cultural']
					},
					{
						id: 'note-names-2',
						label: 'Alphabet musical et altérations',
						layers: ['cultural']
					},
					{
						id: 'note-names-3',
						label: 'Lire et écrire une note',
						layers: ['psychoacoustic', 'cultural']
					}
				]
			},
			{
				kind: 'topic',
				id: 'note-length',
				title: 'Longueur des notes',
				description: 'Lire et manipuler la durée d’une note.',
				status: 'not-started',
				explore: [
					{
						id: 'explore-rhythm-grid',
						label: 'Grille rythmique',
						layers: ['psychoacoustic']
					}
				],
				items: [
					{
						id: 'note-length-1',
						label: 'Durée d’une note',
						layers: ['psychoacoustic']
					},
					{
						id: 'note-length-2',
						label: 'Valeurs rythmiques sur la grille',
						layers: ['psychoacoustic', 'cultural']
					},
					{
						id: 'note-length-3',
						label: 'Manipuler une durée',
						layers: ['psychoacoustic']
					}
				]
			},
			{
				kind: 'topic',
				id: 'notes-world',
				title: 'Dans le monde',
				description: 'D’autres façons de nommer les hauteurs.',
				status: 'not-started',
				explore: [],
				items: [
					{
						id: 'notes-world-1',
						label: 'Systèmes de noms',
						layers: ['cultural']
					},
					{
						id: 'notes-world-2',
						label: 'Gammes non occidentales',
						layers: ['cultural', 'psychoacoustic']
					},
					{
						id: 'notes-world-3',
						label: 'Hauteurs de référence',
						layers: ['cultural']
					}
				]
			}
		]
	},
	{
		kind: 'section',
		id: 'rhythm-meter',
		title: 'Rythme & métrique',
		explore: [{ id: 'explore-metronome', label: 'Métronome visuel', layers: ['psychoacoustic'] }],
		sectionQuiz: { id: 'quiz-rhythm-meter', label: 'Quiz de section' },
		children: [
			{
				kind: 'topic',
				id: 'pulse',
				title: 'Pulsation',
				description: 'Sentir et tenir la pulsation.',
				status: 'done',
				explore: [],
				items: [
					{
						id: 'pulse-1',
						label: 'Sentir le tempo',
						layers: ['psychoacoustic']
					},
					{
						id: 'pulse-2',
						label: 'Taper la pulsation',
						layers: ['psychoacoustic']
					}
				]
			},
			{
				kind: 'topic',
				id: 'rhythmic-values',
				title: 'Valeurs rythmiques',
				description: 'Noires, blanches et croches sur la grille.',
				status: 'in-progress',
				explore: [],
				items: [
					{
						id: 'rhythmic-values-1',
						label: 'Noire, blanche, croche',
						layers: ['psychoacoustic', 'cultural']
					},
					{
						id: 'rhythmic-values-2',
						label: 'Allonger une valeur sur la grille',
						layers: ['psychoacoustic']
					}
				]
			},
			{
				kind: 'section',
				id: 'meter',
				title: 'Mesure',
				explore: [
					{
						id: 'explore-meter-lab',
						label: 'Atelier de mesures',
						layers: ['psychoacoustic', 'cultural']
					}
				],
				sectionQuiz: { id: 'quiz-meter', label: 'Quiz de section' },
				children: [
					{
						kind: 'topic',
						id: 'time-signature',
						title: 'Signature rythmique',
						description: 'Comprendre ce qu’indique une mesure.',
						status: 'not-started',
						explore: [],
						items: [
							{
								id: 'time-signature-1',
								label: 'Compter les temps',
								layers: ['psychoacoustic']
							},
							{
								id: 'time-signature-2',
								label: 'Lire une mesure',
								layers: ['psychoacoustic', 'cultural']
							}
						]
					},
					{
						kind: 'topic',
						id: 'accents',
						title: 'Accents',
						description: 'Repérer les temps forts d’une mesure.',
						status: 'not-started',
						explore: [],
						items: [
							{
								id: 'accents-1',
								label: 'Accentuer un temps',
								layers: ['psychoacoustic']
							},
							{
								id: 'accents-2',
								label: 'Mesures simples et composées',
								layers: ['cultural']
							}
						]
					}
				]
			}
		]
	},
	{
		kind: 'section',
		id: 'intervals',
		title: 'Intervalles',
		explore: [
			{
				id: 'explore-interval-builder',
				label: 'Explorateur d’intervalles',
				layers: ['psychoacoustic', 'cultural']
			}
		],
		sectionQuiz: { id: 'quiz-intervals', label: 'Quiz de section' },
		children: [
			{
				kind: 'topic',
				id: 'tones-semtones',
				title: 'Demi-tons et tons',
				description: 'Mesurer les écarts entre deux notes.',
				status: 'done',
				explore: [],
				items: [
					{
						id: 'tones-semtones-1',
						label: 'Mesurer un demi-ton',
						layers: ['physical', 'psychoacoustic']
					},
					{
						id: 'tones-semtones-2',
						label: 'Écarts dans la gamme',
						layers: ['psychoacoustic']
					}
				]
			},
			{
				kind: 'topic',
				id: 'interval-names',
				title: 'Nom des intervalles',
				description: 'Nommer les écarts entre les hauteurs.',
				status: 'in-progress',
				explore: [],
				items: [
					{
						id: 'interval-names-1',
						label: 'Tierce, quinte, octave',
						layers: ['cultural', 'psychoacoustic']
					},
					{
						id: 'interval-names-2',
						label: 'Reconnaître à l’oreille',
						layers: ['psychoacoustic']
					}
				]
			},
			{
				kind: 'topic',
				id: 'interval-ear',
				title: 'Intervalles à l’oreille',
				description: 'Reconnaître les intervalles à l’écoute.',
				status: 'not-started',
				explore: [
					{
						id: 'explore-ear-trainer',
						label: 'Entraîneur d’écoute',
						layers: ['psychoacoustic']
					}
				],
				items: [
					{
						id: 'interval-ear-1',
						label: 'Comparer deux intervalles',
						layers: ['psychoacoustic']
					},
					{
						id: 'interval-ear-2',
						label: 'Chanter un intervalle',
						layers: ['psychoacoustic', 'cultural']
					}
				]
			}
		]
	},
	{
		kind: 'section',
		id: 'representations',
		title: 'Représentations',
		virtual: true,
		explore: [],
		sectionQuiz: { id: 'quiz-representations', label: 'Quiz de section' },
		children: [
			{
				kind: 'topic',
				id: 'rep-sheet-music',
				title: 'Sheet music',
				description: 'Lecture et écriture sur portée.',
				status: 'in-progress',
				virtual: true,
				alternation: 'Lecture ↔ écriture',
				explore: [],
				items: [
					{
						id: 'sheet-1',
						label: 'Lire une note sur la portée',
						layers: ['psychoacoustic', 'cultural']
					},
					{
						id: 'sheet-2',
						label: 'Écrire une note',
						layers: ['psychoacoustic', 'cultural']
					},
					{
						id: 'sheet-3',
						label: 'Lire une mesure',
						layers: ['psychoacoustic']
					},
					{
						id: 'sheet-4',
						label: 'Écrire une levée',
						layers: ['psychoacoustic', 'cultural']
					}
				]
			},
			{
				kind: 'topic',
				id: 'rep-piano-keyboard',
				title: 'Piano keyboard',
				description: 'Lecture et manipulation sur le clavier.',
				status: 'done',
				virtual: true,
				alternation: 'Lecture ↔ manipulation',
				explore: [],
				items: [
					{
						id: 'keyboard-1',
						label: 'Repérer le do central',
						layers: ['psychoacoustic', 'cultural']
					},
					{
						id: 'keyboard-2',
						label: 'Jouer une gamme',
						layers: ['psychoacoustic']
					},
					{
						id: 'keyboard-3',
						label: 'Lire une touche',
						layers: ['psychoacoustic', 'cultural']
					},
					{
						id: 'keyboard-4',
						label: 'Manipuler une hauteur',
						layers: ['psychoacoustic']
					}
				]
			},
			{
				kind: 'topic',
				id: 'rep-note-grid',
				title: 'Note grid',
				description: 'Lecture et manipulation sur la grille.',
				status: 'not-started',
				virtual: true,
				alternation: 'Lecture ↔ manipulation',
				explore: [],
				items: [
					{
						id: 'note-grid-1',
						label: 'Lire une hauteur sur la grille',
						layers: ['psychoacoustic']
					},
					{
						id: 'note-grid-2',
						label: 'Allonger une durée',
						layers: ['psychoacoustic', 'cultural']
					},
					{
						id: 'note-grid-3',
						label: 'Déplacer une note',
						layers: ['psychoacoustic']
					}
				]
			}
		]
	}
];

// Sensible mixed initial state: some branches open, the nested section and
// the intervals collapsed, the Representations branch open.
export const initialExpanded: Record<string, boolean> = {
	'sound-acoustics': true,
	notes: true,
	'rhythm-meter': true,
	meter: false,
	intervals: false,
	representations: true
};

export const initialTopicId = 'frequency-to-note';
