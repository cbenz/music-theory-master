import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'chords-consonance',
	parentId: 'chords-section',
	title: 'Chord consonance and colour',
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
				text: 'Why does a major triad sound consonant? Its notes share many overtones, so their partials reinforce each other and produce less roughness. Compare C major with C diminished: the diminished fifth is rougher and pulls toward resolution. Listen to both.',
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
						text: 'Why does a major triad sound consonant?',
						messageKey: 'mini_quiz_chords_consonance_q1',
						payload: {
							options: [
								{
									id: 'overtones',
									text: 'Its notes share many overtones',
									messageKey: 'mini_quiz_chords_consonance_q1_overtones'
								},
								{
									id: 'loudness',
									text: 'Its notes have equal loudness',
									messageKey: 'mini_quiz_chords_consonance_q1_loudness'
								},
								{
									id: 'duration',
									text: 'Its notes have the same duration',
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
								text: 'Its notes share many overtones',
								messageKey: 'mini_quiz_chords_consonance_q1_overtones'
							},
							{
								id: 'loudness',
								text: 'Its notes have equal loudness',
								messageKey: 'mini_quiz_chords_consonance_q1_loudness'
							},
							{
								id: 'duration',
								text: 'Its notes have the same duration',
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
				text: 'Consonance and dissonance also depend on context and culture: a dominant seventh chord sounds tense in a cadence but stable in a blues. Switch representation and listen to how each chord quality changes the colour.',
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
						text: 'Which triad contains a clashing tritone between its root and fifth?',
						messageKey: 'mini_quiz_chords_consonance_q2',
						payload: {
							options: [
								{
									id: 'diminished',
									text: 'A diminished triad',
									messageKey: 'mini_quiz_chords_consonance_q2_diminished'
								},
								{
									id: 'major',
									text: 'A major triad',
									messageKey: 'mini_quiz_chords_consonance_q2_major'
								},
								{
									id: 'minor',
									text: 'A minor triad',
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
								text: 'A diminished triad',
								messageKey: 'mini_quiz_chords_consonance_q2_diminished'
							},
							{
								id: 'major',
								text: 'A major triad',
								messageKey: 'mini_quiz_chords_consonance_q2_major'
							},
							{
								id: 'minor',
								text: 'A minor triad',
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
					text: 'Why does a major triad sound consonant?',
					messageKey: 'mini_quiz_chords_consonance_q1',
					payload: {
						options: [
							{
								id: 'overtones',
								text: 'Its notes share many overtones',
								messageKey: 'mini_quiz_chords_consonance_q1_overtones'
							},
							{
								id: 'loudness',
								text: 'Its notes have equal loudness',
								messageKey: 'mini_quiz_chords_consonance_q1_loudness'
							},
							{
								id: 'duration',
								text: 'Its notes have the same duration',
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
							text: 'Its notes share many overtones',
							messageKey: 'mini_quiz_chords_consonance_q1_overtones'
						},
						{
							id: 'loudness',
							text: 'Its notes have equal loudness',
							messageKey: 'mini_quiz_chords_consonance_q1_loudness'
						},
						{
							id: 'duration',
							text: 'Its notes have the same duration',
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
					text: 'Which triad contains a clashing tritone between its root and fifth?',
					messageKey: 'mini_quiz_chords_consonance_q2',
					payload: {
						options: [
							{
								id: 'diminished',
								text: 'A diminished triad',
								messageKey: 'mini_quiz_chords_consonance_q2_diminished'
							},
							{
								id: 'major',
								text: 'A major triad',
								messageKey: 'mini_quiz_chords_consonance_q2_major'
							},
							{
								id: 'minor',
								text: 'A minor triad',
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
							text: 'A diminished triad',
							messageKey: 'mini_quiz_chords_consonance_q2_diminished'
						},
						{
							id: 'major',
							text: 'A major triad',
							messageKey: 'mini_quiz_chords_consonance_q2_major'
						},
						{
							id: 'minor',
							text: 'A minor triad',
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
					text: 'Why does a major triad sound consonant?',
					messageKey: 'quiz_chords_consonance_triad_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_consonance_triad_prompt',
						options: [
							{
								id: 'overtones',
								text: 'Its notes share many overtones',
								messageKey: 'quiz_chords_consonance_triad_option_overtones'
							},
							{
								id: 'loudness',
								text: 'Its notes are equally loud',
								messageKey: 'quiz_chords_consonance_triad_option_loudness'
							},
							{
								id: 'duration',
								text: 'Its notes have the same duration',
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
							text: 'Its notes share many overtones',
							messageKey: 'quiz_chords_consonance_triad_option_overtones'
						},
						{
							id: 'loudness',
							text: 'Its notes are equally loud',
							messageKey: 'quiz_chords_consonance_triad_option_loudness'
						},
						{
							id: 'duration',
							text: 'Its notes have the same duration',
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
					text: 'Which chord quality contains a clashing tritone between root and fifth?',
					messageKey: 'quiz_chords_consonance_roughness_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_consonance_roughness_prompt',
						options: [
							{
								id: 'diminished',
								text: 'A diminished triad',
								messageKey: 'quiz_chords_consonance_roughness_option_diminished'
							},
							{
								id: 'major',
								text: 'A major triad',
								messageKey: 'quiz_chords_consonance_roughness_option_major'
							},
							{
								id: 'minor',
								text: 'A minor triad',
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
							text: 'A diminished triad',
							messageKey: 'quiz_chords_consonance_roughness_option_diminished'
						},
						{
							id: 'major',
							text: 'A major triad',
							messageKey: 'quiz_chords_consonance_roughness_option_major'
						},
						{
							id: 'minor',
							text: 'A minor triad',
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
					text: 'Which chord quality contains a clashing tritone between root and fifth?',
					messageKey: 'quiz_chords_consonance_roughness_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_consonance_roughness_prompt',
						options: [
							{
								id: 'diminished',
								text: 'A diminished triad',
								messageKey: 'quiz_chords_consonance_roughness_option_diminished'
							},
							{
								id: 'major',
								text: 'A major triad',
								messageKey: 'quiz_chords_consonance_roughness_option_major'
							},
							{
								id: 'minor',
								text: 'A minor triad',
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
							text: 'A diminished triad',
							messageKey: 'quiz_chords_consonance_roughness_option_diminished'
						},
						{
							id: 'major',
							text: 'A major triad',
							messageKey: 'quiz_chords_consonance_roughness_option_major'
						},
						{
							id: 'minor',
							text: 'A minor triad',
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
					text: 'Why does a major triad sound consonant?',
					messageKey: 'quiz_chords_consonance_triad_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_chords_consonance_triad_prompt',
						options: [
							{
								id: 'overtones',
								text: 'Its notes share many overtones',
								messageKey: 'quiz_chords_consonance_triad_option_overtones'
							},
							{
								id: 'loudness',
								text: 'Its notes are equally loud',
								messageKey: 'quiz_chords_consonance_triad_option_loudness'
							},
							{
								id: 'duration',
								text: 'Its notes have the same duration',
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
							text: 'Its notes share many overtones',
							messageKey: 'quiz_chords_consonance_triad_option_overtones'
						},
						{
							id: 'loudness',
							text: 'Its notes are equally loud',
							messageKey: 'quiz_chords_consonance_triad_option_loudness'
						},
						{
							id: 'duration',
							text: 'Its notes have the same duration',
							messageKey: 'quiz_chords_consonance_triad_option_duration'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
