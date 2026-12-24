import type { MixedActivity, V2ContentCatalog, V2Question, V2Topic } from './v2';

const NOTE_NAMES_POOL: V2Question[] = [
	{
		id: 'note-names-mini-q1',
		topicId: 'note-names',
		layer: 'cultural',
		tradition: 'western-common-practice',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: {
			messageKey: 'v2_pilot_q1',
			payload: {
				options: [
					{ id: 'D', text: 'D' },
					{ id: 'E', text: 'E' },
					{ id: 'F', text: 'F' }
				]
			}
		},
		expectedAnswer: { type: 'choice', value: 'D' },
		representations: ['keyboard', 'grid'],
		hint: { messageKey: 'v2_pilot_q1_hint' }
	},
	{
		id: 'note-names-mini-q2',
		topicId: 'note-names',
		layer: 'cultural',
		tradition: 'western-common-practice',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: {
			messageKey: 'v2_pilot_q2',
			payload: {
				options: [
					{ id: 'A', text: 'A' },
					{ id: 'B', text: 'B' },
					{ id: 'G', text: 'G' }
				]
			}
		},
		expectedAnswer: { type: 'choice', value: 'B' },
		representations: ['keyboard', 'grid'],
		hint: { messageKey: 'v2_pilot_q2_hint' }
	},
	{
		id: 'note-names-pool-q3',
		topicId: 'note-names',
		layer: 'cultural',
		tradition: 'western-common-practice',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: {
			messageKey: 'v2_pilot_q3',
			payload: {
				options: [
					{ id: 'F', text: 'F' },
					{ id: 'G', text: 'G' },
					{ id: 'D', text: 'D' }
				]
			}
		},
		expectedAnswer: { type: 'choice', value: 'F' },
		representations: ['keyboard', 'grid'],
		hint: { messageKey: 'v2_pilot_q3_hint' }
	},
	{
		id: 'note-names-pool-q4',
		topicId: 'note-names',
		layer: 'cultural',
		tradition: 'western-common-practice',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: {
			messageKey: 'v2_pilot_q4',
			payload: {
				options: [
					{ id: 'A', text: 'A' },
					{ id: 'C', text: 'C' },
					{ id: 'D', text: 'D' }
				]
			}
		},
		expectedAnswer: { type: 'choice', value: 'C' },
		representations: ['keyboard', 'grid'],
		hint: { messageKey: 'v2_pilot_q4_hint' }
	}
];

const NOTE_NAMES_ACTIVITY: MixedActivity = {
	id: 'activity-note-names',
	topicId: 'note-names',
	titleKey: 'v2_pilot_activity_title',
	descriptionKey: 'v2_pilot_activity_description',
	layer: 'cultural',
	tradition: 'western-common-practice',
	requiresNotation: false,
	tutorial: {
		steps: [
			{
				id: 'note-names-explore',
				title: { messageKey: 'v2_pilot_step_1_title' },
				body: { messageKey: 'v2_pilot_step_1_body' },
				instruction: { messageKey: 'v2_pilot_step_1_instruction' },
				blocks: [
					{
						kind: 'note-playground',
						octave: 4,
						notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']
					}
				],
				representations: ['keyboard', 'grid'],
				representationLessons: [
					{ representation: 'keyboard', mode: 'manipulate' },
					{ representation: 'grid', mode: 'manipulate' }
				],
				manipulationGate: { requiredNotes: ['C4'], minDistinctNotes: 2 },
				miniQuiz: {
					questionIds: ['note-names-mini-q1', 'note-names-mini-q2'],
					allowSkip: true
				}
			},
			{
				id: 'note-names-play',
				title: { messageKey: 'v2_pilot_step_2_title' },
				body: { messageKey: 'v2_pilot_step_2_body' },
				instruction: { messageKey: 'v2_pilot_step_2_instruction' },
				blocks: [
					{
						kind: 'note-playground',
						octave: 4,
						notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']
					}
				],
				representations: ['keyboard', 'grid'],
				representationLessons: [
					{ representation: 'keyboard', mode: 'manipulate' },
					{ representation: 'grid', mode: 'manipulate' }
				]
			}
		]
	},
	pool: { questions: NOTE_NAMES_POOL }
};

const NOTE_NAMES_TOPIC: V2Topic = {
	id: 'note-names',
	parentId: 'notes',
	title: 'Note names',
	titleKey: 'topic_note_names',
	activity: NOTE_NAMES_ACTIVITY
};

export const contentCatalogV2: V2ContentCatalog = {
	sections: [
		{
			id: 'notes',
			title: 'Notes',
			titleKey: 'v2_section_notes'
		}
	],
	topics: [NOTE_NAMES_TOPIC]
};
