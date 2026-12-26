import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'note-names-world',
	parentId: 'notes',
	title: 'Around the world',
	titleKey: 'topic_note_names_world',
	draft: true,
	activity: {
		id: 'activity-note-names-world',
		titleKey: 'activity_note_names_world_title',
		descriptionKey: 'activity_note_names_world_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false
	},
	steps: [
		{
			id: 'note-names-world-explore',
			title: {
				messageKey: 'notes_world_step_explore_title'
			},
			body: {
				messageKey: 'notes_world_step_explore_body'
			},
			instruction: {
				messageKey: 'notes_world_step_explore_instruction'
			},
			blocks: [
				{
					kind: 'note-playground',
					octave: 4,
					notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']
				}
			],
			representations: ['keyboard', 'grid', 'solfege']
		},
		{
			id: 'note-names-world-practice',
			title: {
				messageKey: 'notes_world_step_practice_title'
			},
			body: {
				messageKey: 'notes_world_step_practice_body'
			},
			instruction: {
				messageKey: 'notes_world_step_practice_instruction'
			},
			blocks: [
				{
					kind: 'note-playground',
					octave: 4,
					notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']
				}
			],
			representations: ['keyboard', 'grid', 'solfege'],
			checkpoint: {
				question: {
					topicId: 'note-names-world',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					representations: ['keyboard', 'grid', 'solfege'],
					id: 'note-names-world-practice-checkpoint',
					statement: {
						messageKey: 'notes_world_d_re_prompt'
					},
					expectedAnswer: {
						type: 'choice',
						value: 're'
					},
					hint: {
						messageKey: 'notes_world_d_re_hint'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'do',
								text: 'do',
								messageKey: 'notes_world_syllable_do'
							},
							{
								id: 're',
								text: 're',
								messageKey: 'notes_world_syllable_re'
							},
							{
								id: 'mi',
								text: 'mi',
								messageKey: 'notes_world_syllable_mi'
							},
							{
								id: 'fa',
								text: 'fa',
								messageKey: 'notes_world_syllable_fa'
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
				topicId: 'note-names-world',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				representations: ['keyboard', 'grid', 'solfege'],
				id: 'note-names-world-d-re',
				statement: {
					messageKey: 'notes_world_d_re_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: 're'
				},
				hint: {
					messageKey: 'notes_world_d_re_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'do',
							text: 'do',
							messageKey: 'notes_world_syllable_do'
						},
						{
							id: 're',
							text: 're',
							messageKey: 'notes_world_syllable_re'
						},
						{
							id: 'mi',
							text: 'mi',
							messageKey: 'notes_world_syllable_mi'
						},
						{
							id: 'fa',
							text: 'fa',
							messageKey: 'notes_world_syllable_fa'
						}
					]
				}
			},
			{
				topicId: 'note-names-world',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				representations: ['keyboard', 'grid', 'solfege'],
				id: 'note-names-world-sol-g',
				statement: {
					messageKey: 'notes_world_sol_g_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'sol'
				},
				hint: {
					messageKey: 'notes_world_sol_g_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'fa',
							text: 'fa',
							messageKey: 'notes_world_syllable_fa'
						},
						{
							id: 'sol',
							text: 'sol',
							messageKey: 'notes_world_syllable_sol'
						},
						{
							id: 'la',
							text: 'la',
							messageKey: 'notes_world_syllable_la'
						},
						{
							id: 'si',
							text: 'si',
							messageKey: 'notes_world_syllable_si'
						}
					]
				}
			},
			{
				topicId: 'note-names-world',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				representations: ['keyboard', 'grid', 'solfege'],
				id: 'note-names-world-do-c',
				statement: {
					messageKey: 'notes_world_do_c_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'C'
				},
				hint: {
					messageKey: 'notes_world_do_c_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'C',
							text: 'C',
							messageKey: 'notes_world_letter_c'
						},
						{
							id: 'D',
							text: 'D',
							messageKey: 'notes_world_letter_d'
						},
						{
							id: 'E',
							text: 'E',
							messageKey: 'notes_world_letter_e'
						},
						{
							id: 'F',
							text: 'F',
							messageKey: 'notes_world_letter_f'
						}
					]
				}
			},
			{
				topicId: 'note-names-world',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				representations: ['keyboard', 'grid', 'solfege'],
				id: 'note-names-world-si-b',
				statement: {
					messageKey: 'notes_world_si_b_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'B'
				},
				hint: {
					messageKey: 'notes_world_si_b_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'A',
							text: 'A',
							messageKey: 'notes_world_letter_a'
						},
						{
							id: 'B',
							text: 'B',
							messageKey: 'notes_world_letter_b'
						},
						{
							id: 'G',
							text: 'G',
							messageKey: 'notes_world_letter_g'
						},
						{
							id: 'E',
							text: 'E',
							messageKey: 'notes_world_letter_e'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
