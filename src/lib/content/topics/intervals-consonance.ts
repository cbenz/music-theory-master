import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'intervals-consonance',
	parentId: 'intervals-section',
	title: 'Consonance and beating',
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
				text: 'On the psychoacoustic layer, consonance describes how smooth or rough an interval sounds. Two frequencies that are very close overlap in the inner ear and produce slow beats and roughness; wider simple ratios feel more stable. Listen to a perfect fifth and notice how little it beats.',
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
						text: 'Two close frequencies played together create slow beats because of what?',
						messageKey: 'mini_quiz_intervals_consonance_q1',
						payload: {
							options: [
								{
									id: 'interference',
									text: 'Wave interference',
									messageKey: 'mini_quiz_intervals_consonance_q1_interference'
								},
								{
									id: 'loudness',
									text: 'Higher loudness',
									messageKey: 'mini_quiz_intervals_consonance_q1_loudness'
								},
								{
									id: 'octave',
									text: 'An octave shift',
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
								text: 'Wave interference',
								messageKey: 'mini_quiz_intervals_consonance_q1_interference'
							},
							{
								id: 'loudness',
								text: 'Higher loudness',
								messageKey: 'mini_quiz_intervals_consonance_q1_loudness'
							},
							{
								id: 'octave',
								text: 'An octave shift',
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
				text: 'Consonance is not one fixed ranking across cultures and contexts, but octaves and fifths are widely heard as stable while seconds and tritones sound tenser in isolation. Switch to the chromatic circle to see the interval distance and listen again.',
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
						text: 'Which interval is usually heard as the most stable in isolation?',
						messageKey: 'mini_quiz_intervals_consonance_q2',
						payload: {
							options: [
								{
									id: 'octave',
									text: 'An octave',
									messageKey: 'mini_quiz_intervals_consonance_q2_octave'
								},
								{
									id: 'tritone',
									text: 'A tritone',
									messageKey: 'mini_quiz_intervals_consonance_q2_tritone'
								},
								{
									id: 'minor-second',
									text: 'A minor second',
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
								text: 'An octave',
								messageKey: 'mini_quiz_intervals_consonance_q2_octave'
							},
							{
								id: 'tritone',
								text: 'A tritone',
								messageKey: 'mini_quiz_intervals_consonance_q2_tritone'
							},
							{
								id: 'minor-second',
								text: 'A minor second',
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
					text: 'Two close frequencies played together create slow beats because of what?',
					messageKey: 'mini_quiz_intervals_consonance_q1',
					payload: {
						options: [
							{
								id: 'interference',
								text: 'Wave interference',
								messageKey: 'mini_quiz_intervals_consonance_q1_interference'
							},
							{
								id: 'loudness',
								text: 'Higher loudness',
								messageKey: 'mini_quiz_intervals_consonance_q1_loudness'
							},
							{
								id: 'octave',
								text: 'An octave shift',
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
							text: 'Wave interference',
							messageKey: 'mini_quiz_intervals_consonance_q1_interference'
						},
						{
							id: 'loudness',
							text: 'Higher loudness',
							messageKey: 'mini_quiz_intervals_consonance_q1_loudness'
						},
						{
							id: 'octave',
							text: 'An octave shift',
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
					text: 'Which interval is usually heard as the most stable in isolation?',
					messageKey: 'mini_quiz_intervals_consonance_q2',
					payload: {
						options: [
							{
								id: 'octave',
								text: 'An octave',
								messageKey: 'mini_quiz_intervals_consonance_q2_octave'
							},
							{
								id: 'tritone',
								text: 'A tritone',
								messageKey: 'mini_quiz_intervals_consonance_q2_tritone'
							},
							{
								id: 'minor-second',
								text: 'A minor second',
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
							text: 'An octave',
							messageKey: 'mini_quiz_intervals_consonance_q2_octave'
						},
						{
							id: 'tritone',
							text: 'A tritone',
							messageKey: 'mini_quiz_intervals_consonance_q2_tritone'
						},
						{
							id: 'minor-second',
							text: 'A minor second',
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
					text: 'Two close frequencies played together produce slow beats. Why?',
					messageKey: 'quiz_intervals_consonance_beating_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_intervals_consonance_beating_prompt',
						options: [
							{
								id: 'interference',
								text: 'Their waves interfere constructively and destructively',
								messageKey: 'quiz_intervals_consonance_beating_option_interference'
							},
							{
								id: 'louder',
								text: 'The second wave simply adds volume',
								messageKey: 'quiz_intervals_consonance_beating_option_louder'
							},
							{
								id: 'pitch',
								text: 'The pitch drops by an octave',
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
							text: 'Their waves interfere constructively and destructively',
							messageKey: 'quiz_intervals_consonance_beating_option_interference'
						},
						{
							id: 'louder',
							text: 'The second wave simply adds volume',
							messageKey: 'quiz_intervals_consonance_beating_option_louder'
						},
						{
							id: 'pitch',
							text: 'The pitch drops by an octave',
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
					text: 'Which interval is generally heard as most consonant in isolation?',
					messageKey: 'quiz_intervals_consonance_roughness_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_intervals_consonance_roughness_prompt',
						options: [
							{
								id: 'octave',
								text: 'An octave',
								messageKey: 'quiz_intervals_consonance_roughness_option_octave'
							},
							{
								id: 'second',
								text: 'A minor second',
								messageKey: 'quiz_intervals_consonance_roughness_option_second'
							},
							{
								id: 'tritone',
								text: 'A tritone',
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
							text: 'An octave',
							messageKey: 'quiz_intervals_consonance_roughness_option_octave'
						},
						{
							id: 'second',
							text: 'A minor second',
							messageKey: 'quiz_intervals_consonance_roughness_option_second'
						},
						{
							id: 'tritone',
							text: 'A tritone',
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
					text: 'Which interval is generally heard as most consonant in isolation?',
					messageKey: 'quiz_intervals_consonance_roughness_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_intervals_consonance_roughness_prompt',
						options: [
							{
								id: 'octave',
								text: 'An octave',
								messageKey: 'quiz_intervals_consonance_roughness_option_octave'
							},
							{
								id: 'second',
								text: 'A minor second',
								messageKey: 'quiz_intervals_consonance_roughness_option_second'
							},
							{
								id: 'tritone',
								text: 'A tritone',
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
							text: 'An octave',
							messageKey: 'quiz_intervals_consonance_roughness_option_octave'
						},
						{
							id: 'second',
							text: 'A minor second',
							messageKey: 'quiz_intervals_consonance_roughness_option_second'
						},
						{
							id: 'tritone',
							text: 'A tritone',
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
					text: 'Two close frequencies played together produce slow beats. Why?',
					messageKey: 'quiz_intervals_consonance_beating_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_intervals_consonance_beating_prompt',
						options: [
							{
								id: 'interference',
								text: 'Their waves interfere constructively and destructively',
								messageKey: 'quiz_intervals_consonance_beating_option_interference'
							},
							{
								id: 'louder',
								text: 'The second wave simply adds volume',
								messageKey: 'quiz_intervals_consonance_beating_option_louder'
							},
							{
								id: 'pitch',
								text: 'The pitch drops by an octave',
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
							text: 'Their waves interfere constructively and destructively',
							messageKey: 'quiz_intervals_consonance_beating_option_interference'
						},
						{
							id: 'louder',
							text: 'The second wave simply adds volume',
							messageKey: 'quiz_intervals_consonance_beating_option_louder'
						},
						{
							id: 'pitch',
							text: 'The pitch drops by an octave',
							messageKey: 'quiz_intervals_consonance_beating_option_pitch'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
