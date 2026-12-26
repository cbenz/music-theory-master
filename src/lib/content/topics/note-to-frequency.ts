import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'note-to-frequency',
	parentId: 'notes',
	title: 'From note to frequency',
	titleKey: 'topic_note_to_frequency',
	draft: true,
	activity: {
		id: 'activity-note-to-frequency',
		titleKey: 'activity_note_to_frequency_title',
		descriptionKey: 'activity_note_to_frequency_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'note-to-frequency-explore',
			title: {
				messageKey: 'notes_note_to_frequency_step_explore_title'
			},
			body: {
				messageKey: 'notes_note_to_frequency_step_explore_body'
			},
			instruction: {
				messageKey: 'notes_note_to_frequency_step_explore_instruction'
			},
			blocks: [
				{
					kind: 'note-frequency-buttons',
					notes: ['A3', 'C4', 'D4', 'E4', 'G4', 'A4', 'B4', 'C5'],
					initialNoteId: 'A4',
					showHz: true
				}
			],
			representations: ['keyboard', 'grid', 'audio']
		},
		{
			id: 'note-to-frequency-quiz',
			title: {
				messageKey: 'notes_note_to_frequency_step_quiz_title'
			},
			body: {
				messageKey: 'notes_note_to_frequency_step_quiz_body'
			},
			instruction: {
				messageKey: 'notes_note_to_frequency_step_quiz_instruction'
			},
			blocks: [
				{
					kind: 'note-frequency-buttons',
					notes: ['A3', 'C4', 'D4', 'E4', 'G4', 'A4', 'B4', 'C5'],
					initialNoteId: 'A4',
					showHz: true
				}
			],
			representations: ['keyboard', 'audio'],
			checkpoint: {
				question: {
					id: 'note-to-frequency-quiz-checkpoint',
					topicId: 'note-to-frequency',
					layer: 'psychoacoustic',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'notes_note_to_frequency_prompt'
					},
					expectedAnswer: {
						type: 'choice',
						value: '440'
					},
					representations: ['keyboard', 'grid', 'audio'],
					hint: {
						messageKey: 'notes_note_to_frequency_hint'
					},
					parameters: {
						kind: 'choice',
						promptNotes: ['A4'],
						noteId: 'A4',
						options: [
							{
								id: '440',
								text: '440 Hz',
								messageKey: 'content_opt_440_hz_d0066ab9'
							},
							{
								id: '220',
								text: '220 Hz',
								messageKey: 'content_opt_220_hz_e808f8f5'
							},
							{
								id: '880',
								text: '880 Hz',
								messageKey: 'content_opt_880_hz_49687687'
							}
						]
					}
				}
			}
		}
	],
	quiz: {
		length: 4,
		difficulty: 'medium',
		kind: 'draft',
		questions: [
			{
				id: 'note-to-frequency-A4',
				topicId: 'note-to-frequency',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_note_to_frequency_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: '440'
				},
				representations: ['keyboard', 'grid', 'audio'],
				hint: {
					messageKey: 'notes_note_to_frequency_hint'
				},
				parameters: {
					kind: 'choice',
					promptNotes: ['A4'],
					noteId: 'A4',
					options: [
						{
							id: '440',
							text: '440 Hz',
							messageKey: 'content_opt_440_hz_d0066ab9'
						},
						{
							id: '220',
							text: '220 Hz',
							messageKey: 'content_opt_220_hz_e808f8f5'
						},
						{
							id: '880',
							text: '880 Hz',
							messageKey: 'content_opt_880_hz_49687687'
						}
					]
				}
			},
			{
				id: 'note-to-frequency-A5',
				topicId: 'note-to-frequency',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_note_to_frequency_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: '880'
				},
				representations: ['keyboard', 'grid', 'audio'],
				hint: {
					messageKey: 'notes_note_to_frequency_hint'
				},
				parameters: {
					kind: 'choice',
					promptNotes: ['A5'],
					noteId: 'A5',
					options: [
						{
							id: '880',
							text: '880 Hz',
							messageKey: 'content_opt_880_hz_49687687'
						},
						{
							id: '220',
							text: '220 Hz',
							messageKey: 'content_opt_220_hz_e808f8f5'
						},
						{
							id: '440',
							text: '440 Hz',
							messageKey: 'content_opt_440_hz_d0066ab9'
						}
					]
				}
			},
			{
				id: 'note-to-frequency-G4',
				topicId: 'note-to-frequency',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_note_to_frequency_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: '392'
				},
				representations: ['keyboard', 'grid', 'audio'],
				hint: {
					messageKey: 'notes_note_to_frequency_hint'
				},
				parameters: {
					kind: 'choice',
					promptNotes: ['G4'],
					noteId: 'G4',
					options: [
						{
							id: '392',
							text: '392 Hz',
							messageKey: 'content_opt_392_hz_f651bc72'
						},
						{
							id: '220',
							text: '220 Hz',
							messageKey: 'content_opt_220_hz_e808f8f5'
						},
						{
							id: '440',
							text: '440 Hz',
							messageKey: 'content_opt_440_hz_d0066ab9'
						}
					]
				}
			},
			{
				id: 'note-to-frequency-B4',
				topicId: 'note-to-frequency',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_note_to_frequency_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: '493.9'
				},
				representations: ['keyboard', 'grid', 'audio'],
				hint: {
					messageKey: 'notes_note_to_frequency_hint'
				},
				parameters: {
					kind: 'choice',
					promptNotes: ['B4'],
					noteId: 'B4',
					options: [
						{
							id: '493.9',
							text: '493.9 Hz',
							messageKey: 'content_opt_493_9_hz_2a04742b'
						},
						{
							id: '220',
							text: '220 Hz',
							messageKey: 'content_opt_220_hz_e808f8f5'
						},
						{
							id: '440',
							text: '440 Hz',
							messageKey: 'content_opt_440_hz_d0066ab9'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
