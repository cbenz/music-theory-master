import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'frequency-to-note',
	parentId: 'notes',
	title: 'From frequency to note',
	titleKey: 'topic_frequency_to_note',
	draft: true,
	activity: {
		id: 'activity-frequency-to-note',
		titleKey: 'activity_frequency_to_note_title',
		descriptionKey: 'activity_frequency_to_note_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'frequency-to-note-explore',
			title: {
				messageKey: 'notes_frequency_to_note_step_explore_title'
			},
			body: {
				messageKey: 'notes_frequency_to_note_step_explore_body'
			},
			instruction: {
				messageKey: 'notes_frequency_to_note_step_explore_instruction'
			},
			blocks: [
				{
					kind: 'frequency-note-slider',
					minFrequency: 110,
					maxFrequency: 880,
					initialFrequency: 440,
					snapped: true
				}
			],
			representations: ['keyboard', 'grid', 'audio']
		},
		{
			id: 'frequency-to-note-a4',
			title: {
				messageKey: 'notes_frequency_to_note_step_a4_title'
			},
			body: {
				messageKey: 'notes_frequency_to_note_step_a4_body'
			},
			instruction: {
				messageKey: 'notes_frequency_to_note_step_a4_instruction'
			},
			blocks: [
				{
					kind: 'frequency-note-slider',
					minFrequency: 110,
					maxFrequency: 880,
					initialFrequency: 440,
					snapped: true
				}
			],
			representations: ['keyboard', 'audio'],
			checkpoint: {
				question: {
					id: 'frequency-to-note-a4-checkpoint',
					topicId: 'frequency-to-note',
					layer: 'psychoacoustic',
					perception: 'hear',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'notes_frequency_to_note_prompt',
						payload: {
							frequencyHz: 440
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: 'A4'
					},
					representations: ['keyboard', 'grid', 'audio'],
					hint: {
						messageKey: 'notes_frequency_to_note_hint'
					},
					parameters: {
						kind: 'choice',
						frequencyHz: 440,
						noteId: 'A4',
						noteNameOptions: true,
						messageParams: {
							frequency: '440'
						},
						options: [
							{
								id: 'A4',
								text: 'A4',
								messageKey: 'content_opt_a4_de69a629'
							},
							{
								id: 'G4',
								text: 'G4',
								messageKey: 'content_opt_g4_57c24c56'
							},
							{
								id: 'B4',
								text: 'B4',
								messageKey: 'content_opt_b4_c6400eae'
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
				id: 'frequency-to-note-A4',
				topicId: 'frequency-to-note',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_frequency_to_note_prompt',
					payload: {
						frequencyHz: 440
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'A4'
				},
				representations: ['keyboard', 'grid', 'audio'],
				hint: {
					messageKey: 'notes_frequency_to_note_hint'
				},
				parameters: {
					kind: 'choice',
					frequencyHz: 440,
					noteId: 'A4',
					noteNameOptions: true,
					messageParams: {
						frequency: '440'
					},
					options: [
						{
							id: 'A4',
							text: 'A4',
							messageKey: 'content_opt_a4_de69a629'
						},
						{
							id: 'G4',
							text: 'G4',
							messageKey: 'content_opt_g4_57c24c56'
						},
						{
							id: 'B4',
							text: 'B4',
							messageKey: 'content_opt_b4_c6400eae'
						}
					]
				}
			},
			{
				id: 'frequency-to-note-D4',
				topicId: 'frequency-to-note',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_frequency_to_note_prompt',
					payload: {
						frequencyHz: 293.6647679174076
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'D4'
				},
				representations: ['keyboard', 'grid', 'audio'],
				hint: {
					messageKey: 'notes_frequency_to_note_hint'
				},
				parameters: {
					kind: 'choice',
					frequencyHz: 293.6647679174076,
					noteId: 'D4',
					noteNameOptions: true,
					messageParams: {
						frequency: '293.7'
					},
					options: [
						{
							id: 'D4',
							text: 'D4',
							messageKey: 'content_opt_d4_0a7d078d'
						},
						{
							id: 'C4',
							text: 'C4',
							messageKey: 'content_opt_c4_aaa025b3'
						},
						{
							id: 'E4',
							text: 'E4',
							messageKey: 'content_opt_e4_84809286'
						}
					]
				}
			},
			{
				id: 'frequency-to-note-C4',
				topicId: 'frequency-to-note',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_frequency_to_note_prompt',
					payload: {
						frequencyHz: 261.6255653005986
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'C4'
				},
				representations: ['keyboard', 'grid', 'audio'],
				hint: {
					messageKey: 'notes_frequency_to_note_hint'
				},
				parameters: {
					kind: 'choice',
					frequencyHz: 261.6255653005986,
					noteId: 'C4',
					noteNameOptions: true,
					messageParams: {
						frequency: '261.6'
					},
					options: [
						{
							id: 'C4',
							text: 'C4',
							messageKey: 'content_opt_c4_aaa025b3'
						},
						{
							id: 'A3',
							text: 'A3',
							messageKey: 'content_opt_a3_842f4ac1'
						},
						{
							id: 'D4',
							text: 'D4',
							messageKey: 'content_opt_d4_0a7d078d'
						}
					]
				}
			},
			{
				id: 'frequency-to-note-B4',
				topicId: 'frequency-to-note',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_frequency_to_note_prompt',
					payload: {
						frequencyHz: 493.8833012561241
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'B4'
				},
				representations: ['keyboard', 'grid', 'audio'],
				hint: {
					messageKey: 'notes_frequency_to_note_hint'
				},
				parameters: {
					kind: 'choice',
					frequencyHz: 493.8833012561241,
					noteId: 'B4',
					noteNameOptions: true,
					messageParams: {
						frequency: '493.9'
					},
					options: [
						{
							id: 'B4',
							text: 'B4',
							messageKey: 'content_opt_b4_c6400eae'
						},
						{
							id: 'A4',
							text: 'A4',
							messageKey: 'content_opt_a4_de69a629'
						},
						{
							id: 'C5',
							text: 'C5',
							messageKey: 'content_opt_c5_fbeff728'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
