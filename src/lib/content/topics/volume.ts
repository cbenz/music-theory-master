import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'volume',
	parentId: 'sound-acoustics',
	title: 'Volume and amplitude',
	titleKey: 'volume_title',
	draft: true,
	activity: {
		id: 'activity-volume',
		titleKey: 'volume_activity_title',
		descriptionKey: 'volume_activity_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'volume-amplitude',
			title: {
				messageKey: 'volume_step_1_title'
			},
			body: {
				messageKey: 'volume_step_1_body'
			},
			instruction: {
				messageKey: 'volume_step_1_instruction'
			},
			blocks: [
				{
					kind: 'sound-properties',
					frequency: 440,
					amplitude: 0.5,
					waveform: 'sine'
				}
			],
			representations: ['waveform', 'audio'],
			checkpoint: {
				question: {
					id: 'volume-amplitude-checkpoint',
					topicId: 'volume',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'You increase the amplitude of a sound. What do you hear?',
						payload: {
							options: [
								{
									id: 'louder',
									text: 'It sounds louder',
									messageKey: 'content_opt_it_sounds_louder_416d2790'
								},
								{
									id: 'higher',
									text: 'It sounds higher',
									messageKey: 'content_opt_it_sounds_higher_c8fdb7f9'
								},
								{
									id: 'longer',
									text: 'It lasts longer',
									messageKey: 'content_opt_it_lasts_longer_223f2254'
								}
							]
						},
						messageKey: 'content_stmt_you_increase_the_amplitude_of_a_sound_wh_00463aba'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'louder'
					},
					representations: ['waveform', 'audio'],
					hint: {
						text: 'Amplitude controls loudness, not pitch.',
						messageKey: 'content_hint_amplitude_controls_loudness_not_pitch_43e3f8c1'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'louder',
								text: 'It sounds louder',
								messageKey: 'content_opt_it_sounds_louder_416d2790'
							},
							{
								id: 'higher',
								text: 'It sounds higher',
								messageKey: 'content_opt_it_sounds_higher_c8fdb7f9'
							},
							{
								id: 'longer',
								text: 'It lasts longer',
								messageKey: 'content_opt_it_lasts_longer_223f2254'
							}
						]
					}
				}
			}
		},
		{
			id: 'volume-compare',
			title: {
				messageKey: 'volume_step_2_title'
			},
			body: {
				messageKey: 'volume_step_2_body'
			},
			instruction: {
				messageKey: 'volume_step_2_instruction'
			},
			blocks: [
				{
					kind: 'sound-lab',
					mode: 'lab',
					preset: 'single',
					views: ['waveform', 'spectrum'],
					oscillators: [
						{
							id: 'a',
							frequency: 440,
							amplitude: 0.25,
							waveform: 'sine',
							phase: 0
						}
					]
				}
			],
			representations: ['waveform', 'spectrum', 'audio'],
			checkpoint: {
				question: {
					id: 'volume-compare-checkpoint',
					topicId: 'volume',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Which control changes loudness without changing pitch?',
						payload: {
							options: [
								{
									id: 'amplitude',
									text: 'Amplitude',
									messageKey: 'content_opt_amplitude_15b948e1'
								},
								{
									id: 'frequency',
									text: 'Frequency',
									messageKey: 'content_opt_frequency_89836a87'
								},
								{
									id: 'waveform',
									text: 'Waveform shape',
									messageKey: 'content_opt_waveform_shape_afafad6f'
								}
							]
						},
						messageKey: 'content_stmt_which_control_changes_loudness_without_c_d35baba1'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'amplitude'
					},
					representations: ['waveform', 'spectrum'],
					hint: {
						text: 'Frequency sets pitch; amplitude sets volume.',
						messageKey: 'content_hint_frequency_sets_pitch_amplitude_sets_volu_bcf6eaac'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'amplitude',
								text: 'Amplitude',
								messageKey: 'content_opt_amplitude_15b948e1'
							},
							{
								id: 'frequency',
								text: 'Frequency',
								messageKey: 'content_opt_frequency_89836a87'
							},
							{
								id: 'waveform',
								text: 'Waveform shape',
								messageKey: 'content_opt_waveform_shape_afafad6f'
							}
						]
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
				id: 'volume-q1',
				topicId: 'volume',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'You increase the amplitude of a sound. What do you hear?',
					payload: {
						options: [
							{
								id: 'louder',
								text: 'It sounds louder',
								messageKey: 'content_opt_it_sounds_louder_416d2790'
							},
							{
								id: 'higher',
								text: 'It sounds higher',
								messageKey: 'content_opt_it_sounds_higher_c8fdb7f9'
							},
							{
								id: 'longer',
								text: 'It lasts longer',
								messageKey: 'content_opt_it_lasts_longer_223f2254'
							}
						]
					},
					messageKey: 'content_stmt_you_increase_the_amplitude_of_a_sound_wh_00463aba'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'louder'
				},
				representations: ['waveform', 'audio'],
				hint: {
					text: 'Amplitude controls loudness, not pitch.',
					messageKey: 'content_hint_amplitude_controls_loudness_not_pitch_43e3f8c1'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'louder',
							text: 'It sounds louder',
							messageKey: 'content_opt_it_sounds_louder_416d2790'
						},
						{
							id: 'higher',
							text: 'It sounds higher',
							messageKey: 'content_opt_it_sounds_higher_c8fdb7f9'
						},
						{
							id: 'longer',
							text: 'It lasts longer',
							messageKey: 'content_opt_it_lasts_longer_223f2254'
						}
					]
				}
			},
			{
				id: 'volume-q2',
				topicId: 'volume',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'On a waveform, how do you recognise a louder sound of the same pitch?',
					payload: {
						options: [
							{
								id: 'taller',
								text: 'The wave rises higher and dips lower',
								messageKey: 'content_opt_the_wave_rises_higher_and_dips_lower_0a9a8b06'
							},
							{
								id: 'closer',
								text: 'The peaks are closer together',
								messageKey: 'content_opt_the_peaks_are_closer_together_d04bd5b9'
							},
							{
								id: 'wider',
								text: 'The wave fills more time',
								messageKey: 'content_opt_the_wave_fills_more_time_1ad95314'
							}
						]
					},
					messageKey: 'content_stmt_on_a_waveform_how_do_you_recognise_a_lou_4efd097f'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'taller'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'Larger amplitude means a taller waveform; pitch changes how close the peaks are.',
					messageKey: 'content_hint_larger_amplitude_means_a_taller_waveform_ee3b262c'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'taller',
							text: 'The wave rises higher and dips lower',
							messageKey: 'content_opt_the_wave_rises_higher_and_dips_lower_0a9a8b06'
						},
						{
							id: 'closer',
							text: 'The peaks are closer together',
							messageKey: 'content_opt_the_peaks_are_closer_together_d04bd5b9'
						},
						{
							id: 'wider',
							text: 'The wave fills more time',
							messageKey: 'content_opt_the_wave_fills_more_time_1ad95314'
						}
					]
				}
			},
			{
				id: 'volume-q3',
				topicId: 'volume',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which control changes loudness without changing pitch?',
					payload: {
						options: [
							{
								id: 'amplitude',
								text: 'Amplitude',
								messageKey: 'content_opt_amplitude_15b948e1'
							},
							{
								id: 'frequency',
								text: 'Frequency',
								messageKey: 'content_opt_frequency_89836a87'
							},
							{
								id: 'waveform',
								text: 'Waveform shape',
								messageKey: 'content_opt_waveform_shape_afafad6f'
							}
						]
					},
					messageKey: 'content_stmt_which_control_changes_loudness_without_c_d35baba1'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'amplitude'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'Frequency sets pitch; amplitude sets volume.',
					messageKey: 'content_hint_frequency_sets_pitch_amplitude_sets_volu_bcf6eaac'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'amplitude',
							text: 'Amplitude',
							messageKey: 'content_opt_amplitude_15b948e1'
						},
						{
							id: 'frequency',
							text: 'Frequency',
							messageKey: 'content_opt_frequency_89836a87'
						},
						{
							id: 'waveform',
							text: 'Waveform shape',
							messageKey: 'content_opt_waveform_shape_afafad6f'
						}
					]
				}
			},
			{
				id: 'volume-q4',
				topicId: 'volume',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'How is sound amplitude perceived?',
					payload: {
						options: [
							{
								id: 'loudness',
								text: 'As loudness',
								messageKey: 'content_opt_as_loudness_3b995108'
							},
							{
								id: 'pitch',
								text: 'As pitch',
								messageKey: 'content_opt_as_pitch_f882e305'
							},
							{
								id: 'timbre',
								text: 'As timbre',
								messageKey: 'content_opt_as_timbre_607efa26'
							}
						]
					},
					messageKey: 'content_stmt_how_is_sound_amplitude_perceived_c4963070'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'loudness'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'The ear translates physical amplitude into perceived loudness.',
					messageKey: 'content_hint_the_ear_translates_physical_amplitude_in_a66737dd'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'loudness',
							text: 'As loudness',
							messageKey: 'content_opt_as_loudness_3b995108'
						},
						{
							id: 'pitch',
							text: 'As pitch',
							messageKey: 'content_opt_as_pitch_f882e305'
						},
						{
							id: 'timbre',
							text: 'As timbre',
							messageKey: 'content_opt_as_timbre_607efa26'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
