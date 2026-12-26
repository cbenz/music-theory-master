import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'simultaneous-frequencies',
	parentId: 'sound-acoustics',
	title: 'Simultaneous frequencies',
	titleKey: 'simultaneous_frequencies_title',
	draft: true,
	activity: {
		id: 'activity-simultaneous-frequencies',
		titleKey: 'simultaneous_frequencies_activity_title',
		descriptionKey: 'simultaneous_frequencies_activity_description',
		layer: 'psychoacoustic',
		requiresNotation: false
	},
	steps: [
		{
			id: 'simultaneous-frequencies-mix',
			title: {
				messageKey: 'simultaneous_frequencies_step_1_title'
			},
			body: {
				messageKey: 'simultaneous_frequencies_step_1_body'
			},
			instruction: {
				messageKey: 'simultaneous_frequencies_step_1_instruction'
			},
			blocks: [
				{
					kind: 'sound-lab',
					mode: 'lab',
					preset: 'chord',
					views: ['waveform', 'spectrum', 'spectrogram'],
					oscillators: [
						{
							id: 'a',
							frequency: 261.63,
							amplitude: 0.3,
							waveform: 'triangle',
							phase: 0
						},
						{
							id: 'b',
							frequency: 329.63,
							amplitude: 0.3,
							waveform: 'triangle',
							phase: 0
						},
						{
							id: 'c',
							frequency: 392,
							amplitude: 0.3,
							waveform: 'triangle',
							phase: 0
						}
					]
				}
			],
			representations: ['waveform', 'spectrum', 'audio'],
			checkpoint: {
				question: {
					id: 'simultaneous-frequencies-mix-checkpoint',
					topicId: 'simultaneous-frequencies',
					layer: 'psychoacoustic',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Two different frequencies play at the same time. What does the spectrum show?',
						payload: {
							options: [
								{
									id: 'two',
									text: 'Two separate peaks, one for each frequency',
									messageKey: 'content_opt_two_separate_peaks_one_for_each_frequenc_b8f75374'
								},
								{
									id: 'one',
									text: 'Only one peak at the average frequency',
									messageKey: 'content_opt_only_one_peak_at_the_average_frequency_680d1797'
								},
								{
									id: 'none',
									text: 'No peaks because the frequencies cancel',
									messageKey: 'content_opt_no_peaks_because_the_frequencies_cancel_66fd61bb'
								}
							]
						},
						messageKey: 'content_stmt_two_different_frequencies_play_at_the_sa_b79129a3'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'two'
					},
					representations: ['waveform', 'spectrum'],
					hint: {
						text: 'The spectrum separates simultaneous tones into distinct frequency peaks.',
						messageKey: 'content_hint_the_spectrum_separates_simultaneous_tone_6aa897fa'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'two',
								text: 'Two separate peaks, one for each frequency',
								messageKey: 'content_opt_two_separate_peaks_one_for_each_frequenc_b8f75374'
							},
							{
								id: 'one',
								text: 'Only one peak at the average frequency',
								messageKey: 'content_opt_only_one_peak_at_the_average_frequency_680d1797'
							},
							{
								id: 'none',
								text: 'No peaks because the frequencies cancel',
								messageKey: 'content_opt_no_peaks_because_the_frequencies_cancel_66fd61bb'
							}
						]
					}
				}
			}
		},
		{
			id: 'simultaneous-frequencies-ear',
			title: {
				messageKey: 'simultaneous_frequencies_step_2_title'
			},
			body: {
				messageKey: 'simultaneous_frequencies_step_2_body'
			},
			instruction: {
				messageKey: 'simultaneous_frequencies_step_2_instruction'
			},
			blocks: [
				{
					kind: 'sound-lab',
					mode: 'lab',
					preset: 'chord',
					views: ['waveform', 'spectrum'],
					oscillators: [
						{
							id: 'a',
							frequency: 440,
							amplitude: 0.25,
							waveform: 'sine',
							phase: 0
						},
						{
							id: 'b',
							frequency: 660,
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
					id: 'simultaneous-frequencies-ear-checkpoint',
					topicId: 'simultaneous-frequencies',
					layer: 'psychoacoustic',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Can the ear usually separate two well-spaced simultaneous frequencies?',
						payload: {
							options: [
								{
									id: 'yes',
									text: 'Yes, it hears them as distinct pitches',
									messageKey: 'content_opt_yes_it_hears_them_as_distinct_pitches_67abebd0'
								},
								{
									id: 'no',
									text: 'No, it always hears only one pitch',
									messageKey: 'content_opt_no_it_always_hears_only_one_pitch_2672c2e5'
								},
								{
									id: 'only',
									text: 'Only if they have the same amplitude',
									messageKey: 'content_opt_only_if_they_have_the_same_amplitude_5325d8cc'
								}
							]
						},
						messageKey: 'content_stmt_can_the_ear_usually_separate_two_well_sp_285465ac'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'yes'
					},
					representations: ['waveform', 'spectrum'],
					hint: {
						text: 'The inner ear resolves frequencies that are sufficiently far apart.',
						messageKey: 'content_hint_the_inner_ear_resolves_frequencies_that_69a86913'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'yes',
								text: 'Yes, it hears them as distinct pitches',
								messageKey: 'content_opt_yes_it_hears_them_as_distinct_pitches_67abebd0'
							},
							{
								id: 'no',
								text: 'No, it always hears only one pitch',
								messageKey: 'content_opt_no_it_always_hears_only_one_pitch_2672c2e5'
							},
							{
								id: 'only',
								text: 'Only if they have the same amplitude',
								messageKey: 'content_opt_only_if_they_have_the_same_amplitude_5325d8cc'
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
				id: 'simultaneous-frequencies-q1',
				topicId: 'simultaneous-frequencies',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Two different frequencies play at the same time. What does the spectrum show?',
					payload: {
						options: [
							{
								id: 'two',
								text: 'Two separate peaks, one for each frequency',
								messageKey: 'content_opt_two_separate_peaks_one_for_each_frequenc_b8f75374'
							},
							{
								id: 'one',
								text: 'Only one peak at the average frequency',
								messageKey: 'content_opt_only_one_peak_at_the_average_frequency_680d1797'
							},
							{
								id: 'none',
								text: 'No peaks because the frequencies cancel',
								messageKey: 'content_opt_no_peaks_because_the_frequencies_cancel_66fd61bb'
							}
						]
					},
					messageKey: 'content_stmt_two_different_frequencies_play_at_the_sa_b79129a3'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'two'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'The spectrum separates simultaneous tones into distinct frequency peaks.',
					messageKey: 'content_hint_the_spectrum_separates_simultaneous_tone_6aa897fa'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'two',
							text: 'Two separate peaks, one for each frequency',
							messageKey: 'content_opt_two_separate_peaks_one_for_each_frequenc_b8f75374'
						},
						{
							id: 'one',
							text: 'Only one peak at the average frequency',
							messageKey: 'content_opt_only_one_peak_at_the_average_frequency_680d1797'
						},
						{
							id: 'none',
							text: 'No peaks because the frequencies cancel',
							messageKey: 'content_opt_no_peaks_because_the_frequencies_cancel_66fd61bb'
						}
					]
				}
			},
			{
				id: 'simultaneous-frequencies-q2',
				topicId: 'simultaneous-frequencies',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What does the combined waveform of two frequencies look like?',
					payload: {
						options: [
							{
								id: 'sum',
								text: 'The sum of both waves, with a more complex shape',
								messageKey: 'content_opt_the_sum_of_both_waves_with_a_more_comple_b36943a8'
							},
							{
								id: 'pure',
								text: 'Always a simple sine wave',
								messageKey: 'content_opt_always_a_simple_sine_wave_e0c51912'
							},
							{
								id: 'silence',
								text: 'Always silence',
								messageKey: 'content_opt_always_silence_9010dfc3'
							}
						]
					},
					messageKey: 'content_stmt_what_does_the_combined_waveform_of_two_f_d43e5691'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'sum'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'The air pressure at each instant is the sum of the two waves.',
					messageKey: 'content_hint_the_air_pressure_at_each_instant_is_the_26e4d9b8'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'sum',
							text: 'The sum of both waves, with a more complex shape',
							messageKey: 'content_opt_the_sum_of_both_waves_with_a_more_comple_b36943a8'
						},
						{
							id: 'pure',
							text: 'Always a simple sine wave',
							messageKey: 'content_opt_always_a_simple_sine_wave_e0c51912'
						},
						{
							id: 'silence',
							text: 'Always silence',
							messageKey: 'content_opt_always_silence_9010dfc3'
						}
					]
				}
			},
			{
				id: 'simultaneous-frequencies-q3',
				topicId: 'simultaneous-frequencies',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Can the ear usually separate two well-spaced simultaneous frequencies?',
					payload: {
						options: [
							{
								id: 'yes',
								text: 'Yes, it hears them as distinct pitches',
								messageKey: 'content_opt_yes_it_hears_them_as_distinct_pitches_67abebd0'
							},
							{
								id: 'no',
								text: 'No, it always hears only one pitch',
								messageKey: 'content_opt_no_it_always_hears_only_one_pitch_2672c2e5'
							},
							{
								id: 'only',
								text: 'Only if they have the same amplitude',
								messageKey: 'content_opt_only_if_they_have_the_same_amplitude_5325d8cc'
							}
						]
					},
					messageKey: 'content_stmt_can_the_ear_usually_separate_two_well_sp_285465ac'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'yes'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'The inner ear resolves frequencies that are sufficiently far apart.',
					messageKey: 'content_hint_the_inner_ear_resolves_frequencies_that_69a86913'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'yes',
							text: 'Yes, it hears them as distinct pitches',
							messageKey: 'content_opt_yes_it_hears_them_as_distinct_pitches_67abebd0'
						},
						{
							id: 'no',
							text: 'No, it always hears only one pitch',
							messageKey: 'content_opt_no_it_always_hears_only_one_pitch_2672c2e5'
						},
						{
							id: 'only',
							text: 'Only if they have the same amplitude',
							messageKey: 'content_opt_only_if_they_have_the_same_amplitude_5325d8cc'
						}
					]
				}
			},
			{
				id: 'simultaneous-frequencies-q4',
				topicId: 'simultaneous-frequencies',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Three simultaneous frequencies at 261, 330 and 392 Hz form which familiar sound?',
					payload: {
						options: [
							{
								id: 'chord',
								text: 'A major triad',
								messageKey: 'content_opt_a_major_triad_c4240ecb'
							},
							{
								id: 'noise',
								text: 'White noise',
								messageKey: 'content_opt_white_noise_7723739b'
							},
							{
								id: 'click',
								text: 'A single click',
								messageKey: 'content_opt_a_single_click_c5068a2c'
							}
						]
					},
					messageKey: 'content_stmt_three_simultaneous_frequencies_at_261_33_ff6516f5'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'chord'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'Those are roughly C4, E4 and G4: the notes of a C major triad.',
					messageKey: 'content_hint_those_are_roughly_c4_e4_and_g4_the_notes_a00b3f86'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'chord',
							text: 'A major triad',
							messageKey: 'content_opt_a_major_triad_c4240ecb'
						},
						{
							id: 'noise',
							text: 'White noise',
							messageKey: 'content_opt_white_noise_7723739b'
						},
						{
							id: 'click',
							text: 'A single click',
							messageKey: 'content_opt_a_single_click_c5068a2c'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
