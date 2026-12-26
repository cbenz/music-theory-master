import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'frequency',
	parentId: 'sound-acoustics',
	title: 'Frequency',
	titleKey: 'topic_frequency',
	draft: true,
	activity: {
		id: 'tutorial-vibration-to-pitch',
		titleKey: 'activity_tutorial_vibration_to_pitch',
		descriptionKey: 'tutorial_vibration_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'vibration',
			body: {
				text: 'Every sound starts with a vibration. A drum skin, a guitar string or a column of air moves back and forth and pushes the air around it. Play the oscillator below: move the frequency and listen to how the vibration becomes a sound.',
				messageKey: 'tutorial_vibration_step_vibration_text'
			},
			blocks: [
				{
					kind: 'oscillator',
					frequency: 220,
					minFrequency: 100,
					maxFrequency: 880
				}
			],
			representations: ['audio'],
			checkpoint: {
				question: {
					id: 'vibration-checkpoint',
					topicId: 'frequency',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'What does a vibrating guitar string do to the air around it?',
						payload: {
							options: [
								{
									id: 'pushes-air',
									text: 'It pushes the air back and forth',
									messageKey: 'content_opt_it_pushes_the_air_back_and_forth_8f7f30d1'
								},
								{
									id: 'leaves-air-still',
									text: 'It leaves the air still',
									messageKey: 'content_opt_it_leaves_the_air_still_de292635'
								},
								{
									id: 'removes-air',
									text: 'It removes the air around it',
									messageKey: 'content_opt_it_removes_the_air_around_it_3a99997a'
								}
							]
						},
						messageKey: 'content_stmt_what_does_a_vibrating_guitar_string_do_t_d83caa68'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'pushes-air'
					},
					representations: ['audio', 'waveform'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'pushes-air',
								text: 'It pushes the air back and forth',
								messageKey: 'content_opt_it_pushes_the_air_back_and_forth_8f7f30d1'
							},
							{
								id: 'leaves-air-still',
								text: 'It leaves the air still',
								messageKey: 'content_opt_it_leaves_the_air_still_de292635'
							},
							{
								id: 'removes-air',
								text: 'It removes the air around it',
								messageKey: 'content_opt_it_removes_the_air_around_it_3a99997a'
							}
						]
					}
				}
			}
		},
		{
			id: 'frequency',
			body: {
				text: 'Frequency is the number of vibrations per second, measured in hertz (Hz). Doubling the number of vibrations produces a wave that repeats twice as fast. Try 220 Hz, then 440 Hz, then 880 Hz: each doubling is one octave higher.',
				messageKey: 'tutorial_vibration_step_frequency_text'
			},
			blocks: [
				{
					kind: 'oscillator',
					frequency: 440,
					minFrequency: 110,
					maxFrequency: 1760
				}
			],
			representations: ['audio']
		},
		{
			id: 'pitch',
			body: {
				text: 'Our ear hears frequency as pitch: more vibrations per second sound higher, fewer sound lower. That is why a short flute sounds bright and high while a large drum sounds deep and low. Listen to one last time and notice where the pitch sits.',
				messageKey: 'tutorial_vibration_step_pitch_text'
			},
			blocks: [
				{
					kind: 'oscillator',
					frequency: 880,
					minFrequency: 220,
					maxFrequency: 1760
				}
			],
			representations: ['audio']
		}
	],
	quiz: {
		length: 6,
		difficulty: 'medium',
		kind: 'draft',
		questions: [
			{
				id: 'vibration-q1',
				topicId: 'frequency',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What does a vibrating guitar string do to the air around it?',
					payload: {
						options: [
							{
								id: 'pushes-air',
								text: 'It pushes the air back and forth',
								messageKey: 'content_opt_it_pushes_the_air_back_and_forth_8f7f30d1'
							},
							{
								id: 'leaves-air-still',
								text: 'It leaves the air still',
								messageKey: 'content_opt_it_leaves_the_air_still_de292635'
							},
							{
								id: 'removes-air',
								text: 'It removes the air around it',
								messageKey: 'content_opt_it_removes_the_air_around_it_3a99997a'
							}
						]
					},
					messageKey: 'content_stmt_what_does_a_vibrating_guitar_string_do_t_d83caa68'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'pushes-air'
				},
				representations: ['audio', 'waveform'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'pushes-air',
							text: 'It pushes the air back and forth',
							messageKey: 'content_opt_it_pushes_the_air_back_and_forth_8f7f30d1'
						},
						{
							id: 'leaves-air-still',
							text: 'It leaves the air still',
							messageKey: 'content_opt_it_leaves_the_air_still_de292635'
						},
						{
							id: 'removes-air',
							text: 'It removes the air around it',
							messageKey: 'content_opt_it_removes_the_air_around_it_3a99997a'
						}
					]
				}
			},
			{
				id: 'vibration-q2',
				topicId: 'frequency',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'A string vibrates faster. What happens to the pitch you hear?',
					payload: {
						options: [
							{
								id: 'higher-pitch',
								text: 'The pitch sounds higher',
								messageKey: 'content_opt_the_pitch_sounds_higher_2a9053eb'
							},
							{
								id: 'lower-pitch',
								text: 'The pitch sounds lower',
								messageKey: 'content_opt_the_pitch_sounds_lower_d859eb8a'
							},
							{
								id: 'same-pitch',
								text: 'The pitch stays the same',
								messageKey: 'content_opt_the_pitch_stays_the_same_434e33f9'
							}
						]
					},
					messageKey: 'content_stmt_a_string_vibrates_faster_what_happens_to_6ccae8ea'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'higher-pitch'
				},
				representations: ['audio', 'waveform'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'higher-pitch',
							text: 'The pitch sounds higher',
							messageKey: 'content_opt_the_pitch_sounds_higher_2a9053eb'
						},
						{
							id: 'lower-pitch',
							text: 'The pitch sounds lower',
							messageKey: 'content_opt_the_pitch_sounds_lower_d859eb8a'
						},
						{
							id: 'same-pitch',
							text: 'The pitch stays the same',
							messageKey: 'content_opt_the_pitch_stays_the_same_434e33f9'
						}
					]
				}
			},
			{
				id: 'compare-pitch-196-392',
				topicId: 'frequency',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Listen to the two pitches. Compare the second pitch with the first.',
					payload: {
						kind: 'compare-pitch',
						firstFrequencyHz: 196,
						secondFrequencyHz: 392
					},
					messageKey: 'content_stmt_listen_to_the_two_pitches_compare_the_se_f669907c'
				},
				expectedAnswer: {
					type: 'pitch-comparison',
					value: 'higher'
				},
				representations: ['audio'],
				parameters: {
					firstFrequencyHz: 196,
					secondFrequencyHz: 392,
					relation: 'higher',
					kind: 'choice',
					options: [
						{
							id: 'higher',
							text: 'Higher',
							messageKey: 'content_opt_higher_062787aa'
						},
						{
							id: 'lower',
							text: 'Lower',
							messageKey: 'content_opt_lower_b91eed4b'
						},
						{
							id: 'equal',
							text: 'Equal',
							messageKey: 'content_opt_equal_a472ce8d'
						}
					]
				}
			},
			{
				id: 'compare-pitch-523.25-261.63',
				topicId: 'frequency',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Listen to the two pitches. Compare the second pitch with the first.',
					payload: {
						kind: 'compare-pitch',
						firstFrequencyHz: 523.25,
						secondFrequencyHz: 261.63
					},
					messageKey: 'content_stmt_listen_to_the_two_pitches_compare_the_se_f669907c'
				},
				expectedAnswer: {
					type: 'pitch-comparison',
					value: 'lower'
				},
				representations: ['audio'],
				parameters: {
					firstFrequencyHz: 523.25,
					secondFrequencyHz: 261.63,
					relation: 'lower',
					kind: 'choice',
					options: [
						{
							id: 'higher',
							text: 'Higher',
							messageKey: 'content_opt_higher_062787aa'
						},
						{
							id: 'lower',
							text: 'Lower',
							messageKey: 'content_opt_lower_b91eed4b'
						},
						{
							id: 'equal',
							text: 'Equal',
							messageKey: 'content_opt_equal_a472ce8d'
						}
					]
				}
			},
			{
				id: 'compare-pitch-349.23-493.88',
				topicId: 'frequency',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Listen to the two pitches. Compare the second pitch with the first.',
					payload: {
						kind: 'compare-pitch',
						firstFrequencyHz: 349.23,
						secondFrequencyHz: 493.88
					},
					messageKey: 'content_stmt_listen_to_the_two_pitches_compare_the_se_f669907c'
				},
				expectedAnswer: {
					type: 'pitch-comparison',
					value: 'higher'
				},
				representations: ['audio'],
				parameters: {
					firstFrequencyHz: 349.23,
					secondFrequencyHz: 493.88,
					relation: 'higher',
					kind: 'choice',
					options: [
						{
							id: 'higher',
							text: 'Higher',
							messageKey: 'content_opt_higher_062787aa'
						},
						{
							id: 'lower',
							text: 'Lower',
							messageKey: 'content_opt_lower_b91eed4b'
						},
						{
							id: 'equal',
							text: 'Equal',
							messageKey: 'content_opt_equal_a472ce8d'
						}
					]
				}
			},
			{
				id: 'compare-pitch-349.23-220',
				topicId: 'frequency',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Listen to the two pitches. Compare the second pitch with the first.',
					payload: {
						kind: 'compare-pitch',
						firstFrequencyHz: 349.23,
						secondFrequencyHz: 220
					},
					messageKey: 'content_stmt_listen_to_the_two_pitches_compare_the_se_f669907c'
				},
				expectedAnswer: {
					type: 'pitch-comparison',
					value: 'lower'
				},
				representations: ['audio'],
				parameters: {
					firstFrequencyHz: 349.23,
					secondFrequencyHz: 220,
					relation: 'lower',
					kind: 'choice',
					options: [
						{
							id: 'higher',
							text: 'Higher',
							messageKey: 'content_opt_higher_062787aa'
						},
						{
							id: 'lower',
							text: 'Lower',
							messageKey: 'content_opt_lower_b91eed4b'
						},
						{
							id: 'equal',
							text: 'Equal',
							messageKey: 'content_opt_equal_a472ce8d'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
