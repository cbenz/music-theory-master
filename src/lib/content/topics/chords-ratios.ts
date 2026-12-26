import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'chords-ratios',
	parentId: 'chords-section',
	title: 'Chord ratios and the harmonic series',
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
				text: 'A chord is also a physical phenomenon: several frequency ratios sounding together. The harmonic series stacks whole-number multiples of a fundamental (1, 2, 3, 4, 5, 6...), and a major triad approximates the simple ratios 4:5:6. Listen to C major and notice how its notes blend.',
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
						text: 'In the harmonic series, which interval separates the fundamental from its second partial?',
						messageKey: 'mini_quiz_chords_ratio_q1',
						payload: {
							options: [
								{
									id: 'octave',
									text: 'An octave',
									messageKey: 'mini_quiz_chords_ratio_q1_octave'
								},
								{
									id: 'fifth',
									text: 'A perfect fifth',
									messageKey: 'mini_quiz_chords_ratio_q1_fifth'
								},
								{
									id: 'third',
									text: 'A major third',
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
								text: 'An octave',
								messageKey: 'mini_quiz_chords_ratio_q1_octave'
							},
							{
								id: 'fifth',
								text: 'A perfect fifth',
								messageKey: 'mini_quiz_chords_ratio_q1_fifth'
							},
							{
								id: 'third',
								text: 'A major third',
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
				text: 'Inversions keep the same frequency ratios but change which note is lowest. Listen to the root position and then flip the inversion: the bass moves while the chord keeps its identity.',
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
						text: 'Which ratios approximate a major triad above its root?',
						messageKey: 'mini_quiz_chords_ratio_q2',
						payload: {
							options: [
								{
									id: '4:5:6',
									text: '4 : 5 : 6',
									messageKey: 'mini_quiz_chords_ratio_q2_4_5_6'
								},
								{
									id: '1:2:3',
									text: '1 : 2 : 3',
									messageKey: 'mini_quiz_chords_ratio_q2_1_2_3'
								},
								{
									id: '2:3:4',
									text: '2 : 3 : 4',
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
								text: '4 : 5 : 6',
								messageKey: 'mini_quiz_chords_ratio_q2_4_5_6'
							},
							{
								id: '1:2:3',
								text: '1 : 2 : 3',
								messageKey: 'mini_quiz_chords_ratio_q2_1_2_3'
							},
							{
								id: '2:3:4',
								text: '2 : 3 : 4',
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
					text: 'In the harmonic series, which interval separates the fundamental from its second partial?',
					messageKey: 'mini_quiz_chords_ratio_q1',
					payload: {
						options: [
							{
								id: 'octave',
								text: 'An octave',
								messageKey: 'mini_quiz_chords_ratio_q1_octave'
							},
							{
								id: 'fifth',
								text: 'A perfect fifth',
								messageKey: 'mini_quiz_chords_ratio_q1_fifth'
							},
							{
								id: 'third',
								text: 'A major third',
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
							text: 'An octave',
							messageKey: 'mini_quiz_chords_ratio_q1_octave'
						},
						{
							id: 'fifth',
							text: 'A perfect fifth',
							messageKey: 'mini_quiz_chords_ratio_q1_fifth'
						},
						{
							id: 'third',
							text: 'A major third',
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
					text: 'Which ratios approximate a major triad above its root?',
					messageKey: 'mini_quiz_chords_ratio_q2',
					payload: {
						options: [
							{
								id: '4:5:6',
								text: '4 : 5 : 6',
								messageKey: 'mini_quiz_chords_ratio_q2_4_5_6'
							},
							{
								id: '1:2:3',
								text: '1 : 2 : 3',
								messageKey: 'mini_quiz_chords_ratio_q2_1_2_3'
							},
							{
								id: '2:3:4',
								text: '2 : 3 : 4',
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
							text: '4 : 5 : 6',
							messageKey: 'mini_quiz_chords_ratio_q2_4_5_6'
						},
						{
							id: '1:2:3',
							text: '1 : 2 : 3',
							messageKey: 'mini_quiz_chords_ratio_q2_1_2_3'
						},
						{
							id: '2:3:4',
							text: '2 : 3 : 4',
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
					text: 'In the harmonic series, which interval is the second partial above the fundamental?',
					messageKey: 'quiz_chords_series_octave_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_series_octave_prompt',
						options: [
							{
								id: 'octave',
								text: 'An octave',
								messageKey: 'quiz_chords_series_octave_option_octave'
							},
							{
								id: 'fifth',
								text: 'A perfect fifth',
								messageKey: 'quiz_chords_series_octave_option_fifth'
							},
							{
								id: 'third',
								text: 'A major third',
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
							text: 'An octave',
							messageKey: 'quiz_chords_series_octave_option_octave'
						},
						{
							id: 'fifth',
							text: 'A perfect fifth',
							messageKey: 'quiz_chords_series_octave_option_fifth'
						},
						{
							id: 'third',
							text: 'A major third',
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
					text: 'A major triad approximates which simple frequency ratios above its root?',
					messageKey: 'quiz_chords_series_triads_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_series_triads_prompt',
						options: [
							{
								id: '4-5-6',
								text: '4 : 5 : 6',
								messageKey: 'quiz_chords_series_triads_option_4_5_6'
							},
							{
								id: '1-2-3',
								text: '1 : 2 : 3',
								messageKey: 'quiz_chords_series_triads_option_1_2_3'
							},
							{
								id: '2-3-4',
								text: '2 : 3 : 4',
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
							text: '4 : 5 : 6',
							messageKey: 'quiz_chords_series_triads_option_4_5_6'
						},
						{
							id: '1-2-3',
							text: '1 : 2 : 3',
							messageKey: 'quiz_chords_series_triads_option_1_2_3'
						},
						{
							id: '2-3-4',
							text: '2 : 3 : 4',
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
					text: 'A major triad approximates which simple frequency ratios above its root?',
					messageKey: 'quiz_chords_series_triads_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_series_triads_prompt',
						options: [
							{
								id: '4-5-6',
								text: '4 : 5 : 6',
								messageKey: 'quiz_chords_series_triads_option_4_5_6'
							},
							{
								id: '1-2-3',
								text: '1 : 2 : 3',
								messageKey: 'quiz_chords_series_triads_option_1_2_3'
							},
							{
								id: '2-3-4',
								text: '2 : 3 : 4',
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
							text: '4 : 5 : 6',
							messageKey: 'quiz_chords_series_triads_option_4_5_6'
						},
						{
							id: '1-2-3',
							text: '1 : 2 : 3',
							messageKey: 'quiz_chords_series_triads_option_1_2_3'
						},
						{
							id: '2-3-4',
							text: '2 : 3 : 4',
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
					text: 'In the harmonic series, which interval is the second partial above the fundamental?',
					messageKey: 'quiz_chords_series_octave_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_series_octave_prompt',
						options: [
							{
								id: 'octave',
								text: 'An octave',
								messageKey: 'quiz_chords_series_octave_option_octave'
							},
							{
								id: 'fifth',
								text: 'A perfect fifth',
								messageKey: 'quiz_chords_series_octave_option_fifth'
							},
							{
								id: 'third',
								text: 'A major third',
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
							text: 'An octave',
							messageKey: 'quiz_chords_series_octave_option_octave'
						},
						{
							id: 'fifth',
							text: 'A perfect fifth',
							messageKey: 'quiz_chords_series_octave_option_fifth'
						},
						{
							id: 'third',
							text: 'A major third',
							messageKey: 'quiz_chords_series_octave_option_third'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
