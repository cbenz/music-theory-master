import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'intervals-ratios',
	parentId: 'intervals-section',
	title: 'Interval ratios and temperament',
	titleKey: 'activity_tutorial_intervals_ratios',
	draft: true,
	activity: {
		id: 'tutorial-intervals-ratios',
		titleKey: 'activity_tutorial_intervals_ratios',
		descriptionKey: 'tutorial_intervals_ratios_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'intervals-ratio-step-1',
			body: {
				text: 'On the physical layer, an interval is a ratio between two frequencies. An octave is 2:1, a perfect fifth 3:2, a perfect fourth 4:3 and a just major third 5:4. When two strings vibrate in a simple ratio, their waves line up regularly. Listen to the fifth below and notice how stable it sounds.',
				messageKey: 'tutorial_intervals_ratios_step_1_text'
			},
			blocks: [
				{
					kind: 'interval',
					mode: 'construct',
					natureId: 'perfect-fifth',
					rootNoteId: 'C4'
				}
			],
			representations: ['keyboard', 'degrees', 'audio', 'waveform'],
			checkpoint: {
				question: {
					id: 'intervals-ratio-step-1-checkpoint',
					topicId: 'intervals-ratios',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Which frequency ratio corresponds to an octave?',
						messageKey: 'mini_quiz_intervals_ratio_q1',
						payload: {
							options: [
								{
									id: '2:1',
									text: '2:1',
									messageKey: 'mini_quiz_intervals_ratio_q1_2_1'
								},
								{
									id: '3:2',
									text: '3:2',
									messageKey: 'mini_quiz_intervals_ratio_q1_3_2'
								},
								{
									id: '4:3',
									text: '4:3',
									messageKey: 'mini_quiz_intervals_ratio_q1_4_3'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: '2:1'
					},
					representations: ['keyboard', 'degrees', 'audio'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: '2:1',
								text: '2:1',
								messageKey: 'mini_quiz_intervals_ratio_q1_2_1'
							},
							{
								id: '3:2',
								text: '3:2',
								messageKey: 'mini_quiz_intervals_ratio_q1_3_2'
							},
							{
								id: '4:3',
								text: '4:3',
								messageKey: 'mini_quiz_intervals_ratio_q1_4_3'
							}
						]
					}
				}
			}
		},
		{
			id: 'intervals-ratio-step-2',
			body: {
				text: 'In equal temperament, the twelve semitones of an octave are spaced equally. The perfect fifth is close to 3:2, but slightly narrower, and the major third is wider than the just 5:4 ratio. Build a major third below and compare the keyboard and the degrees.',
				messageKey: 'tutorial_intervals_ratios_step_2_text'
			},
			blocks: [
				{
					kind: 'interval',
					mode: 'construct',
					natureId: 'major-third',
					rootNoteId: 'C4'
				}
			],
			representations: ['keyboard', 'degrees', 'audio', 'waveform'],
			checkpoint: {
				question: {
					id: 'intervals-ratio-step-2-checkpoint',
					topicId: 'intervals-ratios',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Which simple ratio corresponds to a perfect fifth?',
						messageKey: 'mini_quiz_intervals_ratio_q2',
						payload: {
							options: [
								{
									id: '3:2',
									text: '3:2',
									messageKey: 'mini_quiz_intervals_ratio_q2_3_2'
								},
								{
									id: '5:4',
									text: '5:4',
									messageKey: 'mini_quiz_intervals_ratio_q2_5_4'
								},
								{
									id: '2:1',
									text: '2:1',
									messageKey: 'mini_quiz_intervals_ratio_q2_2_1'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: '3:2'
					},
					representations: ['keyboard', 'degrees', 'audio'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: '3:2',
								text: '3:2',
								messageKey: 'mini_quiz_intervals_ratio_q2_3_2'
							},
							{
								id: '5:4',
								text: '5:4',
								messageKey: 'mini_quiz_intervals_ratio_q2_5_4'
							},
							{
								id: '2:1',
								text: '2:1',
								messageKey: 'mini_quiz_intervals_ratio_q2_2_1'
							}
						]
					}
				}
			}
		}
	],
	quiz: {
		length: 6,
		difficulty: 'medium',
		kind: 'draft',
		questions: [
			{
				id: 'intervals-ratio-q1',
				topicId: 'intervals-ratios',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which frequency ratio corresponds to an octave?',
					messageKey: 'mini_quiz_intervals_ratio_q1',
					payload: {
						options: [
							{
								id: '2:1',
								text: '2:1',
								messageKey: 'mini_quiz_intervals_ratio_q1_2_1'
							},
							{
								id: '3:2',
								text: '3:2',
								messageKey: 'mini_quiz_intervals_ratio_q1_3_2'
							},
							{
								id: '4:3',
								text: '4:3',
								messageKey: 'mini_quiz_intervals_ratio_q1_4_3'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: '2:1'
				},
				representations: ['keyboard', 'degrees', 'audio'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: '2:1',
							text: '2:1',
							messageKey: 'mini_quiz_intervals_ratio_q1_2_1'
						},
						{
							id: '3:2',
							text: '3:2',
							messageKey: 'mini_quiz_intervals_ratio_q1_3_2'
						},
						{
							id: '4:3',
							text: '4:3',
							messageKey: 'mini_quiz_intervals_ratio_q1_4_3'
						}
					]
				}
			},
			{
				id: 'intervals-ratio-q2',
				topicId: 'intervals-ratios',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which simple ratio corresponds to a perfect fifth?',
					messageKey: 'mini_quiz_intervals_ratio_q2',
					payload: {
						options: [
							{
								id: '3:2',
								text: '3:2',
								messageKey: 'mini_quiz_intervals_ratio_q2_3_2'
							},
							{
								id: '5:4',
								text: '5:4',
								messageKey: 'mini_quiz_intervals_ratio_q2_5_4'
							},
							{
								id: '2:1',
								text: '2:1',
								messageKey: 'mini_quiz_intervals_ratio_q2_2_1'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: '3:2'
				},
				representations: ['keyboard', 'degrees', 'audio'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: '3:2',
							text: '3:2',
							messageKey: 'mini_quiz_intervals_ratio_q2_3_2'
						},
						{
							id: '5:4',
							text: '5:4',
							messageKey: 'mini_quiz_intervals_ratio_q2_5_4'
						},
						{
							id: '2:1',
							text: '2:1',
							messageKey: 'mini_quiz_intervals_ratio_q2_2_1'
						}
					]
				}
			},
			{
				id: 'intervals-ratio-major-third',
				topicId: 'intervals-ratios',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which simple ratio corresponds to a just major third?',
					messageKey: 'quiz_intervals_ratio_major_third_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_intervals_ratio_major_third_prompt',
						options: [
							{
								id: '5:4',
								text: '5:4',
								messageKey: 'quiz_intervals_ratio_major_third_option_5_4'
							},
							{
								id: '4:3',
								text: '4:3',
								messageKey: 'quiz_intervals_ratio_major_third_option_4_3'
							},
							{
								id: '2:1',
								text: '2:1',
								messageKey: 'quiz_intervals_ratio_major_third_option_2_1'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: '5:4'
				},
				representations: ['keyboard', 'degrees', 'audio'],
				parameters: {
					conceptId: 'intervals-ratio-major-third',
					level: 4,
					kind: 'choice',
					options: [
						{
							id: '5:4',
							text: '5:4',
							messageKey: 'quiz_intervals_ratio_major_third_option_5_4'
						},
						{
							id: '4:3',
							text: '4:3',
							messageKey: 'quiz_intervals_ratio_major_third_option_4_3'
						},
						{
							id: '2:1',
							text: '2:1',
							messageKey: 'quiz_intervals_ratio_major_third_option_2_1'
						}
					]
				}
			},
			{
				id: 'intervals-ratio-fifth',
				topicId: 'intervals-ratios',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which simple ratio corresponds to a perfect fifth?',
					messageKey: 'quiz_intervals_ratio_fifth_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_intervals_ratio_fifth_prompt',
						options: [
							{
								id: '3:2',
								text: '3:2',
								messageKey: 'quiz_intervals_ratio_fifth_option_3_2'
							},
							{
								id: '2:1',
								text: '2:1',
								messageKey: 'quiz_intervals_ratio_fifth_option_2_1'
							},
							{
								id: '5:4',
								text: '5:4',
								messageKey: 'quiz_intervals_ratio_fifth_option_5_4'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: '3:2'
				},
				representations: ['keyboard', 'degrees', 'audio'],
				parameters: {
					conceptId: 'intervals-ratio-fifth',
					level: 4,
					kind: 'choice',
					options: [
						{
							id: '3:2',
							text: '3:2',
							messageKey: 'quiz_intervals_ratio_fifth_option_3_2'
						},
						{
							id: '2:1',
							text: '2:1',
							messageKey: 'quiz_intervals_ratio_fifth_option_2_1'
						},
						{
							id: '5:4',
							text: '5:4',
							messageKey: 'quiz_intervals_ratio_fifth_option_5_4'
						}
					]
				}
			},
			{
				id: 'intervals-ratio-octave',
				topicId: 'intervals-ratios',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which simple ratio corresponds to an octave?',
					messageKey: 'quiz_intervals_ratio_octave_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_intervals_ratio_octave_prompt',
						options: [
							{
								id: '2:1',
								text: '2:1',
								messageKey: 'quiz_intervals_ratio_octave_option_2_1'
							},
							{
								id: '3:2',
								text: '3:2',
								messageKey: 'quiz_intervals_ratio_octave_option_3_2'
							},
							{
								id: '4:3',
								text: '4:3',
								messageKey: 'quiz_intervals_ratio_octave_option_4_3'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: '2:1'
				},
				representations: ['keyboard', 'degrees', 'audio'],
				parameters: {
					conceptId: 'intervals-ratio-octave',
					level: 4,
					kind: 'choice',
					options: [
						{
							id: '2:1',
							text: '2:1',
							messageKey: 'quiz_intervals_ratio_octave_option_2_1'
						},
						{
							id: '3:2',
							text: '3:2',
							messageKey: 'quiz_intervals_ratio_octave_option_3_2'
						},
						{
							id: '4:3',
							text: '4:3',
							messageKey: 'quiz_intervals_ratio_octave_option_4_3'
						}
					]
				}
			},
			{
				id: 'intervals-ratio-fourth',
				topicId: 'intervals-ratios',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which simple ratio corresponds to a perfect fourth?',
					messageKey: 'quiz_intervals_ratio_fourth_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_intervals_ratio_fourth_prompt',
						options: [
							{
								id: '4:3',
								text: '4:3',
								messageKey: 'quiz_intervals_ratio_fourth_option_4_3'
							},
							{
								id: '3:2',
								text: '3:2',
								messageKey: 'quiz_intervals_ratio_fourth_option_3_2'
							},
							{
								id: '5:4',
								text: '5:4',
								messageKey: 'quiz_intervals_ratio_fourth_option_5_4'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: '4:3'
				},
				representations: ['keyboard', 'degrees', 'audio'],
				parameters: {
					conceptId: 'intervals-ratio-fourth',
					level: 4,
					kind: 'choice',
					options: [
						{
							id: '4:3',
							text: '4:3',
							messageKey: 'quiz_intervals_ratio_fourth_option_4_3'
						},
						{
							id: '3:2',
							text: '3:2',
							messageKey: 'quiz_intervals_ratio_fourth_option_3_2'
						},
						{
							id: '5:4',
							text: '5:4',
							messageKey: 'quiz_intervals_ratio_fourth_option_5_4'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
