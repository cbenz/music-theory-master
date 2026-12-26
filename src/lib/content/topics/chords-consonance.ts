import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'chords-consonance',
	parentId: 'chords-section',

	titleKey: 'activity_tutorial_chords_consonance',
	draft: true,
	activity: {
		id: 'tutorial-chords-consonance',
		titleKey: 'activity_tutorial_chords_consonance',
		descriptionKey: 'tutorial_chords_consonance_description',
		layer: 'psychoacoustic',
		requiresNotation: false
	},
	steps: [
		{
			id: 'chords-consonance-step-1',
			body: {
				messageKey: 'tutorial_chords_consonance_step_1_text'
			},
			blocks: [
				{
					kind: 'chord',
					symbol: 'C'
				},
				{
					kind: 'chord',
					symbol: 'Cdim'
				}
			],
			representations: ['audio', 'keyboard', 'degrees'],
			checkpoint: {
				question: {
					id: 'chords-consonance-step-1-checkpoint',
					topicId: 'chords-consonance',
					layer: 'psychoacoustic',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'mini_quiz_chords_consonance_q1',
						payload: {
							options: [
								{
									id: 'overtones',

									messageKey: 'mini_quiz_chords_consonance_q1_overtones'
								},
								{
									id: 'loudness',

									messageKey: 'mini_quiz_chords_consonance_q1_loudness'
								},
								{
									id: 'duration',

									messageKey: 'mini_quiz_chords_consonance_q1_duration'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: 'overtones'
					},
					representations: ['audio', 'keyboard', 'degrees'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'overtones',

								messageKey: 'mini_quiz_chords_consonance_q1_overtones'
							},
							{
								id: 'loudness',

								messageKey: 'mini_quiz_chords_consonance_q1_loudness'
							},
							{
								id: 'duration',

								messageKey: 'mini_quiz_chords_consonance_q1_duration'
							}
						]
					}
				}
			}
		},
		{
			id: 'chords-consonance-step-2',
			body: {
				messageKey: 'tutorial_chords_consonance_step_2_text'
			},
			blocks: [
				{
					kind: 'chord',
					symbol: 'G7'
				}
			],
			representations: ['audio', 'keyboard', 'degrees'],
			checkpoint: {
				question: {
					id: 'chords-consonance-step-2-checkpoint',
					topicId: 'chords-consonance',
					layer: 'psychoacoustic',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'mini_quiz_chords_consonance_q2',
						payload: {
							options: [
								{
									id: 'diminished',

									messageKey: 'mini_quiz_chords_consonance_q2_diminished'
								},
								{
									id: 'major',

									messageKey: 'mini_quiz_chords_consonance_q2_major'
								},
								{
									id: 'minor',

									messageKey: 'mini_quiz_chords_consonance_q2_minor'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: 'diminished'
					},
					representations: ['audio', 'keyboard', 'degrees'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'diminished',

								messageKey: 'mini_quiz_chords_consonance_q2_diminished'
							},
							{
								id: 'major',

								messageKey: 'mini_quiz_chords_consonance_q2_major'
							},
							{
								id: 'minor',

								messageKey: 'mini_quiz_chords_consonance_q2_minor'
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
				id: 'chords-consonance-q1',
				topicId: 'chords-consonance',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'mini_quiz_chords_consonance_q1',
					payload: {
						options: [
							{
								id: 'overtones',

								messageKey: 'mini_quiz_chords_consonance_q1_overtones'
							},
							{
								id: 'loudness',

								messageKey: 'mini_quiz_chords_consonance_q1_loudness'
							},
							{
								id: 'duration',

								messageKey: 'mini_quiz_chords_consonance_q1_duration'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'overtones'
				},
				representations: ['audio', 'keyboard', 'degrees'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'overtones',

							messageKey: 'mini_quiz_chords_consonance_q1_overtones'
						},
						{
							id: 'loudness',

							messageKey: 'mini_quiz_chords_consonance_q1_loudness'
						},
						{
							id: 'duration',

							messageKey: 'mini_quiz_chords_consonance_q1_duration'
						}
					]
				}
			},
			{
				id: 'chords-consonance-q2',
				topicId: 'chords-consonance',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'mini_quiz_chords_consonance_q2',
					payload: {
						options: [
							{
								id: 'diminished',

								messageKey: 'mini_quiz_chords_consonance_q2_diminished'
							},
							{
								id: 'major',

								messageKey: 'mini_quiz_chords_consonance_q2_major'
							},
							{
								id: 'minor',

								messageKey: 'mini_quiz_chords_consonance_q2_minor'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'diminished'
				},
				representations: ['audio', 'keyboard', 'degrees'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'diminished',

							messageKey: 'mini_quiz_chords_consonance_q2_diminished'
						},
						{
							id: 'major',

							messageKey: 'mini_quiz_chords_consonance_q2_major'
						},
						{
							id: 'minor',

							messageKey: 'mini_quiz_chords_consonance_q2_minor'
						}
					]
				}
			},
			{
				id: 'chords-consonance-triad',
				topicId: 'chords-consonance',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'quiz_chords_consonance_triad_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_consonance_triad_prompt',
						options: [
							{
								id: 'overtones',

								messageKey: 'quiz_chords_consonance_triad_option_overtones'
							},
							{
								id: 'loudness',

								messageKey: 'quiz_chords_consonance_triad_option_loudness'
							},
							{
								id: 'duration',

								messageKey: 'quiz_chords_consonance_triad_option_duration'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'overtones'
				},
				representations: ['audio', 'keyboard', 'degrees'],
				parameters: {
					conceptId: 'chords-consonance-triad',
					level: 4,
					kind: 'choice',
					options: [
						{
							id: 'overtones',

							messageKey: 'quiz_chords_consonance_triad_option_overtones'
						},
						{
							id: 'loudness',

							messageKey: 'quiz_chords_consonance_triad_option_loudness'
						},
						{
							id: 'duration',

							messageKey: 'quiz_chords_consonance_triad_option_duration'
						}
					]
				}
			},
			{
				id: 'chords-consonance-roughness',
				topicId: 'chords-consonance',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'quiz_chords_consonance_roughness_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_consonance_roughness_prompt',
						options: [
							{
								id: 'diminished',

								messageKey: 'quiz_chords_consonance_roughness_option_diminished'
							},
							{
								id: 'major',

								messageKey: 'quiz_chords_consonance_roughness_option_major'
							},
							{
								id: 'minor',

								messageKey: 'quiz_chords_consonance_roughness_option_minor'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'diminished'
				},
				representations: ['audio', 'keyboard', 'degrees'],
				parameters: {
					conceptId: 'chords-consonance-roughness',
					level: 4,
					kind: 'choice',
					options: [
						{
							id: 'diminished',

							messageKey: 'quiz_chords_consonance_roughness_option_diminished'
						},
						{
							id: 'major',

							messageKey: 'quiz_chords_consonance_roughness_option_major'
						},
						{
							id: 'minor',

							messageKey: 'quiz_chords_consonance_roughness_option_minor'
						}
					]
				}
			},
			{
				id: 'chords-consonance-roughness~2',
				topicId: 'chords-consonance',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'quiz_chords_consonance_roughness_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_consonance_roughness_prompt',
						options: [
							{
								id: 'diminished',

								messageKey: 'quiz_chords_consonance_roughness_option_diminished'
							},
							{
								id: 'major',

								messageKey: 'quiz_chords_consonance_roughness_option_major'
							},
							{
								id: 'minor',

								messageKey: 'quiz_chords_consonance_roughness_option_minor'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'diminished'
				},
				representations: ['audio', 'keyboard', 'degrees'],
				parameters: {
					conceptId: 'chords-consonance-roughness',
					level: 4,
					kind: 'choice',
					options: [
						{
							id: 'diminished',

							messageKey: 'quiz_chords_consonance_roughness_option_diminished'
						},
						{
							id: 'major',

							messageKey: 'quiz_chords_consonance_roughness_option_major'
						},
						{
							id: 'minor',

							messageKey: 'quiz_chords_consonance_roughness_option_minor'
						}
					]
				}
			},
			{
				id: 'chords-consonance-triad~3',
				topicId: 'chords-consonance',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'quiz_chords_consonance_triad_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_consonance_triad_prompt',
						options: [
							{
								id: 'overtones',

								messageKey: 'quiz_chords_consonance_triad_option_overtones'
							},
							{
								id: 'loudness',

								messageKey: 'quiz_chords_consonance_triad_option_loudness'
							},
							{
								id: 'duration',

								messageKey: 'quiz_chords_consonance_triad_option_duration'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'overtones'
				},
				representations: ['audio', 'keyboard', 'degrees'],
				parameters: {
					conceptId: 'chords-consonance-triad',
					level: 4,
					kind: 'choice',
					options: [
						{
							id: 'overtones',

							messageKey: 'quiz_chords_consonance_triad_option_overtones'
						},
						{
							id: 'loudness',

							messageKey: 'quiz_chords_consonance_triad_option_loudness'
						},
						{
							id: 'duration',

							messageKey: 'quiz_chords_consonance_triad_option_duration'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
