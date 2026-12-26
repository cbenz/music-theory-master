import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'interference-beating',
	parentId: 'sound-acoustics',
	title: 'Interference and beating',
	titleKey: 'interference_beating_title',
	draft: true,
	activity: {
		id: 'activity-interference-beating',
		titleKey: 'interference_beating_activity_title',
		descriptionKey: 'interference_beating_activity_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'interference-beating-beats',
			title: {
				messageKey: 'interference_beating_step_1_title'
			},
			body: {
				messageKey: 'interference_beating_step_1_body'
			},
			instruction: {
				messageKey: 'interference_beating_step_1_instruction'
			},
			blocks: [
				{
					kind: 'sound-lab',
					mode: 'interference',
					preset: 'interference',
					views: ['waveform', 'spectrum'],
					oscillators: [
						{
							id: 'a',
							frequency: 440,
							amplitude: 0.5,
							waveform: 'sine',
							phase: 0
						},
						{
							id: 'b',
							frequency: 444,
							amplitude: 0.5,
							waveform: 'sine',
							phase: 0
						}
					]
				}
			],
			representations: ['waveform', 'spectrum', 'audio'],
			checkpoint: {
				question: {
					id: 'interference-beating-beats-checkpoint',
					topicId: 'interference-beating',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Two sine waves at 440 Hz and 444 Hz play together. What beat frequency do you hear?',
						payload: {
							options: [
								{
									id: 'four',
									text: '4 Hz',
									messageKey: 'content_opt_4_hz_6d5bd981'
								},
								{
									id: 'two',
									text: '2 Hz',
									messageKey: 'content_opt_2_hz_7e2b4dd5'
								},
								{
									id: 'eight',
									text: '8 Hz',
									messageKey: 'content_opt_8_hz_19bbe7c5'
								}
							]
						},
						messageKey: 'content_stmt_two_sine_waves_at_440_hz_and_444_hz_play_53ff735a'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'four'
					},
					representations: ['waveform', 'spectrum'],
					hint: {
						text: 'The beat frequency is the difference between the two frequencies: 444 − 440 = 4 Hz.',
						messageKey: 'content_hint_the_beat_frequency_is_the_difference_bet_5d126d07'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'four',
								text: '4 Hz',
								messageKey: 'content_opt_4_hz_6d5bd981'
							},
							{
								id: 'two',
								text: '2 Hz',
								messageKey: 'content_opt_2_hz_7e2b4dd5'
							},
							{
								id: 'eight',
								text: '8 Hz',
								messageKey: 'content_opt_8_hz_19bbe7c5'
							}
						]
					}
				}
			}
		},
		{
			id: 'interference-beating-phase',
			title: {
				messageKey: 'interference_beating_step_2_title'
			},
			body: {
				messageKey: 'interference_beating_step_2_body'
			},
			instruction: {
				messageKey: 'interference_beating_step_2_instruction'
			},
			blocks: [
				{
					kind: 'sound-lab',
					mode: 'interference',
					preset: 'interference',
					views: ['waveform', 'spectrum', 'spectrogram'],
					oscillators: [
						{
							id: 'a',
							frequency: 440,
							amplitude: 0.5,
							waveform: 'sine',
							phase: 0
						},
						{
							id: 'b',
							frequency: 440,
							amplitude: 0.5,
							waveform: 'sine',
							phase: 3.141592653589793
						}
					]
				}
			],
			representations: ['waveform', 'spectrum', 'audio'],
			checkpoint: {
				question: {
					id: 'interference-beating-phase-checkpoint',
					topicId: 'interference-beating',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Two identical sine waves are 180° out of phase. What happens when they combine?',
						payload: {
							options: [
								{
									id: 'cancel',
									text: 'They cancel each other',
									messageKey: 'content_opt_they_cancel_each_other_69e5ce01'
								},
								{
									id: 'double',
									text: 'They double in amplitude',
									messageKey: 'content_opt_they_double_in_amplitude_8ebbbab4'
								},
								{
									id: 'beat',
									text: 'They produce beats',
									messageKey: 'content_opt_they_produce_beats_3cc895d2'
								}
							]
						},
						messageKey: 'content_stmt_two_identical_sine_waves_are_180_out_of_fccdde7c'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'cancel'
					},
					representations: ['waveform', 'spectrum'],
					hint: {
						text: 'Equal waves opposite in phase interfere destructively and cancel.',
						messageKey: 'content_hint_equal_waves_opposite_in_phase_interfere_db5ae91e'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'cancel',
								text: 'They cancel each other',
								messageKey: 'content_opt_they_cancel_each_other_69e5ce01'
							},
							{
								id: 'double',
								text: 'They double in amplitude',
								messageKey: 'content_opt_they_double_in_amplitude_8ebbbab4'
							},
							{
								id: 'beat',
								text: 'They produce beats',
								messageKey: 'content_opt_they_produce_beats_3cc895d2'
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
				id: 'interference-beating-q1',
				topicId: 'interference-beating',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Two sine waves at 440 Hz and 444 Hz play together. What beat frequency do you hear?',
					payload: {
						options: [
							{
								id: 'four',
								text: '4 Hz',
								messageKey: 'content_opt_4_hz_6d5bd981'
							},
							{
								id: 'two',
								text: '2 Hz',
								messageKey: 'content_opt_2_hz_7e2b4dd5'
							},
							{
								id: 'eight',
								text: '8 Hz',
								messageKey: 'content_opt_8_hz_19bbe7c5'
							}
						]
					},
					messageKey: 'content_stmt_two_sine_waves_at_440_hz_and_444_hz_play_53ff735a'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'four'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'The beat frequency is the difference between the two frequencies: 444 − 440 = 4 Hz.',
					messageKey: 'content_hint_the_beat_frequency_is_the_difference_bet_5d126d07'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'four',
							text: '4 Hz',
							messageKey: 'content_opt_4_hz_6d5bd981'
						},
						{
							id: 'two',
							text: '2 Hz',
							messageKey: 'content_opt_2_hz_7e2b4dd5'
						},
						{
							id: 'eight',
							text: '8 Hz',
							messageKey: 'content_opt_8_hz_19bbe7c5'
						}
					]
				}
			},
			{
				id: 'interference-beating-q2',
				topicId: 'interference-beating',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'How is the beat frequency of two close tones calculated?',
					payload: {
						options: [
							{
								id: 'difference',
								text: 'The absolute difference between their frequencies',
								messageKey: 'content_opt_the_absolute_difference_between_their_fr_67f85b9a'
							},
							{
								id: 'sum',
								text: 'The sum of their frequencies',
								messageKey: 'content_opt_the_sum_of_their_frequencies_1b67b199'
							},
							{
								id: 'average',
								text: 'Their average frequency',
								messageKey: 'content_opt_their_average_frequency_7c66a593'
							}
						]
					},
					messageKey: 'content_stmt_how_is_the_beat_frequency_of_two_close_t_b631e3f4'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'difference'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'Beats occur at |f1 − f2|.',
					messageKey: 'content_hint_beats_occur_at_f1_f2_805e703a'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'difference',
							text: 'The absolute difference between their frequencies',
							messageKey: 'content_opt_the_absolute_difference_between_their_fr_67f85b9a'
						},
						{
							id: 'sum',
							text: 'The sum of their frequencies',
							messageKey: 'content_opt_the_sum_of_their_frequencies_1b67b199'
						},
						{
							id: 'average',
							text: 'Their average frequency',
							messageKey: 'content_opt_their_average_frequency_7c66a593'
						}
					]
				}
			},
			{
				id: 'interference-beating-q3',
				topicId: 'interference-beating',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Two identical sine waves are 180° out of phase. What happens when they combine?',
					payload: {
						options: [
							{
								id: 'cancel',
								text: 'They cancel each other',
								messageKey: 'content_opt_they_cancel_each_other_69e5ce01'
							},
							{
								id: 'double',
								text: 'They double in amplitude',
								messageKey: 'content_opt_they_double_in_amplitude_8ebbbab4'
							},
							{
								id: 'beat',
								text: 'They produce beats',
								messageKey: 'content_opt_they_produce_beats_3cc895d2'
							}
						]
					},
					messageKey: 'content_stmt_two_identical_sine_waves_are_180_out_of_fccdde7c'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'cancel'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'Equal waves opposite in phase interfere destructively and cancel.',
					messageKey: 'content_hint_equal_waves_opposite_in_phase_interfere_db5ae91e'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'cancel',
							text: 'They cancel each other',
							messageKey: 'content_opt_they_cancel_each_other_69e5ce01'
						},
						{
							id: 'double',
							text: 'They double in amplitude',
							messageKey: 'content_opt_they_double_in_amplitude_8ebbbab4'
						},
						{
							id: 'beat',
							text: 'They produce beats',
							messageKey: 'content_opt_they_produce_beats_3cc895d2'
						}
					]
				}
			},
			{
				id: 'interference-beating-q4',
				topicId: 'interference-beating',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What causes the slow rise and fall in volume when two close frequencies mix?',
					payload: {
						options: [
							{
								id: 'interference',
								text: 'Constructive and destructive interference',
								messageKey: 'content_opt_constructive_and_destructive_interferenc_16c4776d'
							},
							{
								id: 'pitch',
								text: 'A slow change of pitch',
								messageKey: 'content_opt_a_slow_change_of_pitch_e2243a8a'
							},
							{
								id: 'amplitude',
								text: 'A change of the room volume',
								messageKey: 'content_opt_a_change_of_the_room_volume_3ae6b01f'
							}
						]
					},
					messageKey: 'content_stmt_what_causes_the_slow_rise_and_fall_in_vo_54b82f2c'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'interference'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'The waves drift in and out of phase, reinforcing then cancelling.',
					messageKey: 'content_hint_the_waves_drift_in_and_out_of_phase_rein_55310a0b'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'interference',
							text: 'Constructive and destructive interference',
							messageKey: 'content_opt_constructive_and_destructive_interferenc_16c4776d'
						},
						{
							id: 'pitch',
							text: 'A slow change of pitch',
							messageKey: 'content_opt_a_slow_change_of_pitch_e2243a8a'
						},
						{
							id: 'amplitude',
							text: 'A change of the room volume',
							messageKey: 'content_opt_a_change_of_the_room_volume_3ae6b01f'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
