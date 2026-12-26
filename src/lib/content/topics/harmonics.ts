import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'harmonics',
	parentId: 'sound-acoustics',
	title: 'Harmonics inside a sound',
	titleKey: 'harmonics_title',
	draft: true,
	activity: {
		id: 'activity-harmonics',
		titleKey: 'harmonics_activity_title',
		descriptionKey: 'harmonics_activity_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'harmonics-series',
			title: {
				messageKey: 'harmonics_step_1_title'
			},
			body: {
				messageKey: 'harmonics_step_1_body'
			},
			instruction: {
				messageKey: 'harmonics_step_1_instruction'
			},
			blocks: [
				{
					kind: 'sound-lab',
					mode: 'harmonics',
					preset: 'harmonics',
					views: ['waveform', 'spectrum'],
					oscillators: [
						{
							id: 'a',
							frequency: 220,
							amplitude: 0.4,
							waveform: 'sawtooth',
							phase: 0
						}
					]
				}
			],
			representations: ['waveform', 'spectrum', 'audio'],
			checkpoint: {
				question: {
					id: 'harmonics-series-checkpoint',
					topicId: 'harmonics',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'What are the harmonics of a periodic sound?',
						payload: {
							options: [
								{
									id: 'multiples',
									text: 'Whole-number multiples of the fundamental frequency',
									messageKey: 'content_opt_whole_number_multiples_of_the_fundamenta_24099546'
								},
								{
									id: 'random',
									text: 'Random frequencies unrelated to the fundamental',
									messageKey: 'content_opt_random_frequencies_unrelated_to_the_fund_855794c4'
								},
								{
									id: 'below',
									text: 'Frequencies below the fundamental',
									messageKey: 'content_opt_frequencies_below_the_fundamental_402454db'
								}
							]
						},
						messageKey: 'content_stmt_what_are_the_harmonics_of_a_periodic_sou_652bffcd'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'multiples'
					},
					representations: ['waveform', 'spectrum'],
					hint: {
						text: 'Harmonics sit at 2×, 3×, 4× the fundamental frequency.',
						messageKey: 'content_hint_harmonics_sit_at_2_3_4_the_fundamental_f_e6ed3299'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'multiples',
								text: 'Whole-number multiples of the fundamental frequency',
								messageKey: 'content_opt_whole_number_multiples_of_the_fundamenta_24099546'
							},
							{
								id: 'random',
								text: 'Random frequencies unrelated to the fundamental',
								messageKey: 'content_opt_random_frequencies_unrelated_to_the_fund_855794c4'
							},
							{
								id: 'below',
								text: 'Frequencies below the fundamental',
								messageKey: 'content_opt_frequencies_below_the_fundamental_402454db'
							}
						]
					}
				}
			}
		},
		{
			id: 'harmonics-timbre',
			title: {
				messageKey: 'harmonics_step_2_title'
			},
			body: {
				messageKey: 'harmonics_step_2_body'
			},
			instruction: {
				messageKey: 'harmonics_step_2_instruction'
			},
			blocks: [
				{
					kind: 'sound-lab',
					mode: 'harmonics',
					preset: 'harmonics',
					views: ['waveform', 'spectrum', 'spectrogram'],
					oscillators: [
						{
							id: 'a',
							frequency: 220,
							amplitude: 0.4,
							waveform: 'sawtooth',
							phase: 0
						},
						{
							id: 'b',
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
					id: 'harmonics-timbre-checkpoint',
					topicId: 'harmonics',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Which waveform shows only the fundamental in the spectrum?',
						payload: {
							options: [
								{
									id: 'sine',
									text: 'A sine wave',
									messageKey: 'content_opt_a_sine_wave_fbc0a9e8'
								},
								{
									id: 'sawtooth',
									text: 'A sawtooth wave',
									messageKey: 'content_opt_a_sawtooth_wave_098250da'
								},
								{
									id: 'square',
									text: 'A square wave',
									messageKey: 'content_opt_a_square_wave_4424e9cb'
								}
							]
						},
						messageKey: 'content_stmt_which_waveform_shows_only_the_fundamenta_443969b6'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'sine'
					},
					representations: ['waveform', 'spectrum'],
					hint: {
						text: 'A sine wave has no overtones; other shapes add harmonic peaks.',
						messageKey: 'content_hint_a_sine_wave_has_no_overtones_other_shape_8f548367'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'sine',
								text: 'A sine wave',
								messageKey: 'content_opt_a_sine_wave_fbc0a9e8'
							},
							{
								id: 'sawtooth',
								text: 'A sawtooth wave',
								messageKey: 'content_opt_a_sawtooth_wave_098250da'
							},
							{
								id: 'square',
								text: 'A square wave',
								messageKey: 'content_opt_a_square_wave_4424e9cb'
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
				id: 'harmonics-q1',
				topicId: 'harmonics',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What are the harmonics of a periodic sound?',
					payload: {
						options: [
							{
								id: 'multiples',
								text: 'Whole-number multiples of the fundamental frequency',
								messageKey: 'content_opt_whole_number_multiples_of_the_fundamenta_24099546'
							},
							{
								id: 'random',
								text: 'Random frequencies unrelated to the fundamental',
								messageKey: 'content_opt_random_frequencies_unrelated_to_the_fund_855794c4'
							},
							{
								id: 'below',
								text: 'Frequencies below the fundamental',
								messageKey: 'content_opt_frequencies_below_the_fundamental_402454db'
							}
						]
					},
					messageKey: 'content_stmt_what_are_the_harmonics_of_a_periodic_sou_652bffcd'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'multiples'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'Harmonics sit at 2×, 3×, 4× the fundamental frequency.',
					messageKey: 'content_hint_harmonics_sit_at_2_3_4_the_fundamental_f_e6ed3299'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'multiples',
							text: 'Whole-number multiples of the fundamental frequency',
							messageKey: 'content_opt_whole_number_multiples_of_the_fundamenta_24099546'
						},
						{
							id: 'random',
							text: 'Random frequencies unrelated to the fundamental',
							messageKey: 'content_opt_random_frequencies_unrelated_to_the_fund_855794c4'
						},
						{
							id: 'below',
							text: 'Frequencies below the fundamental',
							messageKey: 'content_opt_frequencies_below_the_fundamental_402454db'
						}
					]
				}
			},
			{
				id: 'harmonics-q2',
				topicId: 'harmonics',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which harmonic is one octave above the fundamental?',
					payload: {
						options: [
							{
								id: 'second',
								text: 'The second harmonic (2×)',
								messageKey: 'content_opt_the_second_harmonic_2_271cb1d1'
							},
							{
								id: 'third',
								text: 'The third harmonic (3×)',
								messageKey: 'content_opt_the_third_harmonic_3_bf056aa0'
							},
							{
								id: 'fourth',
								text: 'The fourth harmonic (4×)',
								messageKey: 'content_opt_the_fourth_harmonic_4_e652314d'
							}
						]
					},
					messageKey: 'content_stmt_which_harmonic_is_one_octave_above_the_f_ede22ad8'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'second'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'Doubling the frequency is the second harmonic, an octave higher.',
					messageKey: 'content_hint_doubling_the_frequency_is_the_second_har_d69d0fc0'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'second',
							text: 'The second harmonic (2×)',
							messageKey: 'content_opt_the_second_harmonic_2_271cb1d1'
						},
						{
							id: 'third',
							text: 'The third harmonic (3×)',
							messageKey: 'content_opt_the_third_harmonic_3_bf056aa0'
						},
						{
							id: 'fourth',
							text: 'The fourth harmonic (4×)',
							messageKey: 'content_opt_the_fourth_harmonic_4_e652314d'
						}
					]
				}
			},
			{
				id: 'harmonics-q3',
				topicId: 'harmonics',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which waveform shows only the fundamental in the spectrum?',
					payload: {
						options: [
							{
								id: 'sine',
								text: 'A sine wave',
								messageKey: 'content_opt_a_sine_wave_fbc0a9e8'
							},
							{
								id: 'sawtooth',
								text: 'A sawtooth wave',
								messageKey: 'content_opt_a_sawtooth_wave_098250da'
							},
							{
								id: 'square',
								text: 'A square wave',
								messageKey: 'content_opt_a_square_wave_4424e9cb'
							}
						]
					},
					messageKey: 'content_stmt_which_waveform_shows_only_the_fundamenta_443969b6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'sine'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'A sine wave has no overtones; other shapes add harmonic peaks.',
					messageKey: 'content_hint_a_sine_wave_has_no_overtones_other_shape_8f548367'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'sine',
							text: 'A sine wave',
							messageKey: 'content_opt_a_sine_wave_fbc0a9e8'
						},
						{
							id: 'sawtooth',
							text: 'A sawtooth wave',
							messageKey: 'content_opt_a_sawtooth_wave_098250da'
						},
						{
							id: 'square',
							text: 'A square wave',
							messageKey: 'content_opt_a_square_wave_4424e9cb'
						}
					]
				}
			},
			{
				id: 'harmonics-q4',
				topicId: 'harmonics',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What does the balance of harmonics shape?',
					payload: {
						options: [
							{
								id: 'timbre',
								text: 'The timbre of the sound',
								messageKey: 'content_opt_the_timbre_of_the_sound_c32a4440'
							},
							{
								id: 'pitch',
								text: 'Only the pitch',
								messageKey: 'content_opt_only_the_pitch_1f93c12c'
							},
							{
								id: 'duration',
								text: 'Only the duration',
								messageKey: 'content_opt_only_the_duration_cc8cb270'
							}
						]
					},
					messageKey: 'content_stmt_what_does_the_balance_of_harmonics_shape_cfacac69'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'timbre'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'Same pitch, different harmonic balance gives a different timbre.',
					messageKey: 'content_hint_same_pitch_different_harmonic_balance_gi_779c0d14'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'timbre',
							text: 'The timbre of the sound',
							messageKey: 'content_opt_the_timbre_of_the_sound_c32a4440'
						},
						{
							id: 'pitch',
							text: 'Only the pitch',
							messageKey: 'content_opt_only_the_pitch_1f93c12c'
						},
						{
							id: 'duration',
							text: 'Only the duration',
							messageKey: 'content_opt_only_the_duration_cc8cb270'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
