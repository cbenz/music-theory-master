import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'frequency-perception',
	parentId: 'sound-acoustics',
	title: 'Frequency perception',
	titleKey: 'frequency_perception_title',
	draft: true,
	activity: {
		id: 'activity-frequency-perception',
		titleKey: 'frequency_perception_activity_title',
		descriptionKey: 'frequency_perception_activity_description',
		layer: 'psychoacoustic',
		requiresNotation: false
	},
	steps: [
		{
			id: 'frequency-perception-pitch',
			title: {
				messageKey: 'frequency_perception_step_1_title'
			},
			body: {
				messageKey: 'frequency_perception_step_1_body'
			},
			instruction: {
				messageKey: 'frequency_perception_step_1_instruction'
			},
			blocks: [
				{
					kind: 'hearing-range',
					frequency: 440
				},
				{
					kind: 'sound-properties',
					frequency: 220,
					amplitude: 0.4,
					waveform: 'sine'
				}
			],
			representations: ['waveform', 'audio'],
			checkpoint: {
				question: {
					id: 'frequency-perception-pitch-checkpoint',
					topicId: 'frequency-perception',
					layer: 'psychoacoustic',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'How does the brain perceive frequency?',
						payload: {
							options: [
								{
									id: 'pitch',
									text: 'As pitch',
									messageKey: 'content_opt_as_pitch_f882e305'
								},
								{
									id: 'loudness',
									text: 'As loudness',
									messageKey: 'content_opt_as_loudness_3b995108'
								},
								{
									id: 'timbre',
									text: 'As timbre',
									messageKey: 'content_opt_as_timbre_607efa26'
								}
							]
						},
						messageKey: 'content_stmt_how_does_the_brain_perceive_frequency_5693e8e0'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'pitch'
					},
					representations: ['audio', 'waveform'],
					hint: {
						text: 'Frequency is heard as pitch; a higher frequency sounds higher.',
						messageKey: 'content_hint_frequency_is_heard_as_pitch_a_higher_fre_4db9ba1c'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'pitch',
								text: 'As pitch',
								messageKey: 'content_opt_as_pitch_f882e305'
							},
							{
								id: 'loudness',
								text: 'As loudness',
								messageKey: 'content_opt_as_loudness_3b995108'
							},
							{
								id: 'timbre',
								text: 'As timbre',
								messageKey: 'content_opt_as_timbre_607efa26'
							}
						]
					}
				}
			}
		},
		{
			id: 'frequency-perception-octaves',
			title: {
				messageKey: 'frequency_perception_step_2_title'
			},
			body: {
				messageKey: 'frequency_perception_step_2_body'
			},
			instruction: {
				messageKey: 'frequency_perception_step_2_instruction'
			},
			blocks: [
				{
					kind: 'sound-properties',
					frequency: 880,
					amplitude: 0.4,
					waveform: 'sine'
				}
			],
			representations: ['waveform', 'audio'],
			checkpoint: {
				question: {
					id: 'frequency-perception-octaves-checkpoint',
					topicId: 'frequency-perception',
					layer: 'psychoacoustic',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Which two frequencies are one octave apart?',
						payload: {
							options: [
								{
									id: '220-440',
									text: '220 Hz and 440 Hz',
									messageKey: 'content_opt_220_hz_and_440_hz_c1cd4dbb'
								},
								{
									id: '220-330',
									text: '220 Hz and 330 Hz',
									messageKey: 'content_opt_220_hz_and_330_hz_95a69f12'
								},
								{
									id: '220-660',
									text: '220 Hz and 660 Hz',
									messageKey: 'content_opt_220_hz_and_660_hz_672ab9d3'
								}
							]
						},
						messageKey: 'content_stmt_which_two_frequencies_are_one_octave_apa_c6cf6c03'
					},
					expectedAnswer: {
						type: 'choice',
						value: '220-440'
					},
					representations: ['audio', 'waveform'],
					hint: {
						text: 'An octave doubles the frequency.',
						messageKey: 'content_hint_an_octave_doubles_the_frequency_0374d9ae'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: '220-440',
								text: '220 Hz and 440 Hz',
								messageKey: 'content_opt_220_hz_and_440_hz_c1cd4dbb'
							},
							{
								id: '220-330',
								text: '220 Hz and 330 Hz',
								messageKey: 'content_opt_220_hz_and_330_hz_95a69f12'
							},
							{
								id: '220-660',
								text: '220 Hz and 660 Hz',
								messageKey: 'content_opt_220_hz_and_660_hz_672ab9d3'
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
				id: 'frequency-perception-q1',
				topicId: 'frequency-perception',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'How does the brain perceive frequency?',
					payload: {
						options: [
							{
								id: 'pitch',
								text: 'As pitch',
								messageKey: 'content_opt_as_pitch_f882e305'
							},
							{
								id: 'loudness',
								text: 'As loudness',
								messageKey: 'content_opt_as_loudness_3b995108'
							},
							{
								id: 'timbre',
								text: 'As timbre',
								messageKey: 'content_opt_as_timbre_607efa26'
							}
						]
					},
					messageKey: 'content_stmt_how_does_the_brain_perceive_frequency_5693e8e0'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'pitch'
				},
				representations: ['audio', 'waveform'],
				hint: {
					text: 'Frequency is heard as pitch; a higher frequency sounds higher.',
					messageKey: 'content_hint_frequency_is_heard_as_pitch_a_higher_fre_4db9ba1c'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'pitch',
							text: 'As pitch',
							messageKey: 'content_opt_as_pitch_f882e305'
						},
						{
							id: 'loudness',
							text: 'As loudness',
							messageKey: 'content_opt_as_loudness_3b995108'
						},
						{
							id: 'timbre',
							text: 'As timbre',
							messageKey: 'content_opt_as_timbre_607efa26'
						}
					]
				}
			},
			{
				id: 'frequency-perception-q2',
				topicId: 'frequency-perception',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Doubling a frequency raises the pitch by how much?',
					payload: {
						options: [
							{
								id: 'octave',
								text: 'One octave',
								messageKey: 'content_opt_one_octave_096cd1a5'
							},
							{
								id: 'fifth',
								text: 'A perfect fifth',
								messageKey: 'content_opt_a_perfect_fifth_62ab25cd'
							},
							{
								id: 'semitone',
								text: 'One semitone',
								messageKey: 'content_opt_one_semitone_a506e081'
							}
						]
					},
					messageKey: 'content_stmt_doubling_a_frequency_raises_the_pitch_by_6efef4ab'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'octave'
				},
				representations: ['audio', 'waveform'],
				hint: {
					text: 'A 2:1 frequency ratio is an octave: 220 Hz to 440 Hz, for example.',
					messageKey: 'content_hint_a_2_1_frequency_ratio_is_an_octave_220_h_2bdf12e6'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'octave',
							text: 'One octave',
							messageKey: 'content_opt_one_octave_096cd1a5'
						},
						{
							id: 'fifth',
							text: 'A perfect fifth',
							messageKey: 'content_opt_a_perfect_fifth_62ab25cd'
						},
						{
							id: 'semitone',
							text: 'One semitone',
							messageKey: 'content_opt_one_semitone_a506e081'
						}
					]
				}
			},
			{
				id: 'frequency-perception-q3',
				topicId: 'frequency-perception',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which two frequencies are one octave apart?',
					payload: {
						options: [
							{
								id: '220-440',
								text: '220 Hz and 440 Hz',
								messageKey: 'content_opt_220_hz_and_440_hz_c1cd4dbb'
							},
							{
								id: '220-330',
								text: '220 Hz and 330 Hz',
								messageKey: 'content_opt_220_hz_and_330_hz_95a69f12'
							},
							{
								id: '220-660',
								text: '220 Hz and 660 Hz',
								messageKey: 'content_opt_220_hz_and_660_hz_672ab9d3'
							}
						]
					},
					messageKey: 'content_stmt_which_two_frequencies_are_one_octave_apa_c6cf6c03'
				},
				expectedAnswer: {
					type: 'choice',
					value: '220-440'
				},
				representations: ['audio', 'waveform'],
				hint: {
					text: 'An octave doubles the frequency.',
					messageKey: 'content_hint_an_octave_doubles_the_frequency_0374d9ae'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: '220-440',
							text: '220 Hz and 440 Hz',
							messageKey: 'content_opt_220_hz_and_440_hz_c1cd4dbb'
						},
						{
							id: '220-330',
							text: '220 Hz and 330 Hz',
							messageKey: 'content_opt_220_hz_and_330_hz_95a69f12'
						},
						{
							id: '220-660',
							text: '220 Hz and 660 Hz',
							messageKey: 'content_opt_220_hz_and_660_hz_672ab9d3'
						}
					]
				}
			},
			{
				id: 'frequency-perception-q4',
				topicId: 'frequency-perception',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Does the ear hear every frequency inside 20 Hz–20 kHz equally well?',
					payload: {
						options: [
							{
								id: 'sensitivity',
								text: 'No, the ear is most sensitive around 2–5 kHz',
								messageKey: 'content_opt_no_the_ear_is_most_sensitive_around_2_5_3fcfb3d9'
							},
							{
								id: 'equally',
								text: 'Yes, all frequencies sound equally loud',
								messageKey: 'content_opt_yes_all_frequencies_sound_equally_loud_737cf3bc'
							},
							{
								id: 'none',
								text: 'No, only frequencies below 100 Hz are audible',
								messageKey: 'content_opt_no_only_frequencies_below_100_hz_are_aud_ed2d139e'
							}
						]
					},
					messageKey: 'content_stmt_does_the_ear_hear_every_frequency_inside_55efc314'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'sensitivity'
				},
				representations: ['audio', 'waveform'],
				hint: {
					text: 'Hearing sensitivity varies with frequency, peaking around 2–5 kHz.',
					messageKey: 'content_hint_hearing_sensitivity_varies_with_frequenc_ba9845c1'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'sensitivity',
							text: 'No, the ear is most sensitive around 2–5 kHz',
							messageKey: 'content_opt_no_the_ear_is_most_sensitive_around_2_5_3fcfb3d9'
						},
						{
							id: 'equally',
							text: 'Yes, all frequencies sound equally loud',
							messageKey: 'content_opt_yes_all_frequencies_sound_equally_loud_737cf3bc'
						},
						{
							id: 'none',
							text: 'No, only frequencies below 100 Hz are audible',
							messageKey: 'content_opt_no_only_frequencies_below_100_hz_are_aud_ed2d139e'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
