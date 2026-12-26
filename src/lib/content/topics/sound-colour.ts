import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'sound-colour',
	parentId: 'sound-acoustics',

	titleKey: 'activity_tutorial_sound_colour',
	draft: true,
	activity: {
		id: 'tutorial-sound-colour',
		titleKey: 'activity_tutorial_sound_colour',
		descriptionKey: 'tutorial_sound_colour_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'sound-colour-amplitude-timbre',
			body: {
				messageKey: 'tutorial_sound_colour_step_amplitude_text'
			},
			blocks: [
				{
					kind: 'sound-lab',
					mode: 'timbre',
					frequencyA: 220,
					frequencyB: 440
				},
				{
					kind: 'envelope',
					preset: 'piano',
					frequency: 330
				}
			],
			representations: ['waveform', 'spectrum', 'audio'],
			checkpoint: {
				question: {
					id: 'sound-colour-amplitude-timbre-checkpoint',
					topicId: 'sound-colour',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'mini_quiz_sound_colour_q1',
						payload: {
							options: [
								{
									id: 'louder',

									messageKey: 'mini_quiz_sound_colour_q1_louder'
								},
								{
									id: 'higher',

									messageKey: 'mini_quiz_sound_colour_q1_higher'
								},
								{
									id: 'longer',

									messageKey: 'mini_quiz_sound_colour_q1_longer'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: 'louder'
					},
					representations: ['waveform', 'spectrum', 'audio'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'louder',

								messageKey: 'mini_quiz_sound_colour_q1_louder'
							},
							{
								id: 'higher',

								messageKey: 'mini_quiz_sound_colour_q1_higher'
							},
							{
								id: 'longer',

								messageKey: 'mini_quiz_sound_colour_q1_longer'
							}
						]
					}
				}
			}
		},
		{
			id: 'sound-colour-harmonics',
			body: {
				messageKey: 'tutorial_sound_colour_step_harmonics_text'
			},
			blocks: [
				{
					kind: 'sound-lab',
					mode: 'harmonics',
					frequencyA: 220,
					frequencyB: 440
				}
			],
			representations: ['waveform', 'spectrum', 'audio'],
			checkpoint: {
				question: {
					id: 'sound-colour-harmonics-checkpoint',
					topicId: 'sound-colour',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'mini_quiz_sound_colour_q2',
						payload: {
							options: [
								{
									id: 'multiples',

									messageKey: 'mini_quiz_sound_colour_q2_multiples'
								},
								{
									id: 'random',

									messageKey: 'mini_quiz_sound_colour_q2_random'
								},
								{
									id: 'subharmonics',

									messageKey: 'mini_quiz_sound_colour_q2_subharmonics'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: 'multiples'
					},
					representations: ['waveform', 'spectrum', 'audio'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'multiples',

								messageKey: 'mini_quiz_sound_colour_q2_multiples'
							},
							{
								id: 'random',

								messageKey: 'mini_quiz_sound_colour_q2_random'
							},
							{
								id: 'subharmonics',

								messageKey: 'mini_quiz_sound_colour_q2_subharmonics'
							}
						]
					}
				}
			}
		},
		{
			id: 'sound-colour-interference',
			body: {
				messageKey: 'tutorial_sound_colour_step_interference_text'
			},
			blocks: [
				{
					kind: 'sound-lab',
					mode: 'interference',
					frequencyA: 440,
					frequencyB: 444
				}
			],
			representations: ['waveform', 'spectrum', 'audio'],
			checkpoint: {
				question: {
					id: 'sound-colour-interference-checkpoint',
					topicId: 'sound-colour',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'mini_quiz_sound_colour_q3',
						payload: {
							options: [
								{
									id: 'beating',

									messageKey: 'mini_quiz_sound_colour_q3_beating'
								},
								{
									id: 'silence',

									messageKey: 'mini_quiz_sound_colour_q3_silence'
								},
								{
									id: 'pure',

									messageKey: 'mini_quiz_sound_colour_q3_pure'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: 'beating'
					},
					representations: ['waveform', 'spectrum', 'audio'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'beating',

								messageKey: 'mini_quiz_sound_colour_q3_beating'
							},
							{
								id: 'silence',

								messageKey: 'mini_quiz_sound_colour_q3_silence'
							},
							{
								id: 'pure',

								messageKey: 'mini_quiz_sound_colour_q3_pure'
							}
						]
					}
				}
			}
		}
	],
	quiz: {
		length: 7,
		difficulty: 'medium',
		kind: 'draft',
		questions: [
			{
				id: 'sound-colour-q1',
				topicId: 'sound-colour',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'mini_quiz_sound_colour_q1',
					payload: {
						options: [
							{
								id: 'louder',

								messageKey: 'mini_quiz_sound_colour_q1_louder'
							},
							{
								id: 'higher',

								messageKey: 'mini_quiz_sound_colour_q1_higher'
							},
							{
								id: 'longer',

								messageKey: 'mini_quiz_sound_colour_q1_longer'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'louder'
				},
				representations: ['waveform', 'spectrum', 'audio'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'louder',

							messageKey: 'mini_quiz_sound_colour_q1_louder'
						},
						{
							id: 'higher',

							messageKey: 'mini_quiz_sound_colour_q1_higher'
						},
						{
							id: 'longer',

							messageKey: 'mini_quiz_sound_colour_q1_longer'
						}
					]
				}
			},
			{
				id: 'sound-colour-q2',
				topicId: 'sound-colour',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'mini_quiz_sound_colour_q2',
					payload: {
						options: [
							{
								id: 'multiples',

								messageKey: 'mini_quiz_sound_colour_q2_multiples'
							},
							{
								id: 'random',

								messageKey: 'mini_quiz_sound_colour_q2_random'
							},
							{
								id: 'subharmonics',

								messageKey: 'mini_quiz_sound_colour_q2_subharmonics'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'multiples'
				},
				representations: ['waveform', 'spectrum', 'audio'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'multiples',

							messageKey: 'mini_quiz_sound_colour_q2_multiples'
						},
						{
							id: 'random',

							messageKey: 'mini_quiz_sound_colour_q2_random'
						},
						{
							id: 'subharmonics',

							messageKey: 'mini_quiz_sound_colour_q2_subharmonics'
						}
					]
				}
			},
			{
				id: 'sound-colour-q3',
				topicId: 'sound-colour',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'mini_quiz_sound_colour_q3',
					payload: {
						options: [
							{
								id: 'beating',

								messageKey: 'mini_quiz_sound_colour_q3_beating'
							},
							{
								id: 'silence',

								messageKey: 'mini_quiz_sound_colour_q3_silence'
							},
							{
								id: 'pure',

								messageKey: 'mini_quiz_sound_colour_q3_pure'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'beating'
				},
				representations: ['waveform', 'spectrum', 'audio'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'beating',

							messageKey: 'mini_quiz_sound_colour_q3_beating'
						},
						{
							id: 'silence',

							messageKey: 'mini_quiz_sound_colour_q3_silence'
						},
						{
							id: 'pure',

							messageKey: 'mini_quiz_sound_colour_q3_pure'
						}
					]
				}
			},
			{
				id: 'sound-waveform-time',
				topicId: 'sound-colour',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'quiz_sound_waveform_time_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_sound_waveform_time_prompt',
						options: [
							{
								id: 'waveform',

								messageKey: 'quiz_sound_waveform_time_option_waveform'
							},
							{
								id: 'spectrum',

								messageKey: 'quiz_sound_waveform_time_option_spectrum'
							},
							{
								id: 'staff',

								messageKey: 'quiz_sound_waveform_time_option_staff'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'waveform'
				},
				representations: ['audio', 'waveform', 'spectrum'],
				parameters: {
					conceptId: 'sound-waveform-time',
					level: 1,
					kind: 'choice',
					options: [
						{
							id: 'waveform',

							messageKey: 'quiz_sound_waveform_time_option_waveform'
						},
						{
							id: 'spectrum',

							messageKey: 'quiz_sound_waveform_time_option_spectrum'
						},
						{
							id: 'staff',

							messageKey: 'quiz_sound_waveform_time_option_staff'
						}
					]
				}
			},
			{
				id: 'sound-timbre-same-pitch',
				topicId: 'sound-colour',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'quiz_sound_timbre_same_pitch_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_sound_timbre_same_pitch_prompt',
						options: [
							{
								id: 'timbre',

								messageKey: 'quiz_sound_timbre_same_pitch_option_timbre'
							},
							{
								id: 'pitch',

								messageKey: 'quiz_sound_timbre_same_pitch_option_pitch'
							},
							{
								id: 'duration',

								messageKey: 'quiz_sound_timbre_same_pitch_option_duration'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'timbre'
				},
				representations: ['audio', 'waveform', 'spectrum'],
				parameters: {
					conceptId: 'sound-timbre-same-pitch',
					level: 1,
					kind: 'choice',
					options: [
						{
							id: 'timbre',

							messageKey: 'quiz_sound_timbre_same_pitch_option_timbre'
						},
						{
							id: 'pitch',

							messageKey: 'quiz_sound_timbre_same_pitch_option_pitch'
						},
						{
							id: 'duration',

							messageKey: 'quiz_sound_timbre_same_pitch_option_duration'
						}
					]
				}
			},
			{
				id: 'sound-spectrum-frequency',
				topicId: 'sound-colour',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'quiz_sound_spectrum_frequency_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_sound_spectrum_frequency_prompt',
						options: [
							{
								id: 'spectrum',

								messageKey: 'quiz_sound_spectrum_frequency_option_spectrum'
							},
							{
								id: 'waveform',

								messageKey: 'quiz_sound_spectrum_frequency_option_waveform'
							},
							{
								id: 'keyboard',

								messageKey: 'quiz_sound_spectrum_frequency_option_keyboard'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'spectrum'
				},
				representations: ['audio', 'waveform', 'spectrum'],
				parameters: {
					conceptId: 'sound-spectrum-frequency',
					level: 1,
					kind: 'choice',
					options: [
						{
							id: 'spectrum',

							messageKey: 'quiz_sound_spectrum_frequency_option_spectrum'
						},
						{
							id: 'waveform',

							messageKey: 'quiz_sound_spectrum_frequency_option_waveform'
						},
						{
							id: 'keyboard',

							messageKey: 'quiz_sound_spectrum_frequency_option_keyboard'
						}
					]
				}
			},
			{
				id: 'sound-harmonics-multiples',
				topicId: 'sound-colour',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'quiz_sound_harmonics_multiples_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_sound_harmonics_multiples_prompt',
						options: [
							{
								id: 'multiples',

								messageKey: 'quiz_sound_harmonics_multiples_option_multiples'
							},
							{
								id: 'random',

								messageKey: 'quiz_sound_harmonics_multiples_option_random'
							},
							{
								id: 'below',

								messageKey: 'quiz_sound_harmonics_multiples_option_below'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'multiples'
				},
				representations: ['audio', 'waveform', 'spectrum'],
				parameters: {
					conceptId: 'sound-harmonics-multiples',
					level: 1,
					kind: 'choice',
					options: [
						{
							id: 'multiples',

							messageKey: 'quiz_sound_harmonics_multiples_option_multiples'
						},
						{
							id: 'random',

							messageKey: 'quiz_sound_harmonics_multiples_option_random'
						},
						{
							id: 'below',

							messageKey: 'quiz_sound_harmonics_multiples_option_below'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
