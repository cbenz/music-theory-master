import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'chords-ratios',
	parentId: 'chords-section',

	titleKey: 'activity_tutorial_chords_ratios',
	draft: true,
	activity: {
		id: 'tutorial-chords-ratios',
		titleKey: 'activity_tutorial_chords_ratios',
		descriptionKey: 'tutorial_chords_ratios_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'chords-ratio-step-1',
			body: {
				messageKey: 'tutorial_chords_ratios_step_1_text'
			},
			blocks: [
				{
					kind: 'chord',
					symbol: 'C'
				}
			],
			representations: ['keyboard', 'degrees', 'audio', 'waveform'],
			checkpoint: {
				question: {
					id: 'chords-ratio-step-1-checkpoint',
					topicId: 'chords-ratios',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'mini_quiz_chords_ratio_q1',
						payload: {
							options: [
								{
									id: 'octave',

									messageKey: 'mini_quiz_chords_ratio_q1_octave'
								},
								{
									id: 'fifth',

									messageKey: 'mini_quiz_chords_ratio_q1_fifth'
								},
								{
									id: 'third',

									messageKey: 'mini_quiz_chords_ratio_q1_third'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: 'octave'
					},
					representations: ['keyboard', 'degrees', 'audio'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'octave',

								messageKey: 'mini_quiz_chords_ratio_q1_octave'
							},
							{
								id: 'fifth',

								messageKey: 'mini_quiz_chords_ratio_q1_fifth'
							},
							{
								id: 'third',

								messageKey: 'mini_quiz_chords_ratio_q1_third'
							}
						]
					}
				}
			}
		},
		{
			id: 'chords-ratio-step-2',
			body: {
				messageKey: 'tutorial_chords_ratios_step_2_text'
			},
			blocks: [
				{
					kind: 'chord',
					symbol: 'C/E'
				}
			],
			representations: ['keyboard', 'degrees', 'audio', 'waveform'],
			checkpoint: {
				question: {
					id: 'chords-ratio-step-2-checkpoint',
					topicId: 'chords-ratios',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'mini_quiz_chords_ratio_q2',
						payload: {
							options: [
								{
									id: '4:5:6',

									messageKey: 'mini_quiz_chords_ratio_q2_4_5_6'
								},
								{
									id: '1:2:3',

									messageKey: 'mini_quiz_chords_ratio_q2_1_2_3'
								},
								{
									id: '2:3:4',

									messageKey: 'mini_quiz_chords_ratio_q2_2_3_4'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: '4:5:6'
					},
					representations: ['keyboard', 'degrees', 'audio'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: '4:5:6',

								messageKey: 'mini_quiz_chords_ratio_q2_4_5_6'
							},
							{
								id: '1:2:3',

								messageKey: 'mini_quiz_chords_ratio_q2_1_2_3'
							},
							{
								id: '2:3:4',

								messageKey: 'mini_quiz_chords_ratio_q2_2_3_4'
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
				id: 'chords-ratio-q1',
				topicId: 'chords-ratios',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'mini_quiz_chords_ratio_q1',
					payload: {
						options: [
							{
								id: 'octave',

								messageKey: 'mini_quiz_chords_ratio_q1_octave'
							},
							{
								id: 'fifth',

								messageKey: 'mini_quiz_chords_ratio_q1_fifth'
							},
							{
								id: 'third',

								messageKey: 'mini_quiz_chords_ratio_q1_third'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'octave'
				},
				representations: ['keyboard', 'degrees', 'audio'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'octave',

							messageKey: 'mini_quiz_chords_ratio_q1_octave'
						},
						{
							id: 'fifth',

							messageKey: 'mini_quiz_chords_ratio_q1_fifth'
						},
						{
							id: 'third',

							messageKey: 'mini_quiz_chords_ratio_q1_third'
						}
					]
				}
			},
			{
				id: 'chords-ratio-q2',
				topicId: 'chords-ratios',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'mini_quiz_chords_ratio_q2',
					payload: {
						options: [
							{
								id: '4:5:6',

								messageKey: 'mini_quiz_chords_ratio_q2_4_5_6'
							},
							{
								id: '1:2:3',

								messageKey: 'mini_quiz_chords_ratio_q2_1_2_3'
							},
							{
								id: '2:3:4',

								messageKey: 'mini_quiz_chords_ratio_q2_2_3_4'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: '4:5:6'
				},
				representations: ['keyboard', 'degrees', 'audio'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: '4:5:6',

							messageKey: 'mini_quiz_chords_ratio_q2_4_5_6'
						},
						{
							id: '1:2:3',

							messageKey: 'mini_quiz_chords_ratio_q2_1_2_3'
						},
						{
							id: '2:3:4',

							messageKey: 'mini_quiz_chords_ratio_q2_2_3_4'
						}
					]
				}
			},
			{
				id: 'chords-series-octave',
				topicId: 'chords-ratios',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'quiz_chords_series_octave_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_series_octave_prompt',
						options: [
							{
								id: 'octave',

								messageKey: 'quiz_chords_series_octave_option_octave'
							},
							{
								id: 'fifth',

								messageKey: 'quiz_chords_series_octave_option_fifth'
							},
							{
								id: 'third',

								messageKey: 'quiz_chords_series_octave_option_third'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'octave'
				},
				representations: ['keyboard', 'degrees', 'audio'],
				parameters: {
					conceptId: 'chords-series-octave',
					level: 3,
					kind: 'choice',
					options: [
						{
							id: 'octave',

							messageKey: 'quiz_chords_series_octave_option_octave'
						},
						{
							id: 'fifth',

							messageKey: 'quiz_chords_series_octave_option_fifth'
						},
						{
							id: 'third',

							messageKey: 'quiz_chords_series_octave_option_third'
						}
					]
				}
			},
			{
				id: 'chords-series-triads',
				topicId: 'chords-ratios',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'quiz_chords_series_triads_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_series_triads_prompt',
						options: [
							{
								id: '4-5-6',

								messageKey: 'quiz_chords_series_triads_option_4_5_6'
							},
							{
								id: '1-2-3',

								messageKey: 'quiz_chords_series_triads_option_1_2_3'
							},
							{
								id: '2-3-4',

								messageKey: 'quiz_chords_series_triads_option_2_3_4'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: '4-5-6'
				},
				representations: ['keyboard', 'degrees', 'audio'],
				parameters: {
					conceptId: 'chords-series-triads',
					level: 3,
					kind: 'choice',
					options: [
						{
							id: '4-5-6',

							messageKey: 'quiz_chords_series_triads_option_4_5_6'
						},
						{
							id: '1-2-3',

							messageKey: 'quiz_chords_series_triads_option_1_2_3'
						},
						{
							id: '2-3-4',

							messageKey: 'quiz_chords_series_triads_option_2_3_4'
						}
					]
				}
			},
			{
				id: 'chords-series-triads~2',
				topicId: 'chords-ratios',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'quiz_chords_series_triads_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_series_triads_prompt',
						options: [
							{
								id: '4-5-6',

								messageKey: 'quiz_chords_series_triads_option_4_5_6'
							},
							{
								id: '1-2-3',

								messageKey: 'quiz_chords_series_triads_option_1_2_3'
							},
							{
								id: '2-3-4',

								messageKey: 'quiz_chords_series_triads_option_2_3_4'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: '4-5-6'
				},
				representations: ['keyboard', 'degrees', 'audio'],
				parameters: {
					conceptId: 'chords-series-triads',
					level: 3,
					kind: 'choice',
					options: [
						{
							id: '4-5-6',

							messageKey: 'quiz_chords_series_triads_option_4_5_6'
						},
						{
							id: '1-2-3',

							messageKey: 'quiz_chords_series_triads_option_1_2_3'
						},
						{
							id: '2-3-4',

							messageKey: 'quiz_chords_series_triads_option_2_3_4'
						}
					]
				}
			},
			{
				id: 'chords-series-octave~3',
				topicId: 'chords-ratios',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'quiz_chords_series_octave_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_series_octave_prompt',
						options: [
							{
								id: 'octave',

								messageKey: 'quiz_chords_series_octave_option_octave'
							},
							{
								id: 'fifth',

								messageKey: 'quiz_chords_series_octave_option_fifth'
							},
							{
								id: 'third',

								messageKey: 'quiz_chords_series_octave_option_third'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'octave'
				},
				representations: ['keyboard', 'degrees', 'audio'],
				parameters: {
					conceptId: 'chords-series-octave',
					level: 3,
					kind: 'choice',
					options: [
						{
							id: 'octave',

							messageKey: 'quiz_chords_series_octave_option_octave'
						},
						{
							id: 'fifth',

							messageKey: 'quiz_chords_series_octave_option_fifth'
						},
						{
							id: 'third',

							messageKey: 'quiz_chords_series_octave_option_third'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
