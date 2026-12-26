import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'note-duration',
	parentId: 'rhythm-meter',
	title: 'rhythm_topic_note_duration',
	titleKey: 'rhythm_topic_note_duration',
	draft: true,
	activity: {
		id: 'activity-note-duration',
		titleKey: 'rhythm_topic_note_duration',
		descriptionKey: 'rhythm_activity_note_duration_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'note-duration-explore',
			title: {
				messageKey: 'rhythm_step_duration_title'
			},
			body: {
				messageKey: 'rhythm_step_duration_body'
			},
			instruction: {
				messageKey: 'rhythm_step_duration_instruction'
			},
			blocks: [
				{
					kind: 'rhythm-duration',
					values: [
						{
							value: 'sixteenth'
						},
						{
							value: 'eighth'
						},
						{
							value: 'quarter'
						},
						{
							value: 'half'
						}
					],
					tempo: 60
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
			id: 'note-duration-compare',
			title: {
				messageKey: 'rhythm_step_duration_compare_title'
			},
			body: {
				messageKey: 'rhythm_step_duration_compare_body'
			},
			instruction: {
				messageKey: 'rhythm_step_duration_compare_instruction'
			},
			blocks: [
				{
					kind: 'rhythm-pattern',
					values: [
						{
							value: 'eighth'
						},
						{
							value: 'eighth'
						},
						{
							value: 'quarter'
						},
						{
							value: 'half'
						}
					],
					tempo: 60,
					showTempo: true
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
					id: 'note-duration-compare-checkpoint',
					topicId: 'note-duration',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'rhythm_q_duration_longer'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'half'
					},
					representations: ['grid'],
					hint: {
						messageKey: 'rhythm_q_duration_longer_hint'
					},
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
				id: 'rhythm-duration-q1',
				topicId: 'note-duration',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_duration_longer'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'half'
				},
				representations: ['grid'],
				hint: {
					messageKey: 'rhythm_q_duration_longer_hint'
				},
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
						}
					]
				}
			},
			{
				id: 'rhythm-duration-q2',
				topicId: 'note-duration',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_duration_quarter_seconds'
				},
				expectedAnswer: {
					type: 'number',
					value: 1
				},
				representations: ['grid'],
				parameters: {
					kind: 'number',
					min: 0,
					max: 20,
					step: 0.1,
					unit: 's'
				}
			},
			{
				id: 'rhythm-duration-q3',
				topicId: 'note-duration',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_duration_compare'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'second'
				},
				representations: ['grid'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'first',
							text: 'The 0.5 s note',
							messageKey: 'rhythm_option_short_note'
						},
						{
							id: 'second',
							text: 'The 2 s note',
							messageKey: 'rhythm_option_long_note'
						}
					]
				}
			},
			{
				id: 'rhythm-duration-q4',
				topicId: 'note-duration',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_duration_eighth_seconds'
				},
				expectedAnswer: {
					type: 'number',
					value: 0.5
				},
				representations: ['grid'],
				parameters: {
					kind: 'number',
					min: 0,
					max: 20,
					step: 0.1,
					unit: 's'
				}
			}
		]
	}
} satisfies TopicContentModule;
