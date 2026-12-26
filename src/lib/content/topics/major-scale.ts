import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'major-scale',
	parentId: 'scales-keys',
	title: 'Major scale',
	titleKey: 'scales_topic_major_scale',
	draft: true,
	activity: {
		id: 'activity-major-scale',
		titleKey: 'scales_activity_major_scale_title',
		descriptionKey: 'scales_activity_major_scale_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false
	},
	steps: [
		{
			id: 'major-scale-build',
			title: {
				messageKey: 'scales_step_major_build_title'
			},
			body: {
				messageKey: 'scales_step_major_build_body'
			},
			instruction: {
				messageKey: 'scales_step_major_build_instruction'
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
					requiredNotes: ['C4'],
					minDistinctNotes: 3
				},
				question: {
					id: 'major-scale-build-checkpoint',
					topicId: 'major-scale',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'scales_q_major_degree_e'
					},
					expectedAnswer: {
						type: 'choice',
						value: '3'
					},
					representations: ['keyboard', 'degrees'],
					hint: {
						messageKey: 'scales_q_major_degree_e_hint'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: '2',
								text: '2',
								messageKey: 'scales_option_degree_2'
							},
							{
								id: '3',
								text: '3',
								messageKey: 'scales_option_degree_3'
							},
							{
								id: '4',
								text: '4',
								messageKey: 'scales_option_degree_4'
							}
						]
					}
				}
			}
		},
		{
			id: 'major-scale-degrees',
			title: {
				messageKey: 'scales_step_major_degrees_title'
			},
			body: {
				messageKey: 'scales_step_major_degrees_body'
			},
			instruction: {
				messageKey: 'scales_step_major_degrees_instruction'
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
					requiredNotes: ['G4'],
					minDistinctNotes: 2
				},
				question: {
					id: 'major-scale-degrees-checkpoint',
					topicId: 'major-scale',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'scales_q_major_step_pattern'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'ttsttts'
					},
					representations: ['keyboard', 'degrees'],
					hint: {
						messageKey: 'scales_q_major_step_pattern_hint'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'ttsttts',
								text: 'Tone, tone, semitone, tone, tone, tone, semitone',
								messageKey: 'scales_option_major_pattern'
							},
							{
								id: 'tststst',
								text: 'Tone, semitone, tone, semitone, tone, semitone, tone',
								messageKey: 'scales_option_alternating_pattern'
							},
							{
								id: 'tttttts',
								text: 'Six tones then a semitone',
								messageKey: 'scales_option_six_tones_pattern'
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
				id: 'major-scale-degree-e',
				topicId: 'major-scale',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'scales_q_major_degree_e'
				},
				expectedAnswer: {
					type: 'choice',
					value: '3'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'scales_q_major_degree_e_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: '2',
							text: '2',
							messageKey: 'scales_option_degree_2'
						},
						{
							id: '3',
							text: '3',
							messageKey: 'scales_option_degree_3'
						},
						{
							id: '4',
							text: '4',
							messageKey: 'scales_option_degree_4'
						}
					]
				}
			},
			{
				id: 'major-scale-note-degree-5',
				topicId: 'major-scale',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'scales_q_major_note_degree_5'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'G'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'scales_q_major_note_degree_5_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'F',
							text: 'F',
							messageKey: 'scales_option_note_f'
						},
						{
							id: 'G',
							text: 'G',
							messageKey: 'scales_option_note_g'
						},
						{
							id: 'A',
							text: 'A',
							messageKey: 'scales_option_note_a'
						}
					]
				}
			},
			{
				id: 'major-scale-step-pattern',
				topicId: 'major-scale',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'scales_q_major_step_pattern'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'ttsttts'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'scales_q_major_step_pattern_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'ttsttts',
							text: 'Tone, tone, semitone, tone, tone, tone, semitone',
							messageKey: 'scales_option_major_pattern'
						},
						{
							id: 'tststst',
							text: 'Tone, semitone, tone, semitone, tone, semitone, tone',
							messageKey: 'scales_option_alternating_pattern'
						},
						{
							id: 'tttttts',
							text: 'Six tones then a semitone',
							messageKey: 'scales_option_six_tones_pattern'
						}
					]
				}
			},
			{
				id: 'major-scale-degree-b',
				topicId: 'major-scale',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'scales_q_major_note_degree_7'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'B'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'scales_q_major_note_degree_7_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'A',
							text: 'A',
							messageKey: 'scales_option_note_a'
						},
						{
							id: 'B',
							text: 'B',
							messageKey: 'scales_option_note_b'
						},
						{
							id: 'C',
							text: 'C',
							messageKey: 'scales_option_note_c'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
