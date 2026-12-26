import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'measures',
	parentId: 'rhythm-meter',
	title: 'rhythm_topic_measures',
	titleKey: 'rhythm_topic_measures',
	draft: true,
	activity: {
		id: 'activity-measures',
		titleKey: 'rhythm_topic_measures',
		descriptionKey: 'rhythm_activity_measures_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'measure-4-4',
			title: {
				messageKey: 'rhythm_step_measure_4_4_title'
			},
			body: {
				messageKey: 'rhythm_step_measure_4_4_body'
			},
			instruction: {
				messageKey: 'rhythm_step_measure_4_4_instruction'
			},
			blocks: [
				{
					kind: 'rhythm-measure',
					timeSignature: {
						beats: 4,
						beatUnit: 4
					},
					tempo: 80,
					values: [
						{
							value: 'half'
						},
						{
							value: 'half'
						}
					],
					allowedValues: [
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
							value: 'quarter',
							dots: 1
						}
					]
				}
			],
			representations: ['grid'],
			representationLessons: [
				{
					representation: 'grid',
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
			id: 'measure-3-4',
			title: {
				messageKey: 'rhythm_step_measure_3_4_title'
			},
			body: {
				messageKey: 'rhythm_step_measure_3_4_body'
			},
			instruction: {
				messageKey: 'rhythm_step_measure_3_4_instruction'
			},
			blocks: [
				{
					kind: 'rhythm-measure',
					timeSignature: {
						beats: 3,
						beatUnit: 4
					},
					tempo: 80,
					values: [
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
					allowedValues: [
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
							value: 'quarter',
							dots: 1
						}
					]
				}
			],
			representations: ['grid'],
			representationLessons: [
				{
					representation: 'grid',
					mode: 'manipulate'
				}
			],
			checkpoint: {
				action: {
					minInteractions: 1
				},
				question: {
					id: 'measure-3-4-checkpoint',
					topicId: 'measures',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'rhythm_q_measure_3_4'
					},
					expectedAnswer: {
						type: 'number',
						value: 3
					},
					representations: ['grid'],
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
				id: 'rhythm-measure-q1',
				topicId: 'measures',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_measure_3_4'
				},
				expectedAnswer: {
					type: 'number',
					value: 3
				},
				representations: ['grid'],
				parameters: {
					kind: 'number',
					min: 0,
					max: 20,
					step: 0.1,
					unit: 'beats'
				}
			},
			{
				id: 'rhythm-measure-q2',
				topicId: 'measures',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_measure_4_4'
				},
				expectedAnswer: {
					type: 'number',
					value: 4
				},
				representations: ['grid'],
				parameters: {
					kind: 'number',
					min: 0,
					max: 20,
					step: 0.1,
					unit: 'beats'
				}
			},
			{
				id: 'rhythm-measure-q3',
				topicId: 'measures',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_measure_fill_3_4'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'three-quarters'
				},
				representations: ['grid'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'three-quarters',
							text: 'Three quarter notes',
							messageKey: 'rhythm_option_three_quarters'
						},
						{
							id: 'two-quarters',
							text: 'Two quarter notes',
							messageKey: 'rhythm_option_two_quarters'
						},
						{
							id: 'four-quarters',
							text: 'Four quarter notes',
							messageKey: 'rhythm_option_four_quarters'
						}
					]
				}
			},
			{
				id: 'rhythm-measure-q4',
				topicId: 'measures',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_measure_complete_4_4'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'half'
				},
				representations: ['grid'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'half',
							text: 'Half note',
							messageKey: 'rhythm_option_half_note'
						},
						{
							id: 'quarter',
							text: 'Quarter note',
							messageKey: 'rhythm_option_quarter_note'
						},
						{
							id: 'eighth',
							text: 'Eighth note',
							messageKey: 'rhythm_option_eighth_note'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
