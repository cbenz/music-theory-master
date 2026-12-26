import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'sound-properties',
	parentId: 'sound-acoustics',
	title: 'Properties of sound',
	titleKey: 'sound_properties_title',
	draft: true,
	activity: {
		id: 'activity-sound-properties',
		titleKey: 'sound_properties_activity_title',
		descriptionKey: 'sound_properties_activity_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'sound-properties-speaker',
			title: {
				messageKey: 'sound_properties_step_1_title'
			},
			body: {
				messageKey: 'sound_properties_step_1_body'
			},
			instruction: {
				messageKey: 'sound_properties_step_1_instruction'
			},
			blocks: [
				{
					kind: 'sound-properties',
					frequency: 220,
					amplitude: 0.5,
					waveform: 'sine'
				}
			],
			representations: ['waveform', 'audio'],
			checkpoint: {
				question: {
					id: 'sound-properties-speaker-checkpoint',
					topicId: 'sound-properties',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'What changes when you increase the frequency of a sound wave?',
						payload: {
							options: [
								{
									id: 'higher',
									text: 'The pitch sounds higher',
									messageKey: 'content_opt_the_pitch_sounds_higher_2a9053eb'
								},
								{
									id: 'lower',
									text: 'The pitch sounds lower',
									messageKey: 'content_opt_the_pitch_sounds_lower_d859eb8a'
								},
								{
									id: 'louder',
									text: 'The sound becomes louder',
									messageKey: 'content_opt_the_sound_becomes_louder_d8bb00d5'
								}
							]
						},
						messageKey: 'content_stmt_what_changes_when_you_increase_the_frequ_88546019'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'higher'
					},
					representations: ['waveform', 'spectrum'],
					hint: {
						text: 'Frequency is the number of vibrations per second; more vibrations mean a higher pitch.',
						messageKey: 'content_hint_frequency_is_the_number_of_vibrations_pe_34a5aed8'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'higher',
								text: 'The pitch sounds higher',
								messageKey: 'content_opt_the_pitch_sounds_higher_2a9053eb'
							},
							{
								id: 'lower',
								text: 'The pitch sounds lower',
								messageKey: 'content_opt_the_pitch_sounds_lower_d859eb8a'
							},
							{
								id: 'louder',
								text: 'The sound becomes louder',
								messageKey: 'content_opt_the_sound_becomes_louder_d8bb00d5'
							}
						]
					}
				}
			}
		},
		{
			id: 'sound-properties-speaker-controls',
			title: {
				messageKey: 'sound_properties_step_2_title'
			},
			body: {
				messageKey: 'sound_properties_step_2_body'
			},
			instruction: {
				messageKey: 'sound_properties_step_2_instruction'
			},
			blocks: [
				{
					kind: 'sound-properties',
					frequency: 440,
					amplitude: 0.3,
					waveform: 'sine'
				}
			],
			representations: ['waveform', 'spectrum', 'audio'],
			checkpoint: {
				question: {
					id: 'sound-properties-speaker-controls-checkpoint',
					topicId: 'sound-properties',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'How does a loudspeaker produce sound?',
						payload: {
							options: [
								{
									id: 'air',
									text: 'Its cone pushes the air back and forth',
									messageKey: 'content_opt_its_cone_pushes_the_air_back_and_forth_09b2b416'
								},
								{
									id: 'light',
									text: 'It emits flashes of light',
									messageKey: 'content_opt_it_emits_flashes_of_light_069c0459'
								},
								{
									id: 'heat',
									text: 'It heats the room without moving',
									messageKey: 'content_opt_it_heats_the_room_without_moving_733230af'
								}
							]
						},
						messageKey: 'content_stmt_how_does_a_loudspeaker_produce_sound_de5e91bc'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'air'
					},
					representations: ['waveform', 'spectrum'],
					hint: {
						text: 'The moving cone compresses and stretches the air, creating a pressure wave.',
						messageKey: 'content_hint_the_moving_cone_compresses_and_stretches_a74cc5ef'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'air',
								text: 'Its cone pushes the air back and forth',
								messageKey: 'content_opt_its_cone_pushes_the_air_back_and_forth_09b2b416'
							},
							{
								id: 'light',
								text: 'It emits flashes of light',
								messageKey: 'content_opt_it_emits_flashes_of_light_069c0459'
							},
							{
								id: 'heat',
								text: 'It heats the room without moving',
								messageKey: 'content_opt_it_heats_the_room_without_moving_733230af'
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
				id: 'sound-properties-q1',
				topicId: 'sound-properties',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What changes when you increase the frequency of a sound wave?',
					payload: {
						options: [
							{
								id: 'higher',
								text: 'The pitch sounds higher',
								messageKey: 'content_opt_the_pitch_sounds_higher_2a9053eb'
							},
							{
								id: 'lower',
								text: 'The pitch sounds lower',
								messageKey: 'content_opt_the_pitch_sounds_lower_d859eb8a'
							},
							{
								id: 'louder',
								text: 'The sound becomes louder',
								messageKey: 'content_opt_the_sound_becomes_louder_d8bb00d5'
							}
						]
					},
					messageKey: 'content_stmt_what_changes_when_you_increase_the_frequ_88546019'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'higher'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'Frequency is the number of vibrations per second; more vibrations mean a higher pitch.',
					messageKey: 'content_hint_frequency_is_the_number_of_vibrations_pe_34a5aed8'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'higher',
							text: 'The pitch sounds higher',
							messageKey: 'content_opt_the_pitch_sounds_higher_2a9053eb'
						},
						{
							id: 'lower',
							text: 'The pitch sounds lower',
							messageKey: 'content_opt_the_pitch_sounds_lower_d859eb8a'
						},
						{
							id: 'louder',
							text: 'The sound becomes louder',
							messageKey: 'content_opt_the_sound_becomes_louder_d8bb00d5'
						}
					]
				}
			},
			{
				id: 'sound-properties-q2',
				topicId: 'sound-properties',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What changes when you increase the amplitude of a sound wave?',
					payload: {
						options: [
							{
								id: 'louder',
								text: 'The sound becomes louder',
								messageKey: 'content_opt_the_sound_becomes_louder_d8bb00d5'
							},
							{
								id: 'higher',
								text: 'The pitch sounds higher',
								messageKey: 'content_opt_the_pitch_sounds_higher_2a9053eb'
							},
							{
								id: 'faster',
								text: 'The waveform repeats faster',
								messageKey: 'content_opt_the_waveform_repeats_faster_26828c00'
							}
						]
					},
					messageKey: 'content_stmt_what_changes_when_you_increase_the_ampli_19245042'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'louder'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'Amplitude is how far the air moves back and forth; a larger displacement is heard as louder.',
					messageKey: 'content_hint_amplitude_is_how_far_the_air_moves_back_be3f305a'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'louder',
							text: 'The sound becomes louder',
							messageKey: 'content_opt_the_sound_becomes_louder_d8bb00d5'
						},
						{
							id: 'higher',
							text: 'The pitch sounds higher',
							messageKey: 'content_opt_the_pitch_sounds_higher_2a9053eb'
						},
						{
							id: 'faster',
							text: 'The waveform repeats faster',
							messageKey: 'content_opt_the_waveform_repeats_faster_26828c00'
						}
					]
				}
			},
			{
				id: 'sound-properties-q3',
				topicId: 'sound-properties',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'How does a loudspeaker produce sound?',
					payload: {
						options: [
							{
								id: 'air',
								text: 'Its cone pushes the air back and forth',
								messageKey: 'content_opt_its_cone_pushes_the_air_back_and_forth_09b2b416'
							},
							{
								id: 'light',
								text: 'It emits flashes of light',
								messageKey: 'content_opt_it_emits_flashes_of_light_069c0459'
							},
							{
								id: 'heat',
								text: 'It heats the room without moving',
								messageKey: 'content_opt_it_heats_the_room_without_moving_733230af'
							}
						]
					},
					messageKey: 'content_stmt_how_does_a_loudspeaker_produce_sound_de5e91bc'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'air'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'The moving cone compresses and stretches the air, creating a pressure wave.',
					messageKey: 'content_hint_the_moving_cone_compresses_and_stretches_a74cc5ef'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'air',
							text: 'Its cone pushes the air back and forth',
							messageKey: 'content_opt_its_cone_pushes_the_air_back_and_forth_09b2b416'
						},
						{
							id: 'light',
							text: 'It emits flashes of light',
							messageKey: 'content_opt_it_emits_flashes_of_light_069c0459'
						},
						{
							id: 'heat',
							text: 'It heats the room without moving',
							messageKey: 'content_opt_it_heats_the_room_without_moving_733230af'
						}
					]
				}
			},
			{
				id: 'sound-properties-q4',
				topicId: 'sound-properties',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What does the waveform view show?',
					payload: {
						options: [
							{
								id: 'time',
								text: 'How the air pressure changes over time',
								messageKey: 'content_opt_how_the_air_pressure_changes_over_time_94b4bedc'
							},
							{
								id: 'frequencies',
								text: 'The frequencies contained in the sound',
								messageKey: 'content_opt_the_frequencies_contained_in_the_sound_98a981ef'
							},
							{
								id: 'duration',
								text: 'Only how long the sound lasts',
								messageKey: 'content_opt_only_how_long_the_sound_lasts_2496910c'
							}
						]
					},
					messageKey: 'content_stmt_what_does_the_waveform_view_show_37326565'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'time'
				},
				representations: ['waveform', 'spectrum'],
				hint: {
					text: 'The waveform plots air pressure against time; the spectrum shows frequencies.',
					messageKey: 'content_hint_the_waveform_plots_air_pressure_against_bb62f73e'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'time',
							text: 'How the air pressure changes over time',
							messageKey: 'content_opt_how_the_air_pressure_changes_over_time_94b4bedc'
						},
						{
							id: 'frequencies',
							text: 'The frequencies contained in the sound',
							messageKey: 'content_opt_the_frequencies_contained_in_the_sound_98a981ef'
						},
						{
							id: 'duration',
							text: 'Only how long the sound lasts',
							messageKey: 'content_opt_only_how_long_the_sound_lasts_2496910c'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
