import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'dotted-triplets',
	parentId: 'rhythm-meter',
	title: 'rhythm_topic_dotted_triplets',
	titleKey: 'rhythm_topic_dotted_triplets',
	draft: true,
	activity: {
		id: 'activity-dotted-triplets',
		titleKey: 'rhythm_topic_dotted_triplets',
		descriptionKey: 'rhythm_activity_dotted_triplets_description',
		layer: 'cultural',
		requiresNotation: false
	},
	steps: [
		{
			id: 'dotted-values',
			title: {
				messageKey: 'rhythm_step_dotted_title'
			},
			body: {
				messageKey: 'rhythm_step_dotted_body'
			},
			instruction: {
				messageKey: 'rhythm_step_dotted_instruction'
			},
			blocks: [
				{
					kind: 'rhythm-pattern',
					values: [
						{
							value: 'half',
							dots: 1
						},
						{
							value: 'quarter'
						}
					],
					tempo: 60,
					notation: true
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
			id: 'triplet-values',
			title: {
				messageKey: 'rhythm_step_triplet_title'
			},
			body: {
				messageKey: 'rhythm_step_triplet_body'
			},
			instruction: {
				messageKey: 'rhythm_step_triplet_instruction'
			},
			blocks: [
				{
					kind: 'rhythm-pattern',
					values: [
						{
							value: 'eighth',
							triplet: true
						},
						{
							value: 'eighth',
							triplet: true
						},
						{
							value: 'eighth',
							triplet: true
						},
						{
							value: 'quarter'
						},
						{
							value: 'quarter'
						}
					],
					tempo: 80,
					notation: true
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
					id: 'triplet-values-checkpoint',
					topicId: 'dotted-triplets',
					layer: 'cultural',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'rhythm_q_triplet_eighths_per_quarter'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'three'
					},
					representations: ['grid'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'two',
								text: '2',
								messageKey: 'rhythm_option_count_2'
							},
							{
								id: 'three',
								text: '3',
								messageKey: 'rhythm_option_count_3'
							},
							{
								id: 'four',
								text: '4',
								messageKey: 'rhythm_option_count_4'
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
				id: 'rhythm-dotted-q1',
				topicId: 'dotted-triplets',
				layer: 'cultural',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_dotted_half_beats'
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
				id: 'rhythm-dotted-q2',
				topicId: 'dotted-triplets',
				layer: 'cultural',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_dotted_quarter_beats'
				},
				expectedAnswer: {
					type: 'number',
					value: 1.5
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
				id: 'rhythm-triplet-q3',
				topicId: 'dotted-triplets',
				layer: 'cultural',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_triplet_eighths_per_quarter'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'three'
				},
				representations: ['grid'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'two',
							text: '2',
							messageKey: 'rhythm_option_count_2'
						},
						{
							id: 'three',
							text: '3',
							messageKey: 'rhythm_option_count_3'
						},
						{
							id: 'four',
							text: '4',
							messageKey: 'rhythm_option_count_4'
						}
					]
				}
			},
			{
				id: 'rhythm-dotted-q4',
				topicId: 'dotted-triplets',
				layer: 'cultural',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_dotted_quarter_equals'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'quarter-plus-eighth'
				},
				representations: ['grid'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'quarter-plus-eighth',
							text: 'One quarter note plus one eighth note',
							messageKey: 'rhythm_option_quarter_plus_eighth'
						},
						{
							id: 'two-quarters',
							text: 'Two quarter notes',
							messageKey: 'rhythm_option_two_quarters'
						},
						{
							id: 'one-eighth',
							text: 'One eighth note',
							messageKey: 'rhythm_option_one_eighth'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
