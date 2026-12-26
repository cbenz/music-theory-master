import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'rhythmic-notation',
	parentId: 'rhythm-meter',
	title: 'rhythm_topic_rhythmic_notation',
	titleKey: 'rhythm_topic_rhythmic_notation',
	draft: true,
	activity: {
		id: 'activity-rhythmic-notation',
		titleKey: 'rhythm_topic_rhythmic_notation',
		descriptionKey: 'rhythm_activity_rhythmic_notation_description',
		layer: 'cultural',
		requiresNotation: false
	},
	steps: [
		{
			id: 'notation-symbols',
			title: {
				messageKey: 'rhythm_step_notation_title'
			},
			body: {
				messageKey: 'rhythm_step_notation_body'
			},
			instruction: {
				messageKey: 'rhythm_step_notation_instruction'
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
					notation: true,
					showTempo: true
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
			id: 'notation-match',
			title: {
				messageKey: 'rhythm_step_notation_match_title'
			},
			body: {
				messageKey: 'rhythm_step_notation_match_body'
			},
			instruction: {
				messageKey: 'rhythm_step_notation_match_instruction'
			},
			blocks: [
				{
					kind: 'rhythm-pattern',
					values: [
						{
							value: 'quarter'
						},
						{
							value: 'eighth'
						},
						{
							value: 'eighth'
						},
						{
							value: 'half'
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
					id: 'notation-match-checkpoint',
					topicId: 'rhythmic-notation',
					layer: 'cultural',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'rhythm_q_notation_quarter_symbol'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'quarter'
					},
					representations: ['grid'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'quarter',
								text: '♩ Quarter note',
								messageKey: 'rhythm_option_symbol_quarter'
							},
							{
								id: 'eighth',
								text: '♪ Eighth note',
								messageKey: 'rhythm_option_symbol_eighth'
							},
							{
								id: 'half',
								text: '𝅗𝅥 Half note',
								messageKey: 'rhythm_option_symbol_half'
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
				id: 'rhythm-notation-q1',
				topicId: 'rhythmic-notation',
				layer: 'cultural',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_notation_quarter_symbol'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'quarter'
				},
				representations: ['grid'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'quarter',
							text: '♩ Quarter note',
							messageKey: 'rhythm_option_symbol_quarter'
						},
						{
							id: 'eighth',
							text: '♪ Eighth note',
							messageKey: 'rhythm_option_symbol_eighth'
						},
						{
							id: 'half',
							text: '𝅗𝅥 Half note',
							messageKey: 'rhythm_option_symbol_half'
						}
					]
				}
			},
			{
				id: 'rhythm-notation-q2',
				topicId: 'rhythmic-notation',
				layer: 'cultural',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_notation_eighth_symbol'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'eighth'
				},
				representations: ['grid'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'quarter',
							text: '♩ Quarter note',
							messageKey: 'rhythm_option_symbol_quarter'
						},
						{
							id: 'eighth',
							text: '♪ Eighth note',
							messageKey: 'rhythm_option_symbol_eighth'
						},
						{
							id: 'half',
							text: '𝅗𝅥 Half note',
							messageKey: 'rhythm_option_symbol_half'
						}
					]
				}
			},
			{
				id: 'rhythm-notation-q3',
				topicId: 'rhythmic-notation',
				layer: 'cultural',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_notation_half_symbol'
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
							id: 'quarter',
							text: '♩ Quarter note',
							messageKey: 'rhythm_option_symbol_quarter'
						},
						{
							id: 'eighth',
							text: '♪ Eighth note',
							messageKey: 'rhythm_option_symbol_eighth'
						},
						{
							id: 'half',
							text: '𝅗𝅥 Half note',
							messageKey: 'rhythm_option_symbol_half'
						}
					]
				}
			},
			{
				id: 'rhythm-notation-q4',
				topicId: 'rhythmic-notation',
				layer: 'cultural',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_notation_whole_beats'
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
			}
		]
	}
} satisfies TopicContentModule;
