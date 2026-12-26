import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'tapping-accuracy',
	parentId: 'rhythm-meter',
	title: 'rhythm_topic_tapping_accuracy',
	titleKey: 'rhythm_topic_tapping_accuracy',
	quizKind: 'rhythm-tapping',
	draft: true,
	activity: {
		id: 'activity-tapping-accuracy',
		titleKey: 'rhythm_topic_tapping_accuracy',
		descriptionKey: 'rhythm_activity_tapping_accuracy_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'tapping-start',
			title: {
				messageKey: 'rhythm_step_tapping_start_title'
			},
			body: {
				messageKey: 'rhythm_step_tapping_start_body'
			},
			instruction: {
				messageKey: 'rhythm_step_tapping_start_instruction'
			},
			blocks: [
				{
					kind: 'rhythm-tapping',
					tempo: 96,
					tolerance: 'large',
					attempts: 1,
					metronome: true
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
			id: 'tapping-read',
			title: {
				messageKey: 'rhythm_step_tapping_read_title'
			},
			body: {
				messageKey: 'rhythm_step_tapping_read_body'
			},
			instruction: {
				messageKey: 'rhythm_step_tapping_read_instruction'
			},
			blocks: [
				{
					kind: 'rhythm-tapping',
					tempo: 80,
					tolerance: 'normal',
					attempts: 2,
					metronome: true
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
					id: 'tapping-read-checkpoint',
					topicId: 'tapping-accuracy',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'rhythm_q_tapping_tolerance_ms'
					},
					expectedAnswer: {
						type: 'number',
						value: 250
					},
					representations: ['grid'],
					parameters: {
						kind: 'number',
						min: 0,
						max: 1000,
						step: 1,
						unit: 'ms'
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
				id: 'rhythm-tapping-q1',
				topicId: 'tapping-accuracy',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_tapping_tolerance_ms'
				},
				expectedAnswer: {
					type: 'number',
					value: 250
				},
				representations: ['grid'],
				parameters: {
					kind: 'number',
					min: 0,
					max: 1000,
					step: 1,
					unit: 'ms'
				}
			},
			{
				id: 'rhythm-tapping-q2',
				topicId: 'tapping-accuracy',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_tapping_outside_window'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'out-of-window'
				},
				representations: ['grid'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'out-of-window',
							text: 'Out of the tolerance window',
							messageKey: 'rhythm_option_tapping_out'
						},
						{
							id: 'early-hit',
							text: 'An early hit',
							messageKey: 'rhythm_option_tapping_early_hit'
						},
						{
							id: 'on-time',
							text: 'On time',
							messageKey: 'rhythm_option_tapping_on_time'
						}
					]
				}
			},
			{
				id: 'rhythm-tapping-q3',
				topicId: 'tapping-accuracy',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_tapping_gaussian_peak'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'closest'
				},
				representations: ['grid'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'closest',
							text: 'Taps closest to the target',
							messageKey: 'rhythm_option_tapping_closest'
						},
						{
							id: 'edge',
							text: 'Taps at the edge of the tolerance',
							messageKey: 'rhythm_option_tapping_edge'
						},
						{
							id: 'missed',
							text: 'Missed targets',
							messageKey: 'rhythm_option_tapping_missed'
						}
					]
				}
			},
			{
				id: 'rhythm-tapping-q4',
				topicId: 'tapping-accuracy',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_tapping_early_tap'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'minus-80'
				},
				representations: ['grid'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'minus-80',
							text: '−80 ms',
							messageKey: 'rhythm_option_tapping_minus_80'
						},
						{
							id: 'zero',
							text: '0 ms',
							messageKey: 'rhythm_option_tapping_zero'
						},
						{
							id: 'plus-80',
							text: '+80 ms',
							messageKey: 'rhythm_option_tapping_plus_80'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
