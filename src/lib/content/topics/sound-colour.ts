import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'sound-colour',
	parentId: 'sound-acoustics',
	title: 'Amplitude, timbre and interference',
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
				text: 'Amplitude is how far the air moves back and forth, and we hear it as loudness. Timbre is what makes a piano and a flute sound different even when they play the same pitch: their waveforms have different shapes. Play the oscillator, change its waveform and amplitude, and watch the waveform and spectrum change with the sound.',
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
						text: 'What changes when you increase the amplitude of a sound wave?',
						messageKey: 'mini_quiz_sound_colour_q1',
						payload: {
							options: [
								{
									id: 'louder',
									text: 'It sounds louder',
									messageKey: 'mini_quiz_sound_colour_q1_louder'
								},
								{
									id: 'higher',
									text: 'It sounds higher',
									messageKey: 'mini_quiz_sound_colour_q1_higher'
								},
								{
									id: 'longer',
									text: 'It lasts longer',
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
								text: 'It sounds louder',
								messageKey: 'mini_quiz_sound_colour_q1_louder'
							},
							{
								id: 'higher',
								text: 'It sounds higher',
								messageKey: 'mini_quiz_sound_colour_q1_higher'
							},
							{
								id: 'longer',
								text: 'It lasts longer',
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
				text: 'Most musical sounds contain a fundamental frequency plus harmonics at whole-number multiples of it (2x, 3x, 4x...). The spectrum shows those harmonics as separate peaks, and the balance between them shapes the timbre. Compare a sine wave, which has a single peak, with a sawtooth wave, which spreads energy across many harmonics.',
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
						text: 'What are the harmonics of a periodic sound?',
						messageKey: 'mini_quiz_sound_colour_q2',
						payload: {
							options: [
								{
									id: 'multiples',
									text: 'Whole-number multiples of the fundamental',
									messageKey: 'mini_quiz_sound_colour_q2_multiples'
								},
								{
									id: 'random',
									text: 'Random frequencies unrelated to the fundamental',
									messageKey: 'mini_quiz_sound_colour_q2_random'
								},
								{
									id: 'subharmonics',
									text: 'Only frequencies below the fundamental',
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
								text: 'Whole-number multiples of the fundamental',
								messageKey: 'mini_quiz_sound_colour_q2_multiples'
							},
							{
								id: 'random',
								text: 'Random frequencies unrelated to the fundamental',
								messageKey: 'mini_quiz_sound_colour_q2_random'
							},
							{
								id: 'subharmonics',
								text: 'Only frequencies below the fundamental',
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
				text: 'Play two oscillators at once. When their frequencies are close, the waves drift in and out of phase: they add together and cancel, and you hear slow beating. This interference is the physical reason two mistuned strings sound rough. Move one oscillator slightly and watch the combined waveform and spectrum change.',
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
						text: 'Two oscillators at slightly different frequencies play together. What do you hear?',
						messageKey: 'mini_quiz_sound_colour_q3',
						payload: {
							options: [
								{
									id: 'beating',
									text: 'Slow beating from interference',
									messageKey: 'mini_quiz_sound_colour_q3_beating'
								},
								{
									id: 'silence',
									text: 'Silence',
									messageKey: 'mini_quiz_sound_colour_q3_silence'
								},
								{
									id: 'pure',
									text: 'One completely steady pitch',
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
								text: 'Slow beating from interference',
								messageKey: 'mini_quiz_sound_colour_q3_beating'
							},
							{
								id: 'silence',
								text: 'Silence',
								messageKey: 'mini_quiz_sound_colour_q3_silence'
							},
							{
								id: 'pure',
								text: 'One completely steady pitch',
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
					text: 'What changes when you increase the amplitude of a sound wave?',
					messageKey: 'mini_quiz_sound_colour_q1',
					payload: {
						options: [
							{
								id: 'louder',
								text: 'It sounds louder',
								messageKey: 'mini_quiz_sound_colour_q1_louder'
							},
							{
								id: 'higher',
								text: 'It sounds higher',
								messageKey: 'mini_quiz_sound_colour_q1_higher'
							},
							{
								id: 'longer',
								text: 'It lasts longer',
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
							text: 'It sounds louder',
							messageKey: 'mini_quiz_sound_colour_q1_louder'
						},
						{
							id: 'higher',
							text: 'It sounds higher',
							messageKey: 'mini_quiz_sound_colour_q1_higher'
						},
						{
							id: 'longer',
							text: 'It lasts longer',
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
					text: 'What are the harmonics of a periodic sound?',
					messageKey: 'mini_quiz_sound_colour_q2',
					payload: {
						options: [
							{
								id: 'multiples',
								text: 'Whole-number multiples of the fundamental',
								messageKey: 'mini_quiz_sound_colour_q2_multiples'
							},
							{
								id: 'random',
								text: 'Random frequencies unrelated to the fundamental',
								messageKey: 'mini_quiz_sound_colour_q2_random'
							},
							{
								id: 'subharmonics',
								text: 'Only frequencies below the fundamental',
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
							text: 'Whole-number multiples of the fundamental',
							messageKey: 'mini_quiz_sound_colour_q2_multiples'
						},
						{
							id: 'random',
							text: 'Random frequencies unrelated to the fundamental',
							messageKey: 'mini_quiz_sound_colour_q2_random'
						},
						{
							id: 'subharmonics',
							text: 'Only frequencies below the fundamental',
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
					text: 'Two oscillators at slightly different frequencies play together. What do you hear?',
					messageKey: 'mini_quiz_sound_colour_q3',
					payload: {
						options: [
							{
								id: 'beating',
								text: 'Slow beating from interference',
								messageKey: 'mini_quiz_sound_colour_q3_beating'
							},
							{
								id: 'silence',
								text: 'Silence',
								messageKey: 'mini_quiz_sound_colour_q3_silence'
							},
							{
								id: 'pure',
								text: 'One completely steady pitch',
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
							text: 'Slow beating from interference',
							messageKey: 'mini_quiz_sound_colour_q3_beating'
						},
						{
							id: 'silence',
							text: 'Silence',
							messageKey: 'mini_quiz_sound_colour_q3_silence'
						},
						{
							id: 'pure',
							text: 'One completely steady pitch',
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
					text: 'Which view shows how a sound wave changes over time?',
					messageKey: 'quiz_sound_waveform_time_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_sound_waveform_time_prompt',
						options: [
							{
								id: 'waveform',
								text: 'The waveform',
								messageKey: 'quiz_sound_waveform_time_option_waveform'
							},
							{
								id: 'spectrum',
								text: 'The spectrum',
								messageKey: 'quiz_sound_waveform_time_option_spectrum'
							},
							{
								id: 'staff',
								text: 'The staff',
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
							text: 'The waveform',
							messageKey: 'quiz_sound_waveform_time_option_waveform'
						},
						{
							id: 'spectrum',
							text: 'The spectrum',
							messageKey: 'quiz_sound_waveform_time_option_spectrum'
						},
						{
							id: 'staff',
							text: 'The staff',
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
					text: 'Two instruments play the same frequency. What differs when their waveforms differ?',
					messageKey: 'quiz_sound_timbre_same_pitch_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_sound_timbre_same_pitch_prompt',
						options: [
							{
								id: 'timbre',
								text: 'Their timbre',
								messageKey: 'quiz_sound_timbre_same_pitch_option_timbre'
							},
							{
								id: 'pitch',
								text: 'Their pitch',
								messageKey: 'quiz_sound_timbre_same_pitch_option_pitch'
							},
							{
								id: 'duration',
								text: 'Their duration',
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
							text: 'Their timbre',
							messageKey: 'quiz_sound_timbre_same_pitch_option_timbre'
						},
						{
							id: 'pitch',
							text: 'Their pitch',
							messageKey: 'quiz_sound_timbre_same_pitch_option_pitch'
						},
						{
							id: 'duration',
							text: 'Their duration',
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
					text: 'Which view shows the frequencies contained in a sound?',
					messageKey: 'quiz_sound_spectrum_frequency_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_sound_spectrum_frequency_prompt',
						options: [
							{
								id: 'spectrum',
								text: 'The spectrum',
								messageKey: 'quiz_sound_spectrum_frequency_option_spectrum'
							},
							{
								id: 'waveform',
								text: 'The waveform',
								messageKey: 'quiz_sound_spectrum_frequency_option_waveform'
							},
							{
								id: 'keyboard',
								text: 'The keyboard',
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
							text: 'The spectrum',
							messageKey: 'quiz_sound_spectrum_frequency_option_spectrum'
						},
						{
							id: 'waveform',
							text: 'The waveform',
							messageKey: 'quiz_sound_spectrum_frequency_option_waveform'
						},
						{
							id: 'keyboard',
							text: 'The keyboard',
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
					text: 'What are the harmonics of a periodic sound?',
					messageKey: 'quiz_sound_harmonics_multiples_prompt',
					payload: {
						kind: 'concept-choice',
						promptKey: 'quiz_sound_harmonics_multiples_prompt',
						options: [
							{
								id: 'multiples',
								text: 'Whole-number multiples of the fundamental',
								messageKey: 'quiz_sound_harmonics_multiples_option_multiples'
							},
							{
								id: 'random',
								text: 'Random unrelated frequencies',
								messageKey: 'quiz_sound_harmonics_multiples_option_random'
							},
							{
								id: 'below',
								text: 'Frequencies below the fundamental',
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
							text: 'Whole-number multiples of the fundamental',
							messageKey: 'quiz_sound_harmonics_multiples_option_multiples'
						},
						{
							id: 'random',
							text: 'Random unrelated frequencies',
							messageKey: 'quiz_sound_harmonics_multiples_option_random'
						},
						{
							id: 'below',
							text: 'Frequencies below the fundamental',
							messageKey: 'quiz_sound_harmonics_multiples_option_below'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
