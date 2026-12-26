import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'key-signatures',
	parentId: 'scales-keys',
	title: 'Key signatures',
	titleKey: 'scales_topic_key_signatures',
	draft: true,
	activity: {
		id: 'activity-key-signatures',
		titleKey: 'scales_activity_key_signatures_title',
		descriptionKey: 'scales_activity_key_signatures_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false
	},
	steps: [
		{
			id: 'key-signatures-sharps',
			title: {
				messageKey: 'scales_step_keys_sharps_title'
			},
			body: {
				messageKey: 'scales_step_keys_sharps_body'
			},
			instruction: {
				messageKey: 'scales_step_keys_sharps_instruction'
			},
			blocks: [
				{
					kind: 'note-playground',
					notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']
				}
			],
			representations: ['keyboard', 'grid', 'degrees'],
			checkpoint: {
				action: {
					requiredNotes: ['F4'],
					minDistinctNotes: 2
				},
				question: {
					id: 'key-signatures-sharps-checkpoint',
					topicId: 'key-signatures',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'scales_q_key_g_sharps'
					},
					expectedAnswer: {
						type: 'choice',
						value: '1'
					},
					representations: ['keyboard', 'degrees'],
					hint: {
						messageKey: 'scales_q_key_g_sharps_hint'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: '0',
								text: '0',
								messageKey: 'scales_option_sharp_0'
							},
							{
								id: '1',
								text: '1',
								messageKey: 'scales_option_sharp_1'
							},
							{
								id: '2',
								text: '2',
								messageKey: 'scales_option_sharp_2'
							}
						]
					}
				}
			}
		},
		{
			id: 'key-signatures-flats',
			title: {
				messageKey: 'scales_step_keys_flats_title'
			},
			body: {
				messageKey: 'scales_step_keys_flats_body'
			},
			instruction: {
				messageKey: 'scales_step_keys_flats_instruction'
			},
			blocks: [
				{
					kind: 'note-playground',
					notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']
				}
			],
			representations: ['keyboard', 'degrees'],
			checkpoint: {
				action: {
					requiredNotes: ['B4'],
					minDistinctNotes: 2
				},
				question: {
					id: 'key-signatures-flats-checkpoint',
					topicId: 'key-signatures',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'scales_q_key_d_raised'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'F#'
					},
					representations: ['keyboard', 'degrees'],
					hint: {
						messageKey: 'scales_q_key_d_raised_hint'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'C#',
								text: 'C♯',
								messageKey: 'scales_option_note_c_sharp'
							},
							{
								id: 'F#',
								text: 'F♯',
								messageKey: 'scales_option_note_f_sharp'
							},
							{
								id: 'G#',
								text: 'G♯',
								messageKey: 'scales_option_note_g_sharp'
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
				id: 'key-signatures-g-major-sharps',
				topicId: 'key-signatures',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'scales_q_key_g_sharps'
				},
				expectedAnswer: {
					type: 'choice',
					value: '1'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'scales_q_key_g_sharps_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: '0',
							text: '0',
							messageKey: 'scales_option_sharp_0'
						},
						{
							id: '1',
							text: '1',
							messageKey: 'scales_option_sharp_1'
						},
						{
							id: '2',
							text: '2',
							messageKey: 'scales_option_sharp_2'
						}
					]
				}
			},
			{
				id: 'key-signatures-f-major-flat',
				topicId: 'key-signatures',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'scales_q_key_f_flat'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'F'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'scales_q_key_f_flat_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'C',
							text: 'C',
							messageKey: 'scales_option_key_c'
						},
						{
							id: 'F',
							text: 'F',
							messageKey: 'scales_option_key_f'
						},
						{
							id: 'G',
							text: 'G',
							messageKey: 'scales_option_key_g'
						}
					]
				}
			},
			{
				id: 'key-signatures-d-major-raised',
				topicId: 'key-signatures',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'scales_q_key_d_raised'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'F#'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'scales_q_key_d_raised_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'C#',
							text: 'C♯',
							messageKey: 'scales_option_note_c_sharp'
						},
						{
							id: 'F#',
							text: 'F♯',
							messageKey: 'scales_option_note_f_sharp'
						},
						{
							id: 'G#',
							text: 'G♯',
							messageKey: 'scales_option_note_g_sharp'
						}
					]
				}
			},
			{
				id: 'key-signatures-f-major-flats',
				topicId: 'key-signatures',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'scales_q_key_f_flats'
				},
				expectedAnswer: {
					type: 'choice',
					value: '1'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'scales_q_key_f_flats_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: '1',
							text: '1',
							messageKey: 'scales_option_flat_1'
						},
						{
							id: '2',
							text: '2',
							messageKey: 'scales_option_flat_2'
						},
						{
							id: '3',
							text: '3',
							messageKey: 'scales_option_flat_3'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
