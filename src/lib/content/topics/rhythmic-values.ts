import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'rhythmic-values',
	parentId: 'rhythm-meter',

	titleKey: 'rhythm_topic_rhythmic_values',
	draft: true,
	activity: {
		id: 'activity-rhythmic-values',
		titleKey: 'rhythm_topic_rhythmic_values',
		descriptionKey: 'rhythm_activity_rhythmic_values_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'values-play',
			title: {
				messageKey: 'rhythm_step_values_play_title'
			},
			body: {
				messageKey: 'rhythm_step_values_play_body'
			},
			instruction: {
				messageKey: 'rhythm_step_values_play_instruction'
			},
			blocks: [
				{
					kind: 'rhythm-pattern',
					values: [
						{
							value: 'half'
						},
						{
							value: 'quarter'
						},
						{
							value: 'eighth'
						},
						{
							value: 'eighth'
						}
					],
					tempo: 60,
					showTempo: true
				}
			],
			representations: ['piano-roll'],
			representationLessons: [
				{
					representation: 'piano-roll',
					mode: 'read'
				}
			],
			checkpoint: {
				action: {
					minInteractions: 1
				}
			}
		},
		{
			id: 'values-build',
			title: {
				messageKey: 'rhythm_step_values_build_title'
			},
			body: {
				messageKey: 'rhythm_step_values_build_body'
			},
			instruction: {
				messageKey: 'rhythm_step_values_build_instruction'
			},
			blocks: [
				{
					kind: 'rhythm-pattern',
					values: [
						{
							value: 'quarter'
						},
						{
							value: 'quarter'
						},
						{
							value: 'quarter'
						},
						{
							value: 'quarter'
						}
					],
					tempo: 90,
					editable: true,
					palette: [
						{
							value: 'half'
						},
						{
							value: 'quarter'
						},
						{
							value: 'eighth'
						},
						{
							value: 'sixteenth'
						}
					],
					showTempo: true
				}
			],
			representations: ['piano-roll'],
			representationLessons: [
				{
					representation: 'piano-roll',
					mode: 'manipulate'
				}
			],
			checkpoint: {
				action: {
					minInteractions: 1
				},
				question: {
					id: 'values-build-checkpoint',
					topicId: 'rhythmic-values',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'rhythm_q_value_half_beats'
					},
					expectedAnswer: {
						type: 'number',
						value: 2
					},
					representations: ['piano-roll'],
					parameters: {
						kind: 'number',
						min: 0,
						max: 20,
						step: 0.1,
						unit: 'beats'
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
				id: 'rhythm-values-q1',
				topicId: 'rhythmic-values',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_value_half_beats'
				},
				expectedAnswer: {
					type: 'number',
					value: 2
				},
				representations: ['piano-roll'],
				parameters: {
					kind: 'number',
					min: 0,
					max: 20,
					step: 0.1,
					unit: 'beats'
				}
			},
			{
				id: 'rhythm-values-q2',
				topicId: 'rhythmic-values',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_value_eighth_beats'
				},
				expectedAnswer: {
					type: 'number',
					value: 0.5
				},
				representations: ['piano-roll'],
				parameters: {
					kind: 'number',
					min: 0,
					max: 20,
					step: 0.1,
					unit: 'beats'
				}
			},
			{
				id: 'rhythm-values-q3',
				topicId: 'rhythmic-values',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_value_eighths_in_quarter'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'two'
				},
				representations: ['piano-roll'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'one',

							messageKey: 'rhythm_option_count_1'
						},
						{
							id: 'two',

							messageKey: 'rhythm_option_count_2'
						},
						{
							id: 'three',

							messageKey: 'rhythm_option_count_3'
						},
						{
							id: 'four',

							messageKey: 'rhythm_option_count_4'
						}
					]
				}
			},
			{
				id: 'rhythm-values-q4',
				topicId: 'rhythmic-values',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_value_four_beats'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'four-quarters'
				},
				representations: ['piano-roll'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'four-quarters',

							messageKey: 'rhythm_option_four_quarters'
						},
						{
							id: 'three-quarters',

							messageKey: 'rhythm_option_three_quarters'
						},
						{
							id: 'two-eighths',

							messageKey: 'rhythm_option_two_eighths'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
