import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'adsr-envelope',
	parentId: 'sound-acoustics',
	title: 'ADSR envelope',
	titleKey: 'adsr_envelope_title',
	draft: true,
	activity: {
		id: 'activity-adsr-envelope',
		titleKey: 'adsr_envelope_activity_title',
		descriptionKey: 'adsr_envelope_activity_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'adsr-envelope-shape',
			title: {
				messageKey: 'adsr_envelope_step_1_title'
			},
			body: {
				messageKey: 'adsr_envelope_step_1_body'
			},
			instruction: {
				messageKey: 'adsr_envelope_step_1_instruction'
			},
			blocks: [
				{
					kind: 'envelope',
					preset: 'piano',
					frequency: 330
				}
			],
			representations: ['waveform', 'audio'],
			checkpoint: {
				question: {
					id: 'adsr-envelope-shape-checkpoint',
					topicId: 'adsr-envelope',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Which ADSR stage sets how long the sound takes to rise to its peak level?',
						payload: {
							options: [
								{
									id: 'attack',
									text: 'Attack (A)',
									messageKey: 'content_opt_attack_a_cfbfc007'
								},
								{
									id: 'decay',
									text: 'Decay (D)',
									messageKey: 'content_opt_decay_d_78dcf64d'
								},
								{
									id: 'release',
									text: 'Release (R)',
									messageKey: 'content_opt_release_r_741c3eef'
								}
							]
						},
						messageKey: 'content_stmt_which_adsr_stage_sets_how_long_the_sound_18c03f8d'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'attack'
					},
					representations: ['waveform', 'audio'],
					hint: {
						text: 'Attack controls the rise time along the horizontal time axis.',
						messageKey: 'content_hint_attack_controls_the_rise_time_along_the_962059bf'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'attack',
								text: 'Attack (A)',
								messageKey: 'content_opt_attack_a_cfbfc007'
							},
							{
								id: 'decay',
								text: 'Decay (D)',
								messageKey: 'content_opt_decay_d_78dcf64d'
							},
							{
								id: 'release',
								text: 'Release (R)',
								messageKey: 'content_opt_release_r_741c3eef'
							}
						]
					}
				}
			}
		},
		{
			id: 'adsr-envelope-loop',
			title: {
				messageKey: 'adsr_envelope_step_2_title'
			},
			body: {
				messageKey: 'adsr_envelope_step_2_body'
			},
			instruction: {
				messageKey: 'adsr_envelope_step_2_instruction'
			},
			blocks: [
				{
					kind: 'envelope',
					preset: 'organ',
					frequency: 440
				}
			],
			representations: ['waveform', 'audio'],
			checkpoint: {
				question: {
					id: 'adsr-envelope-loop-checkpoint',
					topicId: 'adsr-envelope',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Which stage controls how long the sound fades away after the hold?',
						payload: {
							options: [
								{
									id: 'release',
									text: 'Release (R)',
									messageKey: 'content_opt_release_r_741c3eef'
								},
								{
									id: 'decay',
									text: 'Decay (D)',
									messageKey: 'content_opt_decay_d_78dcf64d'
								},
								{
									id: 'attack',
									text: 'Attack (A)',
									messageKey: 'content_opt_attack_a_cfbfc007'
								}
							]
						},
						messageKey: 'content_stmt_which_stage_controls_how_long_the_sound_a1f9d7e6'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'release'
					},
					representations: ['waveform', 'audio'],
					hint: {
						text: 'Release is the fade-out time after the sustain stage.',
						messageKey: 'content_hint_release_is_the_fade_out_time_after_the_s_37966273'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'release',
								text: 'Release (R)',
								messageKey: 'content_opt_release_r_741c3eef'
							},
							{
								id: 'decay',
								text: 'Decay (D)',
								messageKey: 'content_opt_decay_d_78dcf64d'
							},
							{
								id: 'attack',
								text: 'Attack (A)',
								messageKey: 'content_opt_attack_a_cfbfc007'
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
				id: 'adsr-envelope-q1',
				topicId: 'adsr-envelope',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which ADSR stage sets how long the sound takes to rise to its peak level?',
					payload: {
						options: [
							{
								id: 'attack',
								text: 'Attack (A)',
								messageKey: 'content_opt_attack_a_cfbfc007'
							},
							{
								id: 'decay',
								text: 'Decay (D)',
								messageKey: 'content_opt_decay_d_78dcf64d'
							},
							{
								id: 'release',
								text: 'Release (R)',
								messageKey: 'content_opt_release_r_741c3eef'
							}
						]
					},
					messageKey: 'content_stmt_which_adsr_stage_sets_how_long_the_sound_18c03f8d'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'attack'
				},
				representations: ['waveform', 'audio'],
				hint: {
					text: 'Attack controls the rise time along the horizontal time axis.',
					messageKey: 'content_hint_attack_controls_the_rise_time_along_the_962059bf'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'attack',
							text: 'Attack (A)',
							messageKey: 'content_opt_attack_a_cfbfc007'
						},
						{
							id: 'decay',
							text: 'Decay (D)',
							messageKey: 'content_opt_decay_d_78dcf64d'
						},
						{
							id: 'release',
							text: 'Release (R)',
							messageKey: 'content_opt_release_r_741c3eef'
						}
					]
				}
			},
			{
				id: 'adsr-envelope-q2',
				topicId: 'adsr-envelope',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'On an envelope curve, what does the sustain (S) parameter control?',
					payload: {
						options: [
							{
								id: 'vertical',
								text: 'The vertical level held after decay',
								messageKey: 'content_opt_the_vertical_level_held_after_decay_154ce05a'
							},
							{
								id: 'horizontal',
								text: 'The horizontal duration of the hold',
								messageKey: 'content_opt_the_horizontal_duration_of_the_hold_929fb0ee'
							},
							{
								id: 'rise',
								text: 'The rise speed of the attack',
								messageKey: 'content_opt_the_rise_speed_of_the_attack_a811d4e4'
							}
						]
					},
					messageKey: 'content_stmt_on_an_envelope_curve_what_does_the_susta_d8c0a6d2'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'vertical'
				},
				representations: ['waveform', 'audio'],
				hint: {
					text: 'Sustain sets a level (height on the vertical axis), not a duration; the hold duration is fixed.',
					messageKey: 'content_hint_sustain_sets_a_level_height_on_the_verti_1c2d7e4e'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'vertical',
							text: 'The vertical level held after decay',
							messageKey: 'content_opt_the_vertical_level_held_after_decay_154ce05a'
						},
						{
							id: 'horizontal',
							text: 'The horizontal duration of the hold',
							messageKey: 'content_opt_the_horizontal_duration_of_the_hold_929fb0ee'
						},
						{
							id: 'rise',
							text: 'The rise speed of the attack',
							messageKey: 'content_opt_the_rise_speed_of_the_attack_a811d4e4'
						}
					]
				}
			},
			{
				id: 'adsr-envelope-q3',
				topicId: 'adsr-envelope',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which stage controls how long the sound fades away after the hold?',
					payload: {
						options: [
							{
								id: 'release',
								text: 'Release (R)',
								messageKey: 'content_opt_release_r_741c3eef'
							},
							{
								id: 'decay',
								text: 'Decay (D)',
								messageKey: 'content_opt_decay_d_78dcf64d'
							},
							{
								id: 'attack',
								text: 'Attack (A)',
								messageKey: 'content_opt_attack_a_cfbfc007'
							}
						]
					},
					messageKey: 'content_stmt_which_stage_controls_how_long_the_sound_a1f9d7e6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'release'
				},
				representations: ['waveform', 'audio'],
				hint: {
					text: 'Release is the fade-out time after the sustain stage.',
					messageKey: 'content_hint_release_is_the_fade_out_time_after_the_s_37966273'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'release',
							text: 'Release (R)',
							messageKey: 'content_opt_release_r_741c3eef'
						},
						{
							id: 'decay',
							text: 'Decay (D)',
							messageKey: 'content_opt_decay_d_78dcf64d'
						},
						{
							id: 'attack',
							text: 'Attack (A)',
							messageKey: 'content_opt_attack_a_cfbfc007'
						}
					]
				}
			},
			{
				id: 'adsr-envelope-q4',
				topicId: 'adsr-envelope',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What happens when decay is set to zero?',
					payload: {
						options: [
							{
								id: 'instant',
								text: 'The level drops straight to the sustain level, safely',
								messageKey: 'content_opt_the_level_drops_straight_to_the_sustain_0887476d'
							},
							{
								id: 'crash',
								text: 'The envelope crashes because it divides by zero',
								messageKey: 'content_opt_the_envelope_crashes_because_it_divides_59cd821a'
							},
							{
								id: 'silent',
								text: 'The sound is always silent',
								messageKey: 'content_opt_the_sound_is_always_silent_6917fbc6'
							}
						]
					},
					messageKey: 'content_stmt_what_happens_when_decay_is_set_to_zero_7d2673a6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'instant'
				},
				representations: ['waveform', 'audio'],
				hint: {
					text: 'A zero decay is valid: the envelope goes from the peak to the sustain level immediately, with no division by zero.',
					messageKey: 'content_hint_a_zero_decay_is_valid_the_envelope_goes_27dc9ca5'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'instant',
							text: 'The level drops straight to the sustain level, safely',
							messageKey: 'content_opt_the_level_drops_straight_to_the_sustain_0887476d'
						},
						{
							id: 'crash',
							text: 'The envelope crashes because it divides by zero',
							messageKey: 'content_opt_the_envelope_crashes_because_it_divides_59cd821a'
						},
						{
							id: 'silent',
							text: 'The sound is always silent',
							messageKey: 'content_opt_the_sound_is_always_silent_6917fbc6'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
