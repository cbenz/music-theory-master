import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'cadences',
	parentId: 'harmony-progressions',
	title: 'Cadences',
	titleKey: 'harmony_topic_cadences',
	draft: true,
	activity: {
		id: 'activity-cadences',
		titleKey: 'harmony_activity_cadences_title',
		descriptionKey: 'harmony_activity_cadences_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false
	},
	steps: [
		{
			id: 'cadences-perfect',
			title: {
				messageKey: 'harmony_step_perfect_title'
			},
			body: {
				messageKey: 'harmony_step_perfect_body'
			},
			instruction: {
				messageKey: 'harmony_step_perfect_instruction'
			},
			blocks: [
				{
					kind: 'note-playground',
					notes: ['C4', 'E4', 'G4', 'B4', 'D4']
				},
				{
					kind: 'chord',
					symbol: 'G7'
				}
			],
			representations: ['keyboard', 'grid', 'degrees'],
			checkpoint: {
				action: {
					requiredNotes: ['G4'],
					minDistinctNotes: 2
				},
				question: {
					id: 'cadences-perfect-checkpoint',
					topicId: 'cadences',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'harmony_q_cadence_i_iv_v_i'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'c-f-g-c'
					},
					representations: ['keyboard', 'degrees'],
					hint: {
						messageKey: 'harmony_q_cadence_i_iv_v_i_hint'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'c-f-g-c',
								text: 'C – F – G – C',
								messageKey: 'harmony_option_c_f_g_c'
							},
							{
								id: 'c-g-a-f',
								text: 'C – G – Am – F',
								messageKey: 'harmony_option_c_g_am_f'
							},
							{
								id: 'c-d-g-c',
								text: 'C – Dm – G – C',
								messageKey: 'harmony_option_c_dm_g_c'
							}
						]
					}
				}
			}
		},
		{
			id: 'cadences-deceptive',
			title: {
				messageKey: 'harmony_step_deceptive_title'
			},
			body: {
				messageKey: 'harmony_step_deceptive_body'
			},
			instruction: {
				messageKey: 'harmony_step_deceptive_instruction'
			},
			blocks: [
				{
					kind: 'note-playground',
					notes: ['C4', 'E4', 'G4', 'A4', 'C5']
				},
				{
					kind: 'chord',
					symbol: 'Am'
				}
			],
			representations: ['keyboard', 'degrees'],
			checkpoint: {
				action: {
					requiredNotes: ['C4'],
					minDistinctNotes: 2
				},
				question: {
					id: 'cadences-deceptive-checkpoint',
					topicId: 'cadences',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'harmony_q_cadence_deceptive_name'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'deceptive'
					},
					representations: ['keyboard', 'degrees'],
					hint: {
						messageKey: 'harmony_q_cadence_deceptive_name_hint'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'perfect',
								text: 'Perfect cadence',
								messageKey: 'harmony_option_cadence_perfect'
							},
							{
								id: 'deceptive',
								text: 'Deceptive cadence',
								messageKey: 'harmony_option_cadence_deceptive'
							},
							{
								id: 'half',
								text: 'Half cadence',
								messageKey: 'harmony_option_cadence_half'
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
				id: 'cadences-i-iv-v-i',
				topicId: 'cadences',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'harmony_q_cadence_i_iv_v_i'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'c-f-g-c'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'harmony_q_cadence_i_iv_v_i_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'c-f-g-c',
							text: 'C – F – G – C',
							messageKey: 'harmony_option_c_f_g_c'
						},
						{
							id: 'c-g-a-f',
							text: 'C – G – Am – F',
							messageKey: 'harmony_option_c_g_am_f'
						},
						{
							id: 'c-d-g-c',
							text: 'C – Dm – G – C',
							messageKey: 'harmony_option_c_dm_g_c'
						}
					]
				}
			},
			{
				id: 'cadences-perfect-resolution',
				topicId: 'cadences',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'harmony_q_cadence_perfect'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'one'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'harmony_q_cadence_perfect_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'one',
							text: 'I',
							messageKey: 'harmony_option_degree_one'
						},
						{
							id: 'six',
							text: 'vi',
							messageKey: 'harmony_option_degree_six'
						},
						{
							id: 'four',
							text: 'IV',
							messageKey: 'harmony_option_degree_four'
						}
					]
				}
			},
			{
				id: 'cadences-deceptive-name',
				topicId: 'cadences',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'harmony_q_cadence_deceptive_name'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'deceptive'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'harmony_q_cadence_deceptive_name_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'perfect',
							text: 'Perfect cadence',
							messageKey: 'harmony_option_cadence_perfect'
						},
						{
							id: 'deceptive',
							text: 'Deceptive cadence',
							messageKey: 'harmony_option_cadence_deceptive'
						},
						{
							id: 'half',
							text: 'Half cadence',
							messageKey: 'harmony_option_cadence_half'
						}
					]
				}
			},
			{
				id: 'cadences-return-home',
				topicId: 'cadences',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'harmony_q_cadence_return_home'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'c-major'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'harmony_q_cadence_return_home_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'c-major',
							text: 'C major',
							messageKey: 'harmony_option_c_major'
						},
						{
							id: 'f-major',
							text: 'F major',
							messageKey: 'harmony_option_f_major'
						},
						{
							id: 'g-major',
							text: 'G major',
							messageKey: 'harmony_option_g_major'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
