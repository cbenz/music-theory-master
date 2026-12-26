import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'note-representations',
	parentId: 'notes',
	title: 'Keyboard and note grid',
	titleKey: 'topic_note_representations',
	draft: true,
	activity: {
		id: 'activity-note-representations',
		titleKey: 'activity_note_representations_title',
		descriptionKey: 'activity_note_representations_description',
		layer: 'cultural',
		requiresNotation: false
	},
	steps: [
		{
			id: 'note-representations-explore',
			title: {
				messageKey: 'notes_representations_step_explore_title'
			},
			body: {
				messageKey: 'notes_representations_step_explore_body'
			},
			instruction: {
				messageKey: 'notes_representations_step_explore_instruction'
			},
			blocks: [
				{
					kind: 'note-playground',
					octave: 4,
					notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']
				}
			],
			representations: ['keyboard', 'grid'],
			representationLessons: [
				{
					representation: 'keyboard',
					mode: 'read'
				},
				{
					representation: 'grid',
					mode: 'read'
				}
			],
			checkpoint: {
				action: {
					requiredNotes: ['C4'],
					minDistinctNotes: 2
				}
			}
		},
		{
			id: 'note-representations-practice',
			title: {
				messageKey: 'notes_representations_step_practice_title'
			},
			body: {
				messageKey: 'notes_representations_step_practice_body'
			},
			instruction: {
				messageKey: 'notes_representations_step_practice_instruction'
			},
			blocks: [
				{
					kind: 'note-playground',
					octave: 4,
					notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']
				}
			],
			representations: ['keyboard', 'grid'],
			representationLessons: [
				{
					representation: 'keyboard',
					mode: 'manipulate'
				},
				{
					representation: 'grid',
					mode: 'manipulate'
				}
			],
			checkpoint: {
				question: {
					id: 'note-representations-practice-checkpoint',
					topicId: 'note-representations',
					layer: 'cultural',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'notes_representations_keyboard_prompt'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'D'
					},
					representations: ['keyboard', 'grid'],
					hint: {
						messageKey: 'notes_representations_keyboard_hint'
					},
					parameters: {
						kind: 'choice',
						noteNameOptions: true,
						options: [
							{
								id: 'D',
								text: 'D',
								messageKey: 'content_opt_d_50c9e8d5'
							},
							{
								id: 'E',
								text: 'E',
								messageKey: 'content_opt_e_e0184ade'
							},
							{
								id: 'G',
								text: 'G',
								messageKey: 'content_opt_g_a36a6718'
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
				id: 'note-representations-keyboard-next',
				topicId: 'note-representations',
				layer: 'cultural',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_representations_keyboard_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'D'
				},
				representations: ['keyboard', 'grid'],
				hint: {
					messageKey: 'notes_representations_keyboard_hint'
				},
				parameters: {
					kind: 'choice',
					noteNameOptions: true,
					options: [
						{
							id: 'D',
							text: 'D',
							messageKey: 'content_opt_d_50c9e8d5'
						},
						{
							id: 'E',
							text: 'E',
							messageKey: 'content_opt_e_e0184ade'
						},
						{
							id: 'G',
							text: 'G',
							messageKey: 'content_opt_g_a36a6718'
						}
					]
				}
			},
			{
				id: 'note-representations-grid-rows',
				topicId: 'note-representations',
				layer: 'cultural',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_representations_grid_rows_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'pitch'
				},
				representations: ['keyboard', 'grid'],
				hint: {
					messageKey: 'notes_representations_grid_rows_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'pitch',
							messageKey: 'notes_representations_option_pitch'
						},
						{
							id: 'duration',
							messageKey: 'notes_representations_option_duration'
						},
						{
							id: 'volume',
							messageKey: 'notes_representations_option_volume'
						},
						{
							id: 'timbre',
							messageKey: 'notes_representations_option_timbre'
						}
					]
				}
			},
			{
				id: 'note-representations-grid-columns',
				topicId: 'note-representations',
				layer: 'cultural',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_representations_grid_columns_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'duration'
				},
				representations: ['keyboard', 'grid'],
				hint: {
					messageKey: 'notes_representations_grid_columns_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'pitch',
							messageKey: 'notes_representations_option_pitch'
						},
						{
							id: 'duration',
							messageKey: 'notes_representations_option_duration'
						},
						{
							id: 'volume',
							messageKey: 'notes_representations_option_volume'
						},
						{
							id: 'timbre',
							messageKey: 'notes_representations_option_timbre'
						}
					]
				}
			},
			{
				id: 'note-representations-synchronised',
				topicId: 'note-representations',
				layer: 'cultural',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_representations_sync_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'sync'
				},
				representations: ['keyboard', 'grid'],
				hint: {
					messageKey: 'notes_representations_sync_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'sync',
							messageKey: 'notes_representations_option_sync'
						},
						{
							id: 'reset',
							messageKey: 'notes_representations_option_reset'
						},
						{
							id: 'independent',
							messageKey: 'notes_representations_option_independent'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
