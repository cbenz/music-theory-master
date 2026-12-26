import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'hearing-range',
	parentId: 'sound-acoustics',
	title: 'Hearing range',
	titleKey: 'hearing_range_title',
	draft: true,
	activity: {
		id: 'activity-hearing-range',
		titleKey: 'hearing_range_activity_title',
		descriptionKey: 'hearing_range_activity_description',
		layer: 'psychoacoustic',
		requiresNotation: false
	},
	steps: [
		{
			id: 'hearing-range-boundaries',
			title: {
				messageKey: 'hearing_range_step_1_title'
			},
			body: {
				messageKey: 'hearing_range_step_1_body'
			},
			instruction: {
				messageKey: 'hearing_range_step_1_instruction'
			},
			blocks: [
				{
					kind: 'hearing-range',
					frequency: 440
				}
			],
			representations: ['waveform', 'audio'],
			checkpoint: {
				question: {
					id: 'hearing-range-boundaries-checkpoint',
					topicId: 'hearing-range',
					layer: 'psychoacoustic',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Which range is usually considered the human hearing range?',
						payload: {
							options: [
								{
									id: '20-20k',
									text: 'About 20 Hz to 20 kHz',
									messageKey: 'content_opt_about_20_hz_to_20_khz_30c20269'
								},
								{
									id: '2-200',
									text: 'About 2 Hz to 200 Hz',
									messageKey: 'content_opt_about_2_hz_to_200_hz_7ae0174e'
								},
								{
									id: '200-2k',
									text: 'About 200 Hz to 2 kHz',
									messageKey: 'content_opt_about_200_hz_to_2_khz_4ae4f357'
								}
							]
						},
						messageKey: 'content_stmt_which_range_is_usually_considered_the_hu_9d86c859'
					},
					expectedAnswer: {
						type: 'choice',
						value: '20-20k'
					},
					representations: ['audio', 'waveform'],
					hint: {
						text: 'Healthy young ears hear from about 20 Hz up to 20 kHz, though this narrows with age.',
						messageKey: 'content_hint_healthy_young_ears_hear_from_about_20_hz_52963d2b'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: '20-20k',
								text: 'About 20 Hz to 20 kHz',
								messageKey: 'content_opt_about_20_hz_to_20_khz_30c20269'
							},
							{
								id: '2-200',
								text: 'About 2 Hz to 200 Hz',
								messageKey: 'content_opt_about_2_hz_to_200_hz_7ae0174e'
							},
							{
								id: '200-2k',
								text: 'About 200 Hz to 2 kHz',
								messageKey: 'content_opt_about_200_hz_to_2_khz_4ae4f357'
							}
						]
					}
				}
			}
		},
		{
			id: 'hearing-range-limits',
			title: {
				messageKey: 'hearing_range_step_2_title'
			},
			body: {
				messageKey: 'hearing_range_step_2_body'
			},
			instruction: {
				messageKey: 'hearing_range_step_2_instruction'
			},
			blocks: [
				{
					kind: 'hearing-range',
					frequency: 12000
				}
			],
			representations: ['waveform', 'audio'],
			checkpoint: {
				question: {
					id: 'hearing-range-limits-checkpoint',
					topicId: 'hearing-range',
					layer: 'psychoacoustic',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'What is a sound above 20 kHz called?',
						payload: {
							options: [
								{
									id: 'ultrasound',
									text: 'Ultrasound',
									messageKey: 'content_opt_ultrasound_2ed6f006'
								},
								{
									id: 'infrasound',
									text: 'Infrasound',
									messageKey: 'content_opt_infrasound_d4f1129f'
								},
								{
									id: 'overtone',
									text: 'An overtone',
									messageKey: 'content_opt_an_overtone_b1d765de'
								}
							]
						},
						messageKey: 'content_stmt_what_is_a_sound_above_20_khz_called_7be4e7c0'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'ultrasound'
					},
					representations: ['audio', 'waveform'],
					hint: {
						text: 'Frequencies above 20 kHz are ultrasound and are not heard by humans.',
						messageKey: 'content_hint_frequencies_above_20_khz_are_ultrasound_1087a4c3'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'ultrasound',
								text: 'Ultrasound',
								messageKey: 'content_opt_ultrasound_2ed6f006'
							},
							{
								id: 'infrasound',
								text: 'Infrasound',
								messageKey: 'content_opt_infrasound_d4f1129f'
							},
							{
								id: 'overtone',
								text: 'An overtone',
								messageKey: 'content_opt_an_overtone_b1d765de'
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
				id: 'hearing-range-q1',
				topicId: 'hearing-range',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which range is usually considered the human hearing range?',
					payload: {
						options: [
							{
								id: '20-20k',
								text: 'About 20 Hz to 20 kHz',
								messageKey: 'content_opt_about_20_hz_to_20_khz_30c20269'
							},
							{
								id: '2-200',
								text: 'About 2 Hz to 200 Hz',
								messageKey: 'content_opt_about_2_hz_to_200_hz_7ae0174e'
							},
							{
								id: '200-2k',
								text: 'About 200 Hz to 2 kHz',
								messageKey: 'content_opt_about_200_hz_to_2_khz_4ae4f357'
							}
						]
					},
					messageKey: 'content_stmt_which_range_is_usually_considered_the_hu_9d86c859'
				},
				expectedAnswer: {
					type: 'choice',
					value: '20-20k'
				},
				representations: ['audio', 'waveform'],
				hint: {
					text: 'Healthy young ears hear from about 20 Hz up to 20 kHz, though this narrows with age.',
					messageKey: 'content_hint_healthy_young_ears_hear_from_about_20_hz_52963d2b'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: '20-20k',
							text: 'About 20 Hz to 20 kHz',
							messageKey: 'content_opt_about_20_hz_to_20_khz_30c20269'
						},
						{
							id: '2-200',
							text: 'About 2 Hz to 200 Hz',
							messageKey: 'content_opt_about_2_hz_to_200_hz_7ae0174e'
						},
						{
							id: '200-2k',
							text: 'About 200 Hz to 2 kHz',
							messageKey: 'content_opt_about_200_hz_to_2_khz_4ae4f357'
						}
					]
				}
			},
			{
				id: 'hearing-range-q2',
				topicId: 'hearing-range',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What is a sound below 20 Hz called?',
					payload: {
						options: [
							{
								id: 'infrasound',
								text: 'Infrasound',
								messageKey: 'content_opt_infrasound_d4f1129f'
							},
							{
								id: 'ultrasound',
								text: 'Ultrasound',
								messageKey: 'content_opt_ultrasound_2ed6f006'
							},
							{
								id: 'midrange',
								text: 'Midrange',
								messageKey: 'content_opt_midrange_4f13f864'
							}
						]
					},
					messageKey: 'content_stmt_what_is_a_sound_below_20_hz_called_1d2a2c38'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'infrasound'
				},
				representations: ['audio', 'waveform'],
				hint: {
					text: 'Below 20 Hz is infrasound; above 20 kHz is ultrasound.',
					messageKey: 'content_hint_below_20_hz_is_infrasound_above_20_khz_i_f618bb50'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'infrasound',
							text: 'Infrasound',
							messageKey: 'content_opt_infrasound_d4f1129f'
						},
						{
							id: 'ultrasound',
							text: 'Ultrasound',
							messageKey: 'content_opt_ultrasound_2ed6f006'
						},
						{
							id: 'midrange',
							text: 'Midrange',
							messageKey: 'content_opt_midrange_4f13f864'
						}
					]
				}
			},
			{
				id: 'hearing-range-q3',
				topicId: 'hearing-range',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What is a sound above 20 kHz called?',
					payload: {
						options: [
							{
								id: 'ultrasound',
								text: 'Ultrasound',
								messageKey: 'content_opt_ultrasound_2ed6f006'
							},
							{
								id: 'infrasound',
								text: 'Infrasound',
								messageKey: 'content_opt_infrasound_d4f1129f'
							},
							{
								id: 'overtone',
								text: 'An overtone',
								messageKey: 'content_opt_an_overtone_b1d765de'
							}
						]
					},
					messageKey: 'content_stmt_what_is_a_sound_above_20_khz_called_7be4e7c0'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'ultrasound'
				},
				representations: ['audio', 'waveform'],
				hint: {
					text: 'Frequencies above 20 kHz are ultrasound and are not heard by humans.',
					messageKey: 'content_hint_frequencies_above_20_khz_are_ultrasound_1087a4c3'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'ultrasound',
							text: 'Ultrasound',
							messageKey: 'content_opt_ultrasound_2ed6f006'
						},
						{
							id: 'infrasound',
							text: 'Infrasound',
							messageKey: 'content_opt_infrasound_d4f1129f'
						},
						{
							id: 'overtone',
							text: 'An overtone',
							messageKey: 'content_opt_an_overtone_b1d765de'
						}
					]
				}
			},
			{
				id: 'hearing-range-q4',
				topicId: 'hearing-range',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Why should the app not play a 10 Hz tone as a deep sound?',
					payload: {
						options: [
							{
								id: 'clicks',
								text: 'Below 20 Hz the ear hears separate clicks, not a low pitch',
								messageKey: 'content_opt_below_20_hz_the_ear_hears_separate_click_b1176164'
							},
							{
								id: 'damage',
								text: 'Because 10 Hz is too loud to play',
								messageKey: 'content_opt_because_10_hz_is_too_loud_to_play_b8ffbf13'
							},
							{
								id: 'digital',
								text: 'Because speakers cannot move slowly',
								messageKey: 'content_opt_because_speakers_cannot_move_slowly_bf06f8c9'
							}
						]
					},
					messageKey: 'content_stmt_why_should_the_app_not_play_a_10_hz_tone_51674938'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'clicks'
				},
				representations: ['audio', 'waveform'],
				hint: {
					text: 'A 10 Hz sine would be perceived as separate pulses or clicks, not a continuous deep tone.',
					messageKey: 'content_hint_a_10_hz_sine_would_be_perceived_as_separ_2d6a1718'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'clicks',
							text: 'Below 20 Hz the ear hears separate clicks, not a low pitch',
							messageKey: 'content_opt_below_20_hz_the_ear_hears_separate_click_b1176164'
						},
						{
							id: 'damage',
							text: 'Because 10 Hz is too loud to play',
							messageKey: 'content_opt_because_10_hz_is_too_loud_to_play_b8ffbf13'
						},
						{
							id: 'digital',
							text: 'Because speakers cannot move slowly',
							messageKey: 'content_opt_because_speakers_cannot_move_slowly_bf06f8c9'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
