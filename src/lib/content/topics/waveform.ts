import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'waveform',
	parentId: 'sound-acoustics',
	title: 'Waveform and noise',
	titleKey: 'waveform_title',
	draft: true,
	activity: {
		id: 'activity-waveform',
		titleKey: 'waveform_activity_title',
		descriptionKey: 'waveform_activity_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'waveform-notes',
			title: {
				messageKey: 'waveform_step_1_title'
			},
			body: {
				messageKey: 'waveform_step_1_body'
			},
			instruction: {
				messageKey: 'waveform_step_1_instruction'
			},
			blocks: [
				{
					kind: 'sound-lab',
					mode: 'waveform',
					preset: 'harmonics',
					views: ['waveform', 'spectrum', 'spectrogram'],
					oscillators: [
						{
							id: 'a',
							frequency: 220,
							amplitude: 0.5,
							waveform: 'sawtooth',
							phase: 0
						}
					]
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
					id: 'waveform-notes-checkpoint',
					topicId: 'waveform',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'What is the difference between a musical note and noise?',
						payload: {
							options: [
								{
									id: 'periodic',
									text: 'A note repeats a regular wave; noise is irregular',
									messageKey: 'content_opt_a_note_repeats_a_regular_wave_noise_is_i_375c8961'
								},
								{
									id: 'frequency',
									text: 'A note has no frequency and noise has one',
									messageKey: 'content_opt_a_note_has_no_frequency_and_noise_has_on_93826e39'
								},
								{
									id: 'loud',
									text: 'A note is always louder than noise',
									messageKey: 'content_opt_a_note_is_always_louder_than_noise_0c2e7152'
								}
							]
						},
						messageKey: 'content_stmt_what_is_the_difference_between_a_musical_2e04c3ad'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'periodic'
					},
					representations: ['waveform', 'spectrum'],
					hint: {
						text: 'A periodic wave repeats the same shape; noise has no stable repeating pattern.',
						messageKey: 'content_hint_a_periodic_wave_repeats_the_same_shape_n_3b1d3389'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'periodic',
								text: 'A note repeats a regular wave; noise is irregular',
								messageKey: 'content_opt_a_note_repeats_a_regular_wave_noise_is_i_375c8961'
							},
							{
								id: 'frequency',
								text: 'A note has no frequency and noise has one',
								messageKey: 'content_opt_a_note_has_no_frequency_and_noise_has_on_93826e39'
							},
							{
								id: 'loud',
								text: 'A note is always louder than noise',
								messageKey: 'content_opt_a_note_is_always_louder_than_noise_0c2e7152'
							}
						]
					}
				}
			}
		},
		{
			id: 'waveform-noise',
			title: {
				messageKey: 'waveform_step_2_title'
			},
			body: {
				messageKey: 'waveform_step_2_body'
			},
			instruction: {
				messageKey: 'waveform_step_2_instruction'
			},
			blocks: [
				{
					kind: 'sound-lab',
					mode: 'noise',
					preset: 'noise',
					views: ['waveform', 'spectrum', 'spectrogram'],
					oscillators: [
						{
							id: 'a',
							frequency: 440,
							amplitude: 0.4,
							waveform: 'noise',
							phase: 0
						},
						{
							id: 'b',
							frequency: 440,
							amplitude: 0.4,
							waveform: 'sine',
							phase: 0
						}
					]
				}
			],
			representations: ['waveform', 'spectrum', 'audio'],
			checkpoint: {
				question: {
					id: 'waveform-noise-checkpoint',
					topicId: 'waveform',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Which view shows how a waveform changes over time?',
						payload: {
							options: [
								{
									id: 'waveform',
									text: 'The waveform',
									messageKey: 'content_opt_the_waveform_fadffd7b'
								},
								{
									id: 'spectrum',
									text: 'The spectrum',
									messageKey: 'content_opt_the_spectrum_262633bd'
								},
								{
									id: 'spectrogram',
									text: 'The spectrogram',
									messageKey: 'content_opt_the_spectrogram_d4c9036e'
								}
							]
						},
						messageKey: 'content_stmt_which_view_shows_how_a_waveform_changes_4103881b'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'waveform'
					},
					representations: ['waveform', 'spectrum'],
					hint: {
						text: 'The waveform is amplitude against time.',
						messageKey: 'content_hint_the_waveform_is_amplitude_against_time_6cb6468e'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'waveform',
								text: 'The waveform',
								messageKey: 'content_opt_the_waveform_fadffd7b'
							},
							{
								id: 'spectrum',
								text: 'The spectrum',
								messageKey: 'content_opt_the_spectrum_262633bd'
							},
							{
								id: 'spectrogram',
								text: 'The spectrogram',
								messageKey: 'content_opt_the_spectrogram_d4c9036e'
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
				id: 'waveform-q1',
				topicId: 'waveform',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What is the difference between a musical note and noise?',
					payload: {
						options: [
							{
								id: 'periodic',
								text: 'A note repeats a regular wave; noise is irregular',
								messageKey: 'content_opt_a_note_repeats_a_regular_wave_noise_is_i_375c8961'
							},
							{
								id: 'frequency',
								text: 'A note has no frequency and noise has one',
								messageKey: 'content_opt_a_note_has_no_frequency_and_noise_has_on_93826e39'
							},
							{
								id: 'loud',
								text: 'A note is always louder than noise',
								messageKey: 'content_opt_a_note_is_always_louder_than_noise_0c2e7152'
							}
						]
					},
					messageKey: 'content_stmt_what_is_the_difference_between_a_musical_2e04c3ad'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'periodic'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'A periodic wave repeats the same shape; noise has no stable repeating pattern.',
					messageKey: 'content_hint_a_periodic_wave_repeats_the_same_shape_n_3b1d3389'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'periodic',
							text: 'A note repeats a regular wave; noise is irregular',
							messageKey: 'content_opt_a_note_repeats_a_regular_wave_noise_is_i_375c8961'
						},
						{
							id: 'frequency',
							text: 'A note has no frequency and noise has one',
							messageKey: 'content_opt_a_note_has_no_frequency_and_noise_has_on_93826e39'
						},
						{
							id: 'loud',
							text: 'A note is always louder than noise',
							messageKey: 'content_opt_a_note_is_always_louder_than_noise_0c2e7152'
						}
					]
				}
			},
			{
				id: 'waveform-q2',
				topicId: 'waveform',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which waveform is the simplest periodic wave, with only the fundamental frequency?',
					payload: {
						options: [
							{
								id: 'sine',
								text: 'A sine wave',
								messageKey: 'content_opt_a_sine_wave_fbc0a9e8'
							},
							{
								id: 'square',
								text: 'A square wave',
								messageKey: 'content_opt_a_square_wave_4424e9cb'
							},
							{
								id: 'noise',
								text: 'White noise',
								messageKey: 'content_opt_white_noise_7723739b'
							}
						]
					},
					messageKey: 'content_stmt_which_waveform_is_the_simplest_periodic_5f2047be'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'sine'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'A sine wave has one frequency and no extra harmonics.',
					messageKey: 'content_hint_a_sine_wave_has_one_frequency_and_no_ext_0facf4f7'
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
							id: 'square',
							text: 'A square wave',
							messageKey: 'content_opt_a_square_wave_4424e9cb'
						},
						{
							id: 'noise',
							text: 'White noise',
							messageKey: 'content_opt_white_noise_7723739b'
						}
					]
				}
			},
			{
				id: 'waveform-q3',
				topicId: 'waveform',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which view shows how a waveform changes over time?',
					payload: {
						options: [
							{
								id: 'waveform',
								text: 'The waveform',
								messageKey: 'content_opt_the_waveform_fadffd7b'
							},
							{
								id: 'spectrum',
								text: 'The spectrum',
								messageKey: 'content_opt_the_spectrum_262633bd'
							},
							{
								id: 'spectrogram',
								text: 'The spectrogram',
								messageKey: 'content_opt_the_spectrogram_d4c9036e'
							}
						]
					},
					messageKey: 'content_stmt_which_view_shows_how_a_waveform_changes_4103881b'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'waveform'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'The waveform is amplitude against time.',
					messageKey: 'content_hint_the_waveform_is_amplitude_against_time_6cb6468e'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'waveform',
							text: 'The waveform',
							messageKey: 'content_opt_the_waveform_fadffd7b'
						},
						{
							id: 'spectrum',
							text: 'The spectrum',
							messageKey: 'content_opt_the_spectrum_262633bd'
						},
						{
							id: 'spectrogram',
							text: 'The spectrogram',
							messageKey: 'content_opt_the_spectrogram_d4c9036e'
						}
					]
				}
			},
			{
				id: 'waveform-q4',
				topicId: 'waveform',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What does a spectrogram add compared with a single spectrum?',
					payload: {
						options: [
							{
								id: 'time',
								text: 'It shows how frequencies change over time',
								messageKey: 'content_opt_it_shows_how_frequencies_change_over_tim_06ce7db8'
							},
							{
								id: 'pitch',
								text: 'It names the note',
								messageKey: 'content_opt_it_names_the_note_bc159fff'
							},
							{
								id: 'volume',
								text: 'It measures only loudness',
								messageKey: 'content_opt_it_measures_only_loudness_0c9c9c69'
							}
						]
					},
					messageKey: 'content_stmt_what_does_a_spectrogram_add_compared_wit_c91e8484'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'time'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'A spectrogram stacks spectra over time, with time on the horizontal axis.',
					messageKey: 'content_hint_a_spectrogram_stacks_spectra_over_time_w_03017db9'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'time',
							text: 'It shows how frequencies change over time',
							messageKey: 'content_opt_it_shows_how_frequencies_change_over_tim_06ce7db8'
						},
						{
							id: 'pitch',
							text: 'It names the note',
							messageKey: 'content_opt_it_names_the_note_bc159fff'
						},
						{
							id: 'volume',
							text: 'It measures only loudness',
							messageKey: 'content_opt_it_measures_only_loudness_0c9c9c69'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
