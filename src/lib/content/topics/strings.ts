import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'strings',
	parentId: 'sound-acoustics',
	title: 'Strings and ratios',
	titleKey: 'strings_title',
	draft: true,
	activity: {
		id: 'activity-strings',
		titleKey: 'strings_activity_title',
		descriptionKey: 'strings_activity_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'strings-open-stopped',
			title: {
				messageKey: 'strings_step_1_title'
			},
			body: {
				messageKey: 'strings_step_1_body'
			},
			instruction: {
				messageKey: 'strings_step_1_instruction'
			},
			blocks: [
				{
					kind: 'string-experiment',
					fundamental: 220,
					stoppedFraction: 1
				}
			],
			representations: ['waveform', 'audio'],
			checkpoint: {
				question: {
					id: 'strings-open-stopped-checkpoint',
					topicId: 'strings',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'What happens to a string pitch when you stop it exactly at its middle?',
						payload: {
							options: [
								{
									id: 'octave',
									text: 'It rises by one octave',
									messageKey: 'content_opt_it_rises_by_one_octave_9857156f'
								},
								{
									id: 'fifth',
									text: 'It rises by a perfect fifth',
									messageKey: 'content_opt_it_rises_by_a_perfect_fifth_bfcfbd04'
								},
								{
									id: 'lower',
									text: 'It drops by one octave',
									messageKey: 'content_opt_it_drops_by_one_octave_4b60a170'
								}
							]
						},
						messageKey: 'content_stmt_what_happens_to_a_string_pitch_when_you_babe378e'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'octave'
					},
					representations: ['waveform', 'spectrum'],
					hint: {
						text: 'Halving the vibrating length doubles the frequency, an octave higher.',
						messageKey: 'content_hint_halving_the_vibrating_length_doubles_the_877a84a9'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'octave',
								text: 'It rises by one octave',
								messageKey: 'content_opt_it_rises_by_one_octave_9857156f'
							},
							{
								id: 'fifth',
								text: 'It rises by a perfect fifth',
								messageKey: 'content_opt_it_rises_by_a_perfect_fifth_bfcfbd04'
							},
							{
								id: 'lower',
								text: 'It drops by one octave',
								messageKey: 'content_opt_it_drops_by_one_octave_4b60a170'
							}
						]
					}
				}
			}
		},
		{
			id: 'strings-fractions',
			title: {
				messageKey: 'strings_step_2_title'
			},
			body: {
				messageKey: 'strings_step_2_body'
			},
			instruction: {
				messageKey: 'strings_step_2_instruction'
			},
			blocks: [
				{
					kind: 'string-experiment',
					fundamental: 220,
					stoppedFraction: 0.5
				}
			],
			representations: ['waveform', 'audio'],
			checkpoint: {
				question: {
					id: 'strings-fractions-checkpoint',
					topicId: 'strings',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'An open string vibrates at 220 Hz. What is the frequency when stopped at half its length?',
						payload: {
							options: [
								{
									id: '440',
									text: '440 Hz',
									messageKey: 'content_opt_440_hz_d0066ab9'
								},
								{
									id: '110',
									text: '110 Hz',
									messageKey: 'content_opt_110_hz_55d11524'
								},
								{
									id: '660',
									text: '660 Hz',
									messageKey: 'content_opt_660_hz_0446d1d9'
								}
							]
						},
						messageKey: 'content_stmt_an_open_string_vibrates_at_220_hz_what_i_779e69a8'
					},
					expectedAnswer: {
						type: 'choice',
						value: '440'
					},
					representations: ['waveform', 'spectrum'],
					hint: {
						text: 'Halving the length doubles the frequency.',
						messageKey: 'content_hint_halving_the_length_doubles_the_frequency_3ebc144d'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: '440',
								text: '440 Hz',
								messageKey: 'content_opt_440_hz_d0066ab9'
							},
							{
								id: '110',
								text: '110 Hz',
								messageKey: 'content_opt_110_hz_55d11524'
							},
							{
								id: '660',
								text: '660 Hz',
								messageKey: 'content_opt_660_hz_0446d1d9'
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
				id: 'strings-q1',
				topicId: 'strings',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What happens to a string pitch when you stop it exactly at its middle?',
					payload: {
						options: [
							{
								id: 'octave',
								text: 'It rises by one octave',
								messageKey: 'content_opt_it_rises_by_one_octave_9857156f'
							},
							{
								id: 'fifth',
								text: 'It rises by a perfect fifth',
								messageKey: 'content_opt_it_rises_by_a_perfect_fifth_bfcfbd04'
							},
							{
								id: 'lower',
								text: 'It drops by one octave',
								messageKey: 'content_opt_it_drops_by_one_octave_4b60a170'
							}
						]
					},
					messageKey: 'content_stmt_what_happens_to_a_string_pitch_when_you_babe378e'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'octave'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'Halving the vibrating length doubles the frequency, an octave higher.',
					messageKey: 'content_hint_halving_the_vibrating_length_doubles_the_877a84a9'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'octave',
							text: 'It rises by one octave',
							messageKey: 'content_opt_it_rises_by_one_octave_9857156f'
						},
						{
							id: 'fifth',
							text: 'It rises by a perfect fifth',
							messageKey: 'content_opt_it_rises_by_a_perfect_fifth_bfcfbd04'
						},
						{
							id: 'lower',
							text: 'It drops by one octave',
							messageKey: 'content_opt_it_drops_by_one_octave_4b60a170'
						}
					]
				}
			},
			{
				id: 'strings-q2',
				topicId: 'strings',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Stopping a string at one third of its length multiplies the frequency by what ratio?',
					payload: {
						options: [
							{
								id: 'three',
								text: '3×',
								messageKey: 'content_opt_3_441b314b'
							},
							{
								id: 'two',
								text: '2×',
								messageKey: 'content_opt_2_26abeae5'
							},
							{
								id: 'four',
								text: '4×',
								messageKey: 'content_opt_4_8f47c150'
							}
						]
					},
					messageKey: 'content_stmt_stopping_a_string_at_one_third_of_its_le_c90967c9'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'three'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'Frequency is inversely proportional to the vibrating length: 1/(1/3) = 3.',
					messageKey: 'content_hint_frequency_is_inversely_proportional_to_t_2d368fcb'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'three',
							text: '3×',
							messageKey: 'content_opt_3_441b314b'
						},
						{
							id: 'two',
							text: '2×',
							messageKey: 'content_opt_2_26abeae5'
						},
						{
							id: 'four',
							text: '4×',
							messageKey: 'content_opt_4_8f47c150'
						}
					]
				}
			},
			{
				id: 'strings-q3',
				topicId: 'strings',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'An open string vibrates at 220 Hz. What is the frequency when stopped at half its length?',
					payload: {
						options: [
							{
								id: '440',
								text: '440 Hz',
								messageKey: 'content_opt_440_hz_d0066ab9'
							},
							{
								id: '110',
								text: '110 Hz',
								messageKey: 'content_opt_110_hz_55d11524'
							},
							{
								id: '660',
								text: '660 Hz',
								messageKey: 'content_opt_660_hz_0446d1d9'
							}
						]
					},
					messageKey: 'content_stmt_an_open_string_vibrates_at_220_hz_what_i_779e69a8'
				},
				expectedAnswer: {
					type: 'choice',
					value: '440'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'Halving the length doubles the frequency.',
					messageKey: 'content_hint_halving_the_length_doubles_the_frequency_3ebc144d'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: '440',
							text: '440 Hz',
							messageKey: 'content_opt_440_hz_d0066ab9'
						},
						{
							id: '110',
							text: '110 Hz',
							messageKey: 'content_opt_110_hz_55d11524'
						},
						{
							id: '660',
							text: '660 Hz',
							messageKey: 'content_opt_660_hz_0446d1d9'
						}
					]
				}
			},
			{
				id: 'strings-q4',
				topicId: 'strings',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which string experiment produces an octave above the open string?',
					payload: {
						options: [
							{
								id: 'half',
								text: 'Stopping it at 1/2 of its length',
								messageKey: 'content_opt_stopping_it_at_1_2_of_its_length_c451725e'
							},
							{
								id: 'third',
								text: 'Stopping it at 1/3 of its length',
								messageKey: 'content_opt_stopping_it_at_1_3_of_its_length_6ea355ce'
							},
							{
								id: 'quarter',
								text: 'Stopping it at 1/4 of its length',
								messageKey: 'content_opt_stopping_it_at_1_4_of_its_length_ec3481d3'
							}
						]
					},
					messageKey: 'content_stmt_which_string_experiment_produces_an_octa_9342a586'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'half'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'Half the length gives twice the frequency: an octave.',
					messageKey: 'content_hint_half_the_length_gives_twice_the_frequenc_21fdaf24'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'half',
							text: 'Stopping it at 1/2 of its length',
							messageKey: 'content_opt_stopping_it_at_1_2_of_its_length_c451725e'
						},
						{
							id: 'third',
							text: 'Stopping it at 1/3 of its length',
							messageKey: 'content_opt_stopping_it_at_1_3_of_its_length_6ea355ce'
						},
						{
							id: 'quarter',
							text: 'Stopping it at 1/4 of its length',
							messageKey: 'content_opt_stopping_it_at_1_4_of_its_length_ec3481d3'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
