import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'intervals-consonance',
	parentId: 'intervals-section',

	titleKey: 'activity_tutorial_intervals_consonance',
	draft: true,
	activity: {
		id: 'tutorial-intervals-consonance',
		titleKey: 'activity_tutorial_intervals_consonance',
		descriptionKey: 'tutorial_intervals_consonance_description',
		layer: 'psychoacoustic',
		requiresNotation: false
	},
	steps: [
		{
			id: 'intervals-consonance-step-1',
			body: {
				messageKey: 'tutorial_intervals_consonance_step_1_text'
			},
			blocks: [
				{
					kind: 'interval',
					mode: 'construct',
					natureId: 'perfect-fifth',
					rootNoteId: 'C4'
				}
			],
			representations: ['audio', 'keyboard', 'degrees', 'chromatic-circle'],
			checkpoint: {
				question: {
					id: 'intervals-consonance-step-1-checkpoint',
					topicId: 'intervals-consonance',
					layer: 'psychoacoustic',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'mini_quiz_intervals_consonance_q1',
						payload: {
							options: [
								{
									id: 'interference',

									messageKey: 'mini_quiz_intervals_consonance_q1_interference'
								},
								{
									id: 'loudness',

									messageKey: 'mini_quiz_intervals_consonance_q1_loudness'
								},
								{
									id: 'octave',

									messageKey: 'mini_quiz_intervals_consonance_q1_octave'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: 'interference'
					},
					representations: ['audio', 'keyboard', 'degrees'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'interference',

								messageKey: 'mini_quiz_intervals_consonance_q1_interference'
							},
							{
								id: 'loudness',

								messageKey: 'mini_quiz_intervals_consonance_q1_loudness'
							},
							{
								id: 'octave',

								messageKey: 'mini_quiz_intervals_consonance_q1_octave'
							}
						]
					}
				}
			}
		},
		{
			id: 'intervals-consonance-step-2',
			body: {
				messageKey: 'tutorial_intervals_consonance_step_2_text'
			},
			blocks: [
				{
					kind: 'interval',
					mode: 'construct',
					natureId: 'minor-second',
					rootNoteId: 'C4'
				}
			],
			representations: ['audio', 'keyboard', 'degrees', 'chromatic-circle'],
			checkpoint: {
				question: {
					id: 'intervals-consonance-step-2-checkpoint',
					topicId: 'intervals-consonance',
					layer: 'psychoacoustic',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'mini_quiz_intervals_consonance_q2',
						payload: {
							options: [
								{
									id: 'octave',

									messageKey: 'mini_quiz_intervals_consonance_q2_octave'
								},
								{
									id: 'tritone',

									messageKey: 'mini_quiz_intervals_consonance_q2_tritone'
								},
								{
									id: 'minor-second',

									messageKey: 'mini_quiz_intervals_consonance_q2_minor_second'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: 'octave'
					},
					representations: ['audio', 'keyboard', 'chromatic-circle'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'octave',

								messageKey: 'mini_quiz_intervals_consonance_q2_octave'
							},
							{
								id: 'tritone',

								messageKey: 'mini_quiz_intervals_consonance_q2_tritone'
							},
							{
								id: 'minor-second',

								messageKey: 'mini_quiz_intervals_consonance_q2_minor_second'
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
				id: 'intervals-consonance-q1',
				topicId: 'intervals-consonance',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'mini_quiz_intervals_consonance_q1',
					payload: {
						options: [
							{
								id: 'interference',

								messageKey: 'mini_quiz_intervals_consonance_q1_interference'
							},
							{
								id: 'loudness',

								messageKey: 'mini_quiz_intervals_consonance_q1_loudness'
							},
							{
								id: 'octave',

								messageKey: 'mini_quiz_intervals_consonance_q1_octave'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'interference'
				},
				representations: ['audio', 'keyboard', 'degrees'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'interference',

							messageKey: 'mini_quiz_intervals_consonance_q1_interference'
						},
						{
							id: 'loudness',

							messageKey: 'mini_quiz_intervals_consonance_q1_loudness'
						},
						{
							id: 'octave',

							messageKey: 'mini_quiz_intervals_consonance_q1_octave'
						}
					]
				}
			},
			{
				id: 'intervals-consonance-q2',
				topicId: 'intervals-consonance',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'mini_quiz_intervals_consonance_q2',
					payload: {
						options: [
							{
								id: 'octave',

								messageKey: 'mini_quiz_intervals_consonance_q2_octave'
							},
							{
								id: 'tritone',

								messageKey: 'mini_quiz_intervals_consonance_q2_tritone'
							},
							{
								id: 'minor-second',

								messageKey: 'mini_quiz_intervals_consonance_q2_minor_second'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'octave'
				},
				representations: ['audio', 'keyboard', 'chromatic-circle'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'octave',

							messageKey: 'mini_quiz_intervals_consonance_q2_octave'
						},
						{
							id: 'tritone',

							messageKey: 'mini_quiz_intervals_consonance_q2_tritone'
						},
						{
							id: 'minor-second',

							messageKey: 'mini_quiz_intervals_consonance_q2_minor_second'
						}
					]
				}
			},
			{
				id: 'intervals-consonance-beating',
				topicId: 'intervals-consonance',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					messageKey: 'quiz_intervals_consonance_beating_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_intervals_consonance_beating_prompt',
						options: [
							{
								id: 'interference',

								messageKey: 'quiz_intervals_consonance_beating_option_interference'
							},
							{
								id: 'louder',

								messageKey: 'quiz_intervals_consonance_beating_option_louder'
							},
							{
								id: 'pitch',

								messageKey: 'quiz_intervals_consonance_beating_option_pitch'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'interference'
				},
				representations: ['audio', 'keyboard', 'degrees'],
				parameters: {
					conceptId: 'intervals-consonance-beating',
					level: 4,
					kind: 'choice',
					options: [
						{
							id: 'interference',

							messageKey: 'quiz_intervals_consonance_beating_option_interference'
						},
						{
							id: 'louder',

							messageKey: 'quiz_intervals_consonance_beating_option_louder'
						},
						{
							id: 'pitch',

							messageKey: 'quiz_intervals_consonance_beating_option_pitch'
						}
					]
				}
			},
			{
				id: 'intervals-consonance-roughness',
				topicId: 'intervals-consonance',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					messageKey: 'quiz_intervals_consonance_roughness_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_intervals_consonance_roughness_prompt',
						options: [
							{
								id: 'octave',

								messageKey: 'quiz_intervals_consonance_roughness_option_octave'
							},
							{
								id: 'second',

								messageKey: 'quiz_intervals_consonance_roughness_option_second'
							},
							{
								id: 'tritone',

								messageKey: 'quiz_intervals_consonance_roughness_option_tritone'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'octave'
				},
				representations: ['audio', 'keyboard', 'degrees'],
				parameters: {
					conceptId: 'intervals-consonance-roughness',
					level: 4,
					kind: 'choice',
					options: [
						{
							id: 'octave',

							messageKey: 'quiz_intervals_consonance_roughness_option_octave'
						},
						{
							id: 'second',

							messageKey: 'quiz_intervals_consonance_roughness_option_second'
						},
						{
							id: 'tritone',

							messageKey: 'quiz_intervals_consonance_roughness_option_tritone'
						}
					]
				}
			},
			{
				id: 'intervals-consonance-roughness~2',
				topicId: 'intervals-consonance',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					messageKey: 'quiz_intervals_consonance_roughness_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_intervals_consonance_roughness_prompt',
						options: [
							{
								id: 'octave',

								messageKey: 'quiz_intervals_consonance_roughness_option_octave'
							},
							{
								id: 'second',

								messageKey: 'quiz_intervals_consonance_roughness_option_second'
							},
							{
								id: 'tritone',

								messageKey: 'quiz_intervals_consonance_roughness_option_tritone'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'octave'
				},
				representations: ['audio', 'keyboard', 'degrees'],
				parameters: {
					conceptId: 'intervals-consonance-roughness',
					level: 4,
					kind: 'choice',
					options: [
						{
							id: 'octave',

							messageKey: 'quiz_intervals_consonance_roughness_option_octave'
						},
						{
							id: 'second',

							messageKey: 'quiz_intervals_consonance_roughness_option_second'
						},
						{
							id: 'tritone',

							messageKey: 'quiz_intervals_consonance_roughness_option_tritone'
						}
					]
				}
			},
			{
				id: 'intervals-consonance-beating~3',
				topicId: 'intervals-consonance',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					messageKey: 'quiz_intervals_consonance_beating_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_intervals_consonance_beating_prompt',
						options: [
							{
								id: 'interference',

								messageKey: 'quiz_intervals_consonance_beating_option_interference'
							},
							{
								id: 'louder',

								messageKey: 'quiz_intervals_consonance_beating_option_louder'
							},
							{
								id: 'pitch',

								messageKey: 'quiz_intervals_consonance_beating_option_pitch'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'interference'
				},
				representations: ['audio', 'keyboard', 'degrees'],
				parameters: {
					conceptId: 'intervals-consonance-beating',
					level: 4,
					kind: 'choice',
					options: [
						{
							id: 'interference',

							messageKey: 'quiz_intervals_consonance_beating_option_interference'
						},
						{
							id: 'louder',

							messageKey: 'quiz_intervals_consonance_beating_option_louder'
						},
						{
							id: 'pitch',

							messageKey: 'quiz_intervals_consonance_beating_option_pitch'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
