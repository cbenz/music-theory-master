import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'intervals',
	parentId: 'intervals-section',
	title: 'Intervals',
	titleKey: 'activity_tutorial_intervals',
	draft: true,
	activity: {
		id: 'tutorial-intervals',
		titleKey: 'activity_tutorial_intervals',
		descriptionKey: 'tutorial_intervals_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false
	},
	steps: [
		{
			id: 'intervals-step-1',
			body: {
				text: 'An interval is the distance between two notes. Its generic size counts letter names from the first note to the second: C to D is a second, C to E is a third, C to G is a fifth. Click two notes on the representation below to see their interval.',
				messageKey: 'tutorial_intervals_step_1_text'
			},
			blocks: [
				{
					kind: 'interval',
					mode: 'identify'
				}
			],
			representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
			checkpoint: {
				question: {
					id: 'intervals-step-1-checkpoint',
					topicId: 'intervals',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'How many letter names does a third span, counting both ends?',
						payload: {
							options: [
								{
									id: '2',
									text: '2',
									messageKey: 'content_opt_2_da4b9237'
								},
								{
									id: '3',
									text: '3',
									messageKey: 'content_opt_3_77de68da'
								},
								{
									id: '4',
									text: '4',
									messageKey: 'content_opt_4_1b645389'
								}
							]
						},
						messageKey: 'content_stmt_how_many_letter_names_does_a_third_span_fdd3ca6f'
					},
					expectedAnswer: {
						type: 'choice',
						value: '3'
					},
					representations: ['keyboard', 'staff', 'degrees'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: '2',
								text: '2',
								messageKey: 'content_opt_2_da4b9237'
							},
							{
								id: '3',
								text: '3',
								messageKey: 'content_opt_3_77de68da'
							},
							{
								id: '4',
								text: '4',
								messageKey: 'content_opt_4_1b645389'
							}
						]
					}
				}
			}
		},
		{
			id: 'intervals-step-2',
			body: {
				text: 'Quality says how wide that distance is inside its size. On C, a third can be minor (E flat) or major (E natural); a fifth is perfect when it spans seven semitones. Switch the representation to compare the same interval on the staff, the keyboard, the degrees, solfège or the chromatic circle.',
				messageKey: 'tutorial_intervals_step_2_text'
			},
			blocks: [
				{
					kind: 'interval',
					mode: 'construct',
					natureId: 'major-third',
					rootNoteId: 'C4'
				}
			],
			representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
			checkpoint: {
				question: {
					id: 'intervals-step-2-checkpoint',
					topicId: 'intervals',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Which interval is C to E?',
						payload: {
							options: [
								{
									id: 'major-third',
									text: 'Major third',
									messageKey: 'interval_label_major_third'
								},
								{
									id: 'minor-third',
									text: 'Minor third',
									messageKey: 'interval_label_minor_third'
								},
								{
									id: 'perfect-fourth',
									text: 'Perfect fourth',
									messageKey: 'interval_label_perfect_fourth'
								}
							]
						},
						messageKey: 'content_stmt_which_interval_is_c_to_e_f1564e99'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'major-third'
					},
					representations: ['keyboard', 'staff', 'degrees'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'major-third',
								text: 'Major third',
								messageKey: 'interval_label_major_third'
							},
							{
								id: 'minor-third',
								text: 'Minor third',
								messageKey: 'interval_label_minor_third'
							},
							{
								id: 'perfect-fourth',
								text: 'Perfect fourth',
								messageKey: 'interval_label_perfect_fourth'
							}
						]
					}
				}
			}
		},
		{
			id: 'intervals-step-3',
			body: {
				text: 'Spelling matters: the minor third above C is E flat, never D sharp, even though they sound the same on a piano. Build a few intervals from a starting note below and listen to the two notes in order.',
				messageKey: 'tutorial_intervals_step_3_text'
			},
			blocks: [
				{
					kind: 'interval',
					mode: 'construct',
					natureId: 'minor-third',
					rootNoteId: 'C4'
				}
			],
			representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
			checkpoint: {
				question: {
					id: 'intervals-step-3-checkpoint',
					topicId: 'intervals',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'A major third inverted becomes which interval?',
						payload: {
							options: [
								{
									id: 'minor-sixth',
									text: 'Minor sixth',
									messageKey: 'interval_label_minor_sixth'
								},
								{
									id: 'major-sixth',
									text: 'Major sixth',
									messageKey: 'interval_label_major_sixth'
								},
								{
									id: 'minor-third',
									text: 'Minor third',
									messageKey: 'interval_label_minor_third'
								}
							]
						},
						messageKey: 'content_stmt_a_major_third_inverted_becomes_which_int_87565735'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'minor-sixth'
					},
					representations: ['keyboard', 'staff', 'degrees'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'minor-sixth',
								text: 'Minor sixth',
								messageKey: 'interval_label_minor_sixth'
							},
							{
								id: 'major-sixth',
								text: 'Major sixth',
								messageKey: 'interval_label_major_sixth'
							},
							{
								id: 'minor-third',
								text: 'Minor third',
								messageKey: 'interval_label_minor_third'
							}
						]
					}
				}
			}
		},
		{
			id: 'intervals-step-4',
			body: {
				text: 'You can now read an interval from two notes and rebuild it from its name and a starting note. Keep exploring intervals freely, across every representation.',
				messageKey: 'tutorial_intervals_step_4_text'
			},
			blocks: [
				{
					kind: 'interval',
					mode: 'identify'
				}
			],
			representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege']
		}
	],
	quiz: {
		length: 41,
		difficulty: 'medium',
		kind: 'draft',
		questions: [
			{
				id: 'interval-fifth',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which interval separates these two notes?',
					messageKey: 'content_stmt_which_interval_separates_these_two_notes_4b425e81'
				},
				expectedAnswer: {
					type: 'interval',
					value: 'perfect-fifth'
				},
				representations: ['keyboard', 'staff', 'degrees'],
				hint: {
					text: 'Count the letter names from the first note to the second, both included.',
					messageKey: 'content_hint_count_the_letter_names_from_the_first_no_eb858be9'
				},
				parameters: {
					kind: 'choice',
					promptNotes: ['C4', 'G4'],
					options: [
						{
							id: 'perfect-fifth',
							text: 'Perfect fifth',
							messageKey: 'interval_label_perfect_fifth'
						},
						{
							id: 'major-third',
							text: 'Major third',
							messageKey: 'interval_label_major_third'
						},
						{
							id: 'perfect-fourth',
							text: 'Perfect fourth',
							messageKey: 'interval_label_perfect_fourth'
						}
					]
				}
			},
			{
				id: 'interval-semitones',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'How many semitones are in this interval?',
					messageKey: 'content_stmt_how_many_semitones_are_in_this_interval_49281c34'
				},
				expectedAnswer: {
					type: 'number',
					value: 7
				},
				representations: ['keyboard', 'staff', 'degrees'],
				hint: {
					text: 'A perfect fifth spans seven semitones.',
					messageKey: 'content_hint_a_perfect_fifth_spans_seven_semitones_bf04b1c0'
				},
				parameters: {
					kind: 'number',
					promptNotes: ['C4', 'G4'],
					min: 0,
					max: 12
				}
			},
			{
				id: 'intervals-q1',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'How many letter names does a third span, counting both ends?',
					payload: {
						options: [
							{
								id: '2',
								text: '2',
								messageKey: 'content_opt_2_da4b9237'
							},
							{
								id: '3',
								text: '3',
								messageKey: 'content_opt_3_77de68da'
							},
							{
								id: '4',
								text: '4',
								messageKey: 'content_opt_4_1b645389'
							}
						]
					},
					messageKey: 'content_stmt_how_many_letter_names_does_a_third_span_fdd3ca6f'
				},
				expectedAnswer: {
					type: 'choice',
					value: '3'
				},
				representations: ['keyboard', 'staff', 'degrees'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: '2',
							text: '2',
							messageKey: 'content_opt_2_da4b9237'
						},
						{
							id: '3',
							text: '3',
							messageKey: 'content_opt_3_77de68da'
						},
						{
							id: '4',
							text: '4',
							messageKey: 'content_opt_4_1b645389'
						}
					]
				}
			},
			{
				id: 'intervals-q2',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which interval is C to E?',
					payload: {
						options: [
							{
								id: 'major-third',
								text: 'Major third',
								messageKey: 'interval_label_major_third'
							},
							{
								id: 'minor-third',
								text: 'Minor third',
								messageKey: 'interval_label_minor_third'
							},
							{
								id: 'perfect-fourth',
								text: 'Perfect fourth',
								messageKey: 'interval_label_perfect_fourth'
							}
						]
					},
					messageKey: 'content_stmt_which_interval_is_c_to_e_f1564e99'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'major-third'
				},
				representations: ['keyboard', 'staff', 'degrees'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'major-third',
							text: 'Major third',
							messageKey: 'interval_label_major_third'
						},
						{
							id: 'minor-third',
							text: 'Minor third',
							messageKey: 'interval_label_minor_third'
						},
						{
							id: 'perfect-fourth',
							text: 'Perfect fourth',
							messageKey: 'interval_label_perfect_fourth'
						}
					]
				}
			},
			{
				id: 'intervals-q3',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'A major third inverted becomes which interval?',
					payload: {
						options: [
							{
								id: 'minor-sixth',
								text: 'Minor sixth',
								messageKey: 'interval_label_minor_sixth'
							},
							{
								id: 'major-sixth',
								text: 'Major sixth',
								messageKey: 'interval_label_major_sixth'
							},
							{
								id: 'minor-third',
								text: 'Minor third',
								messageKey: 'interval_label_minor_third'
							}
						]
					},
					messageKey: 'content_stmt_a_major_third_inverted_becomes_which_int_87565735'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'minor-sixth'
				},
				representations: ['keyboard', 'staff', 'degrees'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'minor-sixth',
							text: 'Minor sixth',
							messageKey: 'interval_label_minor_sixth'
						},
						{
							id: 'major-sixth',
							text: 'Major sixth',
							messageKey: 'interval_label_major_sixth'
						},
						{
							id: 'minor-third',
							text: 'Minor third',
							messageKey: 'interval_label_minor_third'
						}
					]
				}
			},
			{
				id: 'intervals-identify-1-C4-major-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify the interval between C4 and E4.',
					payload: {
						kind: 'identify-interval',
						notes: [
							{
								id: 'C4',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 4,
								pitchClass: 0,
								midi: 60,
								frequencyHz: 261.6255653005986,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'E4',
								name: 'E',
								letter: 'E',
								accidental: 0,
								octave: 4,
								pitchClass: 4,
								midi: 64,
								frequencyHz: 329.6275569128699,
								degree: 3,
								solfege: 'mi'
							}
						],
						options: [
							{
								id: 'perfect-fourth',
								text: 'perfect fourth',
								messageKey: 'interval_label_perfect_fourth'
							},
							{
								id: 'major-sixth',
								text: 'major sixth',
								messageKey: 'interval_label_major_sixth'
							},
							{
								id: 'major-third',
								text: 'major third',
								messageKey: 'interval_label_major_third'
							},
							{
								id: 'minor-third',
								text: 'minor third',
								messageKey: 'interval_label_minor_third'
							}
						]
					},
					messageKey: 'content_stmt_identify_the_interval_between_c4_and_e4_150be67f'
				},
				expectedAnswer: {
					type: 'interval',
					value: 'major-third'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 1,
					rootNoteId: 'C4',
					secondNoteId: 'E4',
					natureId: 'major-third',
					semitones: 4,
					kind: 'choice',
					options: [
						{
							id: 'perfect-fourth',
							text: 'perfect fourth',
							messageKey: 'interval_label_perfect_fourth'
						},
						{
							id: 'major-sixth',
							text: 'major sixth',
							messageKey: 'interval_label_major_sixth'
						},
						{
							id: 'major-third',
							text: 'major third',
							messageKey: 'interval_label_major_third'
						},
						{
							id: 'minor-third',
							text: 'minor third',
							messageKey: 'interval_label_minor_third'
						}
					]
				}
			},
			{
				id: 'intervals-identify-1-E4-minor-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify the interval between E4 and G4.',
					payload: {
						kind: 'identify-interval',
						notes: [
							{
								id: 'E4',
								name: 'E',
								letter: 'E',
								accidental: 0,
								octave: 4,
								pitchClass: 4,
								midi: 64,
								frequencyHz: 329.6275569128699,
								degree: 3,
								solfege: 'mi'
							},
							{
								id: 'G4',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							}
						],
						options: [
							{
								id: 'minor-seventh',
								text: 'minor seventh',
								messageKey: 'interval_label_minor_seventh'
							},
							{
								id: 'major-third',
								text: 'major third',
								messageKey: 'interval_label_major_third'
							},
							{
								id: 'minor-third',
								text: 'minor third',
								messageKey: 'interval_label_minor_third'
							},
							{
								id: 'augmented-fourth',
								text: 'augmented fourth',
								messageKey: 'interval_label_augmented_fourth'
							}
						]
					},
					messageKey: 'content_stmt_identify_the_interval_between_e4_and_g4_3bbfd875'
				},
				expectedAnswer: {
					type: 'interval',
					value: 'minor-third'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 1,
					rootNoteId: 'E4',
					secondNoteId: 'G4',
					natureId: 'minor-third',
					semitones: 3,
					kind: 'choice',
					options: [
						{
							id: 'minor-seventh',
							text: 'minor seventh',
							messageKey: 'interval_label_minor_seventh'
						},
						{
							id: 'major-third',
							text: 'major third',
							messageKey: 'interval_label_major_third'
						},
						{
							id: 'minor-third',
							text: 'minor third',
							messageKey: 'interval_label_minor_third'
						},
						{
							id: 'augmented-fourth',
							text: 'augmented fourth',
							messageKey: 'interval_label_augmented_fourth'
						}
					]
				}
			},
			{
				id: 'intervals-identify-1-E4-major-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify the interval between E4 and G#4.',
					payload: {
						kind: 'identify-interval',
						notes: [
							{
								id: 'E4',
								name: 'E',
								letter: 'E',
								accidental: 0,
								octave: 4,
								pitchClass: 4,
								midi: 64,
								frequencyHz: 329.6275569128699,
								degree: 3,
								solfege: 'mi'
							},
							{
								id: 'G#4',
								name: 'G#',
								letter: 'G',
								accidental: 1,
								octave: 4,
								pitchClass: 8,
								midi: 68,
								frequencyHz: 415.3046975799451,
								degree: 5,
								solfege: 'sol'
							}
						],
						options: [
							{
								id: 'major-third',
								text: 'major third',
								messageKey: 'interval_label_major_third'
							},
							{
								id: 'diminished-fifth',
								text: 'diminished fifth',
								messageKey: 'interval_label_diminished_fifth'
							},
							{
								id: 'major-sixth',
								text: 'major sixth',
								messageKey: 'interval_label_major_sixth'
							},
							{
								id: 'minor-third',
								text: 'minor third',
								messageKey: 'interval_label_minor_third'
							}
						]
					},
					messageKey: 'content_stmt_identify_the_interval_between_e4_and_g_4_fb9737a8'
				},
				expectedAnswer: {
					type: 'interval',
					value: 'major-third'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 1,
					rootNoteId: 'E4',
					secondNoteId: 'G#4',
					natureId: 'major-third',
					semitones: 4,
					kind: 'choice',
					options: [
						{
							id: 'major-third',
							text: 'major third',
							messageKey: 'interval_label_major_third'
						},
						{
							id: 'diminished-fifth',
							text: 'diminished fifth',
							messageKey: 'interval_label_diminished_fifth'
						},
						{
							id: 'major-sixth',
							text: 'major sixth',
							messageKey: 'interval_label_major_sixth'
						},
						{
							id: 'minor-third',
							text: 'minor third',
							messageKey: 'interval_label_minor_third'
						}
					]
				}
			},
			{
				id: 'intervals-identify-1-G4-minor-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify the interval between G4 and Bb4.',
					payload: {
						kind: 'identify-interval',
						notes: [
							{
								id: 'G4',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							},
							{
								id: 'Bb4',
								name: 'Bb',
								letter: 'B',
								accidental: -1,
								octave: 4,
								pitchClass: 10,
								midi: 70,
								frequencyHz: 466.1637615180899,
								degree: 7,
								solfege: 'si'
							}
						],
						options: [
							{
								id: 'major-third',
								text: 'major third',
								messageKey: 'interval_label_major_third'
							},
							{
								id: 'minor-sixth',
								text: 'minor sixth',
								messageKey: 'interval_label_minor_sixth'
							},
							{
								id: 'perfect-octave',
								text: 'perfect octave',
								messageKey: 'interval_label_perfect_octave'
							},
							{
								id: 'minor-third',
								text: 'minor third',
								messageKey: 'interval_label_minor_third'
							}
						]
					},
					messageKey: 'content_stmt_identify_the_interval_between_g4_and_bb4_8600b1ae'
				},
				expectedAnswer: {
					type: 'interval',
					value: 'minor-third'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 1,
					rootNoteId: 'G4',
					secondNoteId: 'Bb4',
					natureId: 'minor-third',
					semitones: 3,
					kind: 'choice',
					options: [
						{
							id: 'major-third',
							text: 'major third',
							messageKey: 'interval_label_major_third'
						},
						{
							id: 'minor-sixth',
							text: 'minor sixth',
							messageKey: 'interval_label_minor_sixth'
						},
						{
							id: 'perfect-octave',
							text: 'perfect octave',
							messageKey: 'interval_label_perfect_octave'
						},
						{
							id: 'minor-third',
							text: 'minor third',
							messageKey: 'interval_label_minor_third'
						}
					]
				}
			},
			{
				id: 'intervals-identify-2-C4-perfect-fifth',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify the interval between C4 and G4.',
					payload: {
						kind: 'identify-interval',
						notes: [
							{
								id: 'C4',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 4,
								pitchClass: 0,
								midi: 60,
								frequencyHz: 261.6255653005986,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'G4',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							}
						],
						options: [
							{
								id: 'perfect-fifth',
								text: 'perfect fifth',
								messageKey: 'interval_label_perfect_fifth'
							},
							{
								id: 'perfect-fourth',
								text: 'perfect fourth',
								messageKey: 'interval_label_perfect_fourth'
							},
							{
								id: 'perfect-octave',
								text: 'perfect octave',
								messageKey: 'interval_label_perfect_octave'
							},
							{
								id: 'perfect-unison',
								text: 'perfect unison',
								messageKey: 'interval_label_perfect_unison'
							}
						]
					},
					messageKey: 'content_stmt_identify_the_interval_between_c4_and_g4_4fde8cc8'
				},
				expectedAnswer: {
					type: 'interval',
					value: 'perfect-fifth'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 2,
					rootNoteId: 'C4',
					secondNoteId: 'G4',
					natureId: 'perfect-fifth',
					semitones: 7,
					kind: 'choice',
					options: [
						{
							id: 'perfect-fifth',
							text: 'perfect fifth',
							messageKey: 'interval_label_perfect_fifth'
						},
						{
							id: 'perfect-fourth',
							text: 'perfect fourth',
							messageKey: 'interval_label_perfect_fourth'
						},
						{
							id: 'perfect-octave',
							text: 'perfect octave',
							messageKey: 'interval_label_perfect_octave'
						},
						{
							id: 'perfect-unison',
							text: 'perfect unison',
							messageKey: 'interval_label_perfect_unison'
						}
					]
				}
			},
			{
				id: 'intervals-identify-2-B4-perfect-fourth',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify the interval between B4 and E5.',
					payload: {
						kind: 'identify-interval',
						notes: [
							{
								id: 'B4',
								name: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								pitchClass: 11,
								midi: 71,
								frequencyHz: 493.8833012561241,
								degree: 7,
								solfege: 'si'
							},
							{
								id: 'E5',
								name: 'E',
								letter: 'E',
								accidental: 0,
								octave: 5,
								pitchClass: 4,
								midi: 76,
								frequencyHz: 659.2551138257398,
								degree: 3,
								solfege: 'mi'
							}
						],
						options: [
							{
								id: 'perfect-octave',
								text: 'perfect octave',
								messageKey: 'interval_label_perfect_octave'
							},
							{
								id: 'perfect-unison',
								text: 'perfect unison',
								messageKey: 'interval_label_perfect_unison'
							},
							{
								id: 'perfect-fourth',
								text: 'perfect fourth',
								messageKey: 'interval_label_perfect_fourth'
							},
							{
								id: 'perfect-fifth',
								text: 'perfect fifth',
								messageKey: 'interval_label_perfect_fifth'
							}
						]
					},
					messageKey: 'content_stmt_identify_the_interval_between_b4_and_e5_f58a68f6'
				},
				expectedAnswer: {
					type: 'interval',
					value: 'perfect-fourth'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 2,
					rootNoteId: 'B4',
					secondNoteId: 'E5',
					natureId: 'perfect-fourth',
					semitones: 5,
					kind: 'choice',
					options: [
						{
							id: 'perfect-octave',
							text: 'perfect octave',
							messageKey: 'interval_label_perfect_octave'
						},
						{
							id: 'perfect-unison',
							text: 'perfect unison',
							messageKey: 'interval_label_perfect_unison'
						},
						{
							id: 'perfect-fourth',
							text: 'perfect fourth',
							messageKey: 'interval_label_perfect_fourth'
						},
						{
							id: 'perfect-fifth',
							text: 'perfect fifth',
							messageKey: 'interval_label_perfect_fifth'
						}
					]
				}
			},
			{
				id: 'intervals-identify-2-A4-perfect-fifth',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify the interval between A4 and E5.',
					payload: {
						kind: 'identify-interval',
						notes: [
							{
								id: 'A4',
								name: 'A',
								letter: 'A',
								accidental: 0,
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							},
							{
								id: 'E5',
								name: 'E',
								letter: 'E',
								accidental: 0,
								octave: 5,
								pitchClass: 4,
								midi: 76,
								frequencyHz: 659.2551138257398,
								degree: 3,
								solfege: 'mi'
							}
						],
						options: [
							{
								id: 'perfect-fifth',
								text: 'perfect fifth',
								messageKey: 'interval_label_perfect_fifth'
							},
							{
								id: 'perfect-unison',
								text: 'perfect unison',
								messageKey: 'interval_label_perfect_unison'
							},
							{
								id: 'perfect-fourth',
								text: 'perfect fourth',
								messageKey: 'interval_label_perfect_fourth'
							},
							{
								id: 'perfect-octave',
								text: 'perfect octave',
								messageKey: 'interval_label_perfect_octave'
							}
						]
					},
					messageKey: 'content_stmt_identify_the_interval_between_a4_and_e5_1d8b1c74'
				},
				expectedAnswer: {
					type: 'interval',
					value: 'perfect-fifth'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 2,
					rootNoteId: 'A4',
					secondNoteId: 'E5',
					natureId: 'perfect-fifth',
					semitones: 7,
					kind: 'choice',
					options: [
						{
							id: 'perfect-fifth',
							text: 'perfect fifth',
							messageKey: 'interval_label_perfect_fifth'
						},
						{
							id: 'perfect-unison',
							text: 'perfect unison',
							messageKey: 'interval_label_perfect_unison'
						},
						{
							id: 'perfect-fourth',
							text: 'perfect fourth',
							messageKey: 'interval_label_perfect_fourth'
						},
						{
							id: 'perfect-octave',
							text: 'perfect octave',
							messageKey: 'interval_label_perfect_octave'
						}
					]
				}
			},
			{
				id: 'intervals-identify-2-D4-perfect-unison',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify the interval between D4 and D4.',
					payload: {
						kind: 'identify-interval',
						notes: [
							{
								id: 'D4',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 4,
								pitchClass: 2,
								midi: 62,
								frequencyHz: 293.6647679174076,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'D4',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 4,
								pitchClass: 2,
								midi: 62,
								frequencyHz: 293.6647679174076,
								degree: 2,
								solfege: 're'
							}
						],
						options: [
							{
								id: 'perfect-octave',
								text: 'perfect octave',
								messageKey: 'interval_label_perfect_octave'
							},
							{
								id: 'perfect-fifth',
								text: 'perfect fifth',
								messageKey: 'interval_label_perfect_fifth'
							},
							{
								id: 'perfect-fourth',
								text: 'perfect fourth',
								messageKey: 'interval_label_perfect_fourth'
							},
							{
								id: 'perfect-unison',
								text: 'perfect unison',
								messageKey: 'interval_label_perfect_unison'
							}
						]
					},
					messageKey: 'content_stmt_identify_the_interval_between_d4_and_d4_7e5dd46a'
				},
				expectedAnswer: {
					type: 'interval',
					value: 'perfect-unison'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 2,
					rootNoteId: 'D4',
					secondNoteId: 'D4',
					natureId: 'perfect-unison',
					semitones: 0,
					kind: 'choice',
					options: [
						{
							id: 'perfect-octave',
							text: 'perfect octave',
							messageKey: 'interval_label_perfect_octave'
						},
						{
							id: 'perfect-fifth',
							text: 'perfect fifth',
							messageKey: 'interval_label_perfect_fifth'
						},
						{
							id: 'perfect-fourth',
							text: 'perfect fourth',
							messageKey: 'interval_label_perfect_fourth'
						},
						{
							id: 'perfect-unison',
							text: 'perfect unison',
							messageKey: 'interval_label_perfect_unison'
						}
					]
				}
			},
			{
				id: 'intervals-identify-3-C4-perfect-fifth',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify the interval between C4 and G4.',
					payload: {
						kind: 'identify-interval',
						notes: [
							{
								id: 'C4',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 4,
								pitchClass: 0,
								midi: 60,
								frequencyHz: 261.6255653005986,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'G4',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							}
						],
						options: [
							{
								id: 'perfect-octave',
								text: 'perfect octave',
								messageKey: 'interval_label_perfect_octave'
							},
							{
								id: 'minor-second',
								text: 'minor second',
								messageKey: 'interval_label_minor_second'
							},
							{
								id: 'major-third',
								text: 'major third',
								messageKey: 'interval_label_major_third'
							},
							{
								id: 'perfect-fifth',
								text: 'perfect fifth',
								messageKey: 'interval_label_perfect_fifth'
							}
						]
					},
					messageKey: 'content_stmt_identify_the_interval_between_c4_and_g4_4fde8cc8'
				},
				expectedAnswer: {
					type: 'interval',
					value: 'perfect-fifth'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 3,
					rootNoteId: 'C4',
					secondNoteId: 'G4',
					natureId: 'perfect-fifth',
					semitones: 7,
					kind: 'choice',
					options: [
						{
							id: 'perfect-octave',
							text: 'perfect octave',
							messageKey: 'interval_label_perfect_octave'
						},
						{
							id: 'minor-second',
							text: 'minor second',
							messageKey: 'interval_label_minor_second'
						},
						{
							id: 'major-third',
							text: 'major third',
							messageKey: 'interval_label_major_third'
						},
						{
							id: 'perfect-fifth',
							text: 'perfect fifth',
							messageKey: 'interval_label_perfect_fifth'
						}
					]
				}
			},
			{
				id: 'intervals-identify-3-A4-perfect-fourth',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify the interval between A4 and D5.',
					payload: {
						kind: 'identify-interval',
						notes: [
							{
								id: 'A4',
								name: 'A',
								letter: 'A',
								accidental: 0,
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							},
							{
								id: 'D5',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 5,
								pitchClass: 2,
								midi: 74,
								frequencyHz: 587.3295358348151,
								degree: 2,
								solfege: 're'
							}
						],
						options: [
							{
								id: 'perfect-fourth',
								text: 'perfect fourth',
								messageKey: 'interval_label_perfect_fourth'
							},
							{
								id: 'minor-seventh',
								text: 'minor seventh',
								messageKey: 'interval_label_minor_seventh'
							},
							{
								id: 'augmented-fourth',
								text: 'augmented fourth',
								messageKey: 'interval_label_augmented_fourth'
							},
							{
								id: 'major-sixth',
								text: 'major sixth',
								messageKey: 'interval_label_major_sixth'
							}
						]
					},
					messageKey: 'content_stmt_identify_the_interval_between_a4_and_d5_424389c6'
				},
				expectedAnswer: {
					type: 'interval',
					value: 'perfect-fourth'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 3,
					rootNoteId: 'A4',
					secondNoteId: 'D5',
					natureId: 'perfect-fourth',
					semitones: 5,
					kind: 'choice',
					options: [
						{
							id: 'perfect-fourth',
							text: 'perfect fourth',
							messageKey: 'interval_label_perfect_fourth'
						},
						{
							id: 'minor-seventh',
							text: 'minor seventh',
							messageKey: 'interval_label_minor_seventh'
						},
						{
							id: 'augmented-fourth',
							text: 'augmented fourth',
							messageKey: 'interval_label_augmented_fourth'
						},
						{
							id: 'major-sixth',
							text: 'major sixth',
							messageKey: 'interval_label_major_sixth'
						}
					]
				}
			},
			{
				id: 'intervals-identify-3-A4-minor-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify the interval between A4 and C5.',
					payload: {
						kind: 'identify-interval',
						notes: [
							{
								id: 'A4',
								name: 'A',
								letter: 'A',
								accidental: 0,
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							},
							{
								id: 'C5',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								pitchClass: 0,
								midi: 72,
								frequencyHz: 523.2511306011972,
								degree: 1,
								solfege: 'do'
							}
						],
						options: [
							{
								id: 'perfect-fourth',
								text: 'perfect fourth',
								messageKey: 'interval_label_perfect_fourth'
							},
							{
								id: 'minor-third',
								text: 'minor third',
								messageKey: 'interval_label_minor_third'
							},
							{
								id: 'diminished-fifth',
								text: 'diminished fifth',
								messageKey: 'interval_label_diminished_fifth'
							},
							{
								id: 'major-sixth',
								text: 'major sixth',
								messageKey: 'interval_label_major_sixth'
							}
						]
					},
					messageKey: 'content_stmt_identify_the_interval_between_a4_and_c5_08144d15'
				},
				expectedAnswer: {
					type: 'interval',
					value: 'minor-third'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 3,
					rootNoteId: 'A4',
					secondNoteId: 'C5',
					natureId: 'minor-third',
					semitones: 3,
					kind: 'choice',
					options: [
						{
							id: 'perfect-fourth',
							text: 'perfect fourth',
							messageKey: 'interval_label_perfect_fourth'
						},
						{
							id: 'minor-third',
							text: 'minor third',
							messageKey: 'interval_label_minor_third'
						},
						{
							id: 'diminished-fifth',
							text: 'diminished fifth',
							messageKey: 'interval_label_diminished_fifth'
						},
						{
							id: 'major-sixth',
							text: 'major sixth',
							messageKey: 'interval_label_major_sixth'
						}
					]
				}
			},
			{
				id: 'intervals-identify-3-G4-major-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify the interval between G4 and B4.',
					payload: {
						kind: 'identify-interval',
						notes: [
							{
								id: 'G4',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							},
							{
								id: 'B4',
								name: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								pitchClass: 11,
								midi: 71,
								frequencyHz: 493.8833012561241,
								degree: 7,
								solfege: 'si'
							}
						],
						options: [
							{
								id: 'minor-third',
								text: 'minor third',
								messageKey: 'interval_label_minor_third'
							},
							{
								id: 'augmented-fourth',
								text: 'augmented fourth',
								messageKey: 'interval_label_augmented_fourth'
							},
							{
								id: 'major-third',
								text: 'major third',
								messageKey: 'interval_label_major_third'
							},
							{
								id: 'major-second',
								text: 'major second',
								messageKey: 'interval_label_major_second'
							}
						]
					},
					messageKey: 'content_stmt_identify_the_interval_between_g4_and_b4_21dc7f6e'
				},
				expectedAnswer: {
					type: 'interval',
					value: 'major-third'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 3,
					rootNoteId: 'G4',
					secondNoteId: 'B4',
					natureId: 'major-third',
					semitones: 4,
					kind: 'choice',
					options: [
						{
							id: 'minor-third',
							text: 'minor third',
							messageKey: 'interval_label_minor_third'
						},
						{
							id: 'augmented-fourth',
							text: 'augmented fourth',
							messageKey: 'interval_label_augmented_fourth'
						},
						{
							id: 'major-third',
							text: 'major third',
							messageKey: 'interval_label_major_third'
						},
						{
							id: 'major-second',
							text: 'major second',
							messageKey: 'interval_label_major_second'
						}
					]
				}
			},
			{
				id: 'intervals-construct-1-C4-major-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build major third above C4.',
					payload: {
						kind: 'construct-interval',
						root: {
							id: 'C4',
							name: 'C',
							letter: 'C',
							accidental: 0,
							octave: 4,
							pitchClass: 0,
							midi: 60,
							frequencyHz: 261.6255653005986,
							degree: 1,
							solfege: 'do'
						},
						natureId: 'major-third',
						target: {
							id: 'E4',
							name: 'E',
							letter: 'E',
							accidental: 0,
							octave: 4,
							pitchClass: 4,
							midi: 64,
							frequencyHz: 329.6275569128699,
							degree: 3,
							solfege: 'mi'
						},
						choices: [
							{
								id: 'Db4',
								name: 'Db',
								letter: 'D',
								accidental: -1,
								octave: 4,
								pitchClass: 1,
								midi: 61,
								frequencyHz: 277.1826309768721,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'C4',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 4,
								pitchClass: 0,
								midi: 60,
								frequencyHz: 261.6255653005986,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'C5',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								pitchClass: 0,
								midi: 72,
								frequencyHz: 523.2511306011972,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'E4',
								name: 'E',
								letter: 'E',
								accidental: 0,
								octave: 4,
								pitchClass: 4,
								midi: 64,
								frequencyHz: 329.6275569128699,
								degree: 3,
								solfege: 'mi'
							}
						]
					},
					messageKey: 'content_stmt_build_major_third_above_c4_acc15deb'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'E4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 1,
					rootNoteId: 'C4',
					natureId: 'major-third',
					targetNoteId: 'E4',
					semitones: 4,
					kind: 'choice',
					options: [
						{
							id: 'Db4',
							text: 'Db4',
							messageKey: 'content_opt_db4_88462547'
						},
						{
							id: 'C4',
							text: 'C4',
							messageKey: 'content_opt_c4_aaa025b3'
						},
						{
							id: 'C5',
							text: 'C5',
							messageKey: 'content_opt_c5_fbeff728'
						},
						{
							id: 'E4',
							text: 'E4',
							messageKey: 'content_opt_e4_84809286'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'intervals-construct-1-A4-minor-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build minor third above A4.',
					payload: {
						kind: 'construct-interval',
						root: {
							id: 'A4',
							name: 'A',
							letter: 'A',
							accidental: 0,
							octave: 4,
							pitchClass: 9,
							midi: 69,
							frequencyHz: 440,
							degree: 6,
							solfege: 'la'
						},
						natureId: 'minor-third',
						target: {
							id: 'C5',
							name: 'C',
							letter: 'C',
							accidental: 0,
							octave: 5,
							pitchClass: 0,
							midi: 72,
							frequencyHz: 523.2511306011972,
							degree: 1,
							solfege: 'do'
						},
						choices: [
							{
								id: 'C5',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								pitchClass: 0,
								midi: 72,
								frequencyHz: 523.2511306011972,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'G5',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 5,
								pitchClass: 7,
								midi: 79,
								frequencyHz: 783.9908719634985,
								degree: 5,
								solfege: 'sol'
							},
							{
								id: 'D#5',
								name: 'D#',
								letter: 'D',
								accidental: 1,
								octave: 5,
								pitchClass: 3,
								midi: 75,
								frequencyHz: 622.2539674441618,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'F#5',
								name: 'F#',
								letter: 'F',
								accidental: 1,
								octave: 5,
								pitchClass: 6,
								midi: 78,
								frequencyHz: 739.9888454232688,
								degree: 4,
								solfege: 'fa'
							}
						]
					},
					messageKey: 'content_stmt_build_minor_third_above_a4_746d40e8'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'C5'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 1,
					rootNoteId: 'A4',
					natureId: 'minor-third',
					targetNoteId: 'C5',
					semitones: 3,
					kind: 'choice',
					options: [
						{
							id: 'C5',
							text: 'C5',
							messageKey: 'content_opt_c5_fbeff728'
						},
						{
							id: 'G5',
							text: 'G5',
							messageKey: 'content_opt_g5_75cc572d'
						},
						{
							id: 'D#5',
							text: 'D#5',
							messageKey: 'content_opt_d_5_811db6bd'
						},
						{
							id: 'F#5',
							text: 'F#5',
							messageKey: 'content_opt_f_5_4b75e429'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'intervals-construct-1-A4-major-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build major third above A4.',
					payload: {
						kind: 'construct-interval',
						root: {
							id: 'A4',
							name: 'A',
							letter: 'A',
							accidental: 0,
							octave: 4,
							pitchClass: 9,
							midi: 69,
							frequencyHz: 440,
							degree: 6,
							solfege: 'la'
						},
						natureId: 'major-third',
						target: {
							id: 'C#5',
							name: 'C#',
							letter: 'C',
							accidental: 1,
							octave: 5,
							pitchClass: 1,
							midi: 73,
							frequencyHz: 554.3652619537442,
							degree: 1,
							solfege: 'do'
						},
						choices: [
							{
								id: 'D5',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 5,
								pitchClass: 2,
								midi: 74,
								frequencyHz: 587.3295358348151,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'C#5',
								name: 'C#',
								letter: 'C',
								accidental: 1,
								octave: 5,
								pitchClass: 1,
								midi: 73,
								frequencyHz: 554.3652619537442,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'Eb5',
								name: 'Eb',
								letter: 'E',
								accidental: -1,
								octave: 5,
								pitchClass: 3,
								midi: 75,
								frequencyHz: 622.2539674441618,
								degree: 3,
								solfege: 'mi'
							},
							{
								id: 'C5',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								pitchClass: 0,
								midi: 72,
								frequencyHz: 523.2511306011972,
								degree: 1,
								solfege: 'do'
							}
						]
					},
					messageKey: 'content_stmt_build_major_third_above_a4_ae4b7cd9'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'C#5'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 1,
					rootNoteId: 'A4',
					natureId: 'major-third',
					targetNoteId: 'C#5',
					semitones: 4,
					kind: 'choice',
					options: [
						{
							id: 'D5',
							text: 'D5',
							messageKey: 'content_opt_d5_d5183bf9'
						},
						{
							id: 'C#5',
							text: 'C#5',
							messageKey: 'content_opt_c_5_e3849a02'
						},
						{
							id: 'Eb5',
							text: 'Eb5',
							messageKey: 'content_opt_eb5_c674e75c'
						},
						{
							id: 'C5',
							text: 'C5',
							messageKey: 'content_opt_c5_fbeff728'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'intervals-construct-1-G4-minor-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build minor third above G4.',
					payload: {
						kind: 'construct-interval',
						root: {
							id: 'G4',
							name: 'G',
							letter: 'G',
							accidental: 0,
							octave: 4,
							pitchClass: 7,
							midi: 67,
							frequencyHz: 391.99543598174927,
							degree: 5,
							solfege: 'sol'
						},
						natureId: 'minor-third',
						target: {
							id: 'Bb4',
							name: 'Bb',
							letter: 'B',
							accidental: -1,
							octave: 4,
							pitchClass: 10,
							midi: 70,
							frequencyHz: 466.1637615180899,
							degree: 7,
							solfege: 'si'
						},
						choices: [
							{
								id: 'B4',
								name: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								pitchClass: 11,
								midi: 71,
								frequencyHz: 493.8833012561241,
								degree: 7,
								solfege: 'si'
							},
							{
								id: 'C#5',
								name: 'C#',
								letter: 'C',
								accidental: 1,
								octave: 5,
								pitchClass: 1,
								midi: 73,
								frequencyHz: 554.3652619537442,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'Bb4',
								name: 'Bb',
								letter: 'B',
								accidental: -1,
								octave: 4,
								pitchClass: 10,
								midi: 70,
								frequencyHz: 466.1637615180899,
								degree: 7,
								solfege: 'si'
							},
							{
								id: 'A4',
								name: 'A',
								letter: 'A',
								accidental: 0,
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							}
						]
					},
					messageKey: 'content_stmt_build_minor_third_above_g4_b5dd4014'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'Bb4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 1,
					rootNoteId: 'G4',
					natureId: 'minor-third',
					targetNoteId: 'Bb4',
					semitones: 3,
					kind: 'choice',
					options: [
						{
							id: 'B4',
							text: 'B4',
							messageKey: 'content_opt_b4_c6400eae'
						},
						{
							id: 'C#5',
							text: 'C#5',
							messageKey: 'content_opt_c_5_e3849a02'
						},
						{
							id: 'Bb4',
							text: 'Bb4',
							messageKey: 'content_opt_bb4_677df539'
						},
						{
							id: 'A4',
							text: 'A4',
							messageKey: 'content_opt_a4_de69a629'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'intervals-construct-2-C4-perfect-fifth',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build perfect fifth above C4.',
					payload: {
						kind: 'construct-interval',
						root: {
							id: 'C4',
							name: 'C',
							letter: 'C',
							accidental: 0,
							octave: 4,
							pitchClass: 0,
							midi: 60,
							frequencyHz: 261.6255653005986,
							degree: 1,
							solfege: 'do'
						},
						natureId: 'perfect-fifth',
						target: {
							id: 'G4',
							name: 'G',
							letter: 'G',
							accidental: 0,
							octave: 4,
							pitchClass: 7,
							midi: 67,
							frequencyHz: 391.99543598174927,
							degree: 5,
							solfege: 'sol'
						},
						choices: [
							{
								id: 'C5',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								pitchClass: 0,
								midi: 72,
								frequencyHz: 523.2511306011972,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'Db4',
								name: 'Db',
								letter: 'D',
								accidental: -1,
								octave: 4,
								pitchClass: 1,
								midi: 61,
								frequencyHz: 277.1826309768721,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'E4',
								name: 'E',
								letter: 'E',
								accidental: 0,
								octave: 4,
								pitchClass: 4,
								midi: 64,
								frequencyHz: 329.6275569128699,
								degree: 3,
								solfege: 'mi'
							},
							{
								id: 'G4',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							}
						]
					},
					messageKey: 'content_stmt_build_perfect_fifth_above_c4_dbe0de2c'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'G4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 2,
					rootNoteId: 'C4',
					natureId: 'perfect-fifth',
					targetNoteId: 'G4',
					semitones: 7,
					kind: 'choice',
					options: [
						{
							id: 'C5',
							text: 'C5',
							messageKey: 'content_opt_c5_fbeff728'
						},
						{
							id: 'Db4',
							text: 'Db4',
							messageKey: 'content_opt_db4_88462547'
						},
						{
							id: 'E4',
							text: 'E4',
							messageKey: 'content_opt_e4_84809286'
						},
						{
							id: 'G4',
							text: 'G4',
							messageKey: 'content_opt_g4_57c24c56'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'intervals-construct-2-A4-perfect-fourth',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build perfect fourth above A4.',
					payload: {
						kind: 'construct-interval',
						root: {
							id: 'A4',
							name: 'A',
							letter: 'A',
							accidental: 0,
							octave: 4,
							pitchClass: 9,
							midi: 69,
							frequencyHz: 440,
							degree: 6,
							solfege: 'la'
						},
						natureId: 'perfect-fourth',
						target: {
							id: 'D5',
							name: 'D',
							letter: 'D',
							accidental: 0,
							octave: 5,
							pitchClass: 2,
							midi: 74,
							frequencyHz: 587.3295358348151,
							degree: 2,
							solfege: 're'
						},
						choices: [
							{
								id: 'D5',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 5,
								pitchClass: 2,
								midi: 74,
								frequencyHz: 587.3295358348151,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'G5',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 5,
								pitchClass: 7,
								midi: 79,
								frequencyHz: 783.9908719634985,
								degree: 5,
								solfege: 'sol'
							},
							{
								id: 'D#5',
								name: 'D#',
								letter: 'D',
								accidental: 1,
								octave: 5,
								pitchClass: 3,
								midi: 75,
								frequencyHz: 622.2539674441618,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'F#5',
								name: 'F#',
								letter: 'F',
								accidental: 1,
								octave: 5,
								pitchClass: 6,
								midi: 78,
								frequencyHz: 739.9888454232688,
								degree: 4,
								solfege: 'fa'
							}
						]
					},
					messageKey: 'content_stmt_build_perfect_fourth_above_a4_0469496a'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'D5'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 2,
					rootNoteId: 'A4',
					natureId: 'perfect-fourth',
					targetNoteId: 'D5',
					semitones: 5,
					kind: 'choice',
					options: [
						{
							id: 'D5',
							text: 'D5',
							messageKey: 'content_opt_d5_d5183bf9'
						},
						{
							id: 'G5',
							text: 'G5',
							messageKey: 'content_opt_g5_75cc572d'
						},
						{
							id: 'D#5',
							text: 'D#5',
							messageKey: 'content_opt_d_5_811db6bd'
						},
						{
							id: 'F#5',
							text: 'F#5',
							messageKey: 'content_opt_f_5_4b75e429'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'intervals-construct-2-A4-perfect-unison',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build perfect unison above A4.',
					payload: {
						kind: 'construct-interval',
						root: {
							id: 'A4',
							name: 'A',
							letter: 'A',
							accidental: 0,
							octave: 4,
							pitchClass: 9,
							midi: 69,
							frequencyHz: 440,
							degree: 6,
							solfege: 'la'
						},
						natureId: 'perfect-unison',
						target: {
							id: 'A4',
							name: 'A',
							letter: 'A',
							accidental: 0,
							octave: 4,
							pitchClass: 9,
							midi: 69,
							frequencyHz: 440,
							degree: 6,
							solfege: 'la'
						},
						choices: [
							{
								id: 'D5',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 5,
								pitchClass: 2,
								midi: 74,
								frequencyHz: 587.3295358348151,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'A4',
								name: 'A',
								letter: 'A',
								accidental: 0,
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							},
							{
								id: 'Eb5',
								name: 'Eb',
								letter: 'E',
								accidental: -1,
								octave: 5,
								pitchClass: 3,
								midi: 75,
								frequencyHz: 622.2539674441618,
								degree: 3,
								solfege: 'mi'
							},
							{
								id: 'C5',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								pitchClass: 0,
								midi: 72,
								frequencyHz: 523.2511306011972,
								degree: 1,
								solfege: 'do'
							}
						]
					},
					messageKey: 'content_stmt_build_perfect_unison_above_a4_3a543e9b'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'A4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 2,
					rootNoteId: 'A4',
					natureId: 'perfect-unison',
					targetNoteId: 'A4',
					semitones: 0,
					kind: 'choice',
					options: [
						{
							id: 'D5',
							text: 'D5',
							messageKey: 'content_opt_d5_d5183bf9'
						},
						{
							id: 'A4',
							text: 'A4',
							messageKey: 'content_opt_a4_de69a629'
						},
						{
							id: 'Eb5',
							text: 'Eb5',
							messageKey: 'content_opt_eb5_c674e75c'
						},
						{
							id: 'C5',
							text: 'C5',
							messageKey: 'content_opt_c5_fbeff728'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'intervals-construct-2-G4-perfect-fourth',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build perfect fourth above G4.',
					payload: {
						kind: 'construct-interval',
						root: {
							id: 'G4',
							name: 'G',
							letter: 'G',
							accidental: 0,
							octave: 4,
							pitchClass: 7,
							midi: 67,
							frequencyHz: 391.99543598174927,
							degree: 5,
							solfege: 'sol'
						},
						natureId: 'perfect-fourth',
						target: {
							id: 'C5',
							name: 'C',
							letter: 'C',
							accidental: 0,
							octave: 5,
							pitchClass: 0,
							midi: 72,
							frequencyHz: 523.2511306011972,
							degree: 1,
							solfege: 'do'
						},
						choices: [
							{
								id: 'B4',
								name: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								pitchClass: 11,
								midi: 71,
								frequencyHz: 493.8833012561241,
								degree: 7,
								solfege: 'si'
							},
							{
								id: 'C#5',
								name: 'C#',
								letter: 'C',
								accidental: 1,
								octave: 5,
								pitchClass: 1,
								midi: 73,
								frequencyHz: 554.3652619537442,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'C5',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								pitchClass: 0,
								midi: 72,
								frequencyHz: 523.2511306011972,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'A4',
								name: 'A',
								letter: 'A',
								accidental: 0,
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							}
						]
					},
					messageKey: 'content_stmt_build_perfect_fourth_above_g4_b5d85fbf'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'C5'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 2,
					rootNoteId: 'G4',
					natureId: 'perfect-fourth',
					targetNoteId: 'C5',
					semitones: 5,
					kind: 'choice',
					options: [
						{
							id: 'B4',
							text: 'B4',
							messageKey: 'content_opt_b4_c6400eae'
						},
						{
							id: 'C#5',
							text: 'C#5',
							messageKey: 'content_opt_c_5_e3849a02'
						},
						{
							id: 'C5',
							text: 'C5',
							messageKey: 'content_opt_c5_fbeff728'
						},
						{
							id: 'A4',
							text: 'A4',
							messageKey: 'content_opt_a4_de69a629'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'intervals-construct-3-C4-perfect-fifth',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build perfect fifth above C4.',
					payload: {
						kind: 'construct-interval',
						root: {
							id: 'C4',
							name: 'C',
							letter: 'C',
							accidental: 0,
							octave: 4,
							pitchClass: 0,
							midi: 60,
							frequencyHz: 261.6255653005986,
							degree: 1,
							solfege: 'do'
						},
						natureId: 'perfect-fifth',
						target: {
							id: 'G4',
							name: 'G',
							letter: 'G',
							accidental: 0,
							octave: 4,
							pitchClass: 7,
							midi: 67,
							frequencyHz: 391.99543598174927,
							degree: 5,
							solfege: 'sol'
						},
						choices: [
							{
								id: 'C5',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								pitchClass: 0,
								midi: 72,
								frequencyHz: 523.2511306011972,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'Db4',
								name: 'Db',
								letter: 'D',
								accidental: -1,
								octave: 4,
								pitchClass: 1,
								midi: 61,
								frequencyHz: 277.1826309768721,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'E4',
								name: 'E',
								letter: 'E',
								accidental: 0,
								octave: 4,
								pitchClass: 4,
								midi: 64,
								frequencyHz: 329.6275569128699,
								degree: 3,
								solfege: 'mi'
							},
							{
								id: 'G4',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							}
						]
					},
					messageKey: 'content_stmt_build_perfect_fifth_above_c4_dbe0de2c'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'G4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 3,
					rootNoteId: 'C4',
					natureId: 'perfect-fifth',
					targetNoteId: 'G4',
					semitones: 7,
					kind: 'choice',
					options: [
						{
							id: 'C5',
							text: 'C5',
							messageKey: 'content_opt_c5_fbeff728'
						},
						{
							id: 'Db4',
							text: 'Db4',
							messageKey: 'content_opt_db4_88462547'
						},
						{
							id: 'E4',
							text: 'E4',
							messageKey: 'content_opt_e4_84809286'
						},
						{
							id: 'G4',
							text: 'G4',
							messageKey: 'content_opt_g4_57c24c56'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'intervals-construct-3-A4-perfect-fourth',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build perfect fourth above A4.',
					payload: {
						kind: 'construct-interval',
						root: {
							id: 'A4',
							name: 'A',
							letter: 'A',
							accidental: 0,
							octave: 4,
							pitchClass: 9,
							midi: 69,
							frequencyHz: 440,
							degree: 6,
							solfege: 'la'
						},
						natureId: 'perfect-fourth',
						target: {
							id: 'D5',
							name: 'D',
							letter: 'D',
							accidental: 0,
							octave: 5,
							pitchClass: 2,
							midi: 74,
							frequencyHz: 587.3295358348151,
							degree: 2,
							solfege: 're'
						},
						choices: [
							{
								id: 'D5',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 5,
								pitchClass: 2,
								midi: 74,
								frequencyHz: 587.3295358348151,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'G5',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 5,
								pitchClass: 7,
								midi: 79,
								frequencyHz: 783.9908719634985,
								degree: 5,
								solfege: 'sol'
							},
							{
								id: 'D#5',
								name: 'D#',
								letter: 'D',
								accidental: 1,
								octave: 5,
								pitchClass: 3,
								midi: 75,
								frequencyHz: 622.2539674441618,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'F#5',
								name: 'F#',
								letter: 'F',
								accidental: 1,
								octave: 5,
								pitchClass: 6,
								midi: 78,
								frequencyHz: 739.9888454232688,
								degree: 4,
								solfege: 'fa'
							}
						]
					},
					messageKey: 'content_stmt_build_perfect_fourth_above_a4_0469496a'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'D5'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 3,
					rootNoteId: 'A4',
					natureId: 'perfect-fourth',
					targetNoteId: 'D5',
					semitones: 5,
					kind: 'choice',
					options: [
						{
							id: 'D5',
							text: 'D5',
							messageKey: 'content_opt_d5_d5183bf9'
						},
						{
							id: 'G5',
							text: 'G5',
							messageKey: 'content_opt_g5_75cc572d'
						},
						{
							id: 'D#5',
							text: 'D#5',
							messageKey: 'content_opt_d_5_811db6bd'
						},
						{
							id: 'F#5',
							text: 'F#5',
							messageKey: 'content_opt_f_5_4b75e429'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'intervals-construct-3-A4-minor-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build minor third above A4.',
					payload: {
						kind: 'construct-interval',
						root: {
							id: 'A4',
							name: 'A',
							letter: 'A',
							accidental: 0,
							octave: 4,
							pitchClass: 9,
							midi: 69,
							frequencyHz: 440,
							degree: 6,
							solfege: 'la'
						},
						natureId: 'minor-third',
						target: {
							id: 'C5',
							name: 'C',
							letter: 'C',
							accidental: 0,
							octave: 5,
							pitchClass: 0,
							midi: 72,
							frequencyHz: 523.2511306011972,
							degree: 1,
							solfege: 'do'
						},
						choices: [
							{
								id: 'D5',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 5,
								pitchClass: 2,
								midi: 74,
								frequencyHz: 587.3295358348151,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'C5',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								pitchClass: 0,
								midi: 72,
								frequencyHz: 523.2511306011972,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'Eb5',
								name: 'Eb',
								letter: 'E',
								accidental: -1,
								octave: 5,
								pitchClass: 3,
								midi: 75,
								frequencyHz: 622.2539674441618,
								degree: 3,
								solfege: 'mi'
							},
							{
								id: 'F#5',
								name: 'F#',
								letter: 'F',
								accidental: 1,
								octave: 5,
								pitchClass: 6,
								midi: 78,
								frequencyHz: 739.9888454232688,
								degree: 4,
								solfege: 'fa'
							}
						]
					},
					messageKey: 'content_stmt_build_minor_third_above_a4_746d40e8'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'C5'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 3,
					rootNoteId: 'A4',
					natureId: 'minor-third',
					targetNoteId: 'C5',
					semitones: 3,
					kind: 'choice',
					options: [
						{
							id: 'D5',
							text: 'D5',
							messageKey: 'content_opt_d5_d5183bf9'
						},
						{
							id: 'C5',
							text: 'C5',
							messageKey: 'content_opt_c5_fbeff728'
						},
						{
							id: 'Eb5',
							text: 'Eb5',
							messageKey: 'content_opt_eb5_c674e75c'
						},
						{
							id: 'F#5',
							text: 'F#5',
							messageKey: 'content_opt_f_5_4b75e429'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'intervals-construct-3-G4-major-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build major third above G4.',
					payload: {
						kind: 'construct-interval',
						root: {
							id: 'G4',
							name: 'G',
							letter: 'G',
							accidental: 0,
							octave: 4,
							pitchClass: 7,
							midi: 67,
							frequencyHz: 391.99543598174927,
							degree: 5,
							solfege: 'sol'
						},
						natureId: 'major-third',
						target: {
							id: 'B4',
							name: 'B',
							letter: 'B',
							accidental: 0,
							octave: 4,
							pitchClass: 11,
							midi: 71,
							frequencyHz: 493.8833012561241,
							degree: 7,
							solfege: 'si'
						},
						choices: [
							{
								id: 'Bb4',
								name: 'Bb',
								letter: 'B',
								accidental: -1,
								octave: 4,
								pitchClass: 10,
								midi: 70,
								frequencyHz: 466.1637615180899,
								degree: 7,
								solfege: 'si'
							},
							{
								id: 'C#5',
								name: 'C#',
								letter: 'C',
								accidental: 1,
								octave: 5,
								pitchClass: 1,
								midi: 73,
								frequencyHz: 554.3652619537442,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'B4',
								name: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								pitchClass: 11,
								midi: 71,
								frequencyHz: 493.8833012561241,
								degree: 7,
								solfege: 'si'
							},
							{
								id: 'A4',
								name: 'A',
								letter: 'A',
								accidental: 0,
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							}
						]
					},
					messageKey: 'content_stmt_build_major_third_above_g4_38d71fa9'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'B4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio'],
				parameters: {
					level: 3,
					rootNoteId: 'G4',
					natureId: 'major-third',
					targetNoteId: 'B4',
					semitones: 4,
					kind: 'choice',
					options: [
						{
							id: 'Bb4',
							text: 'Bb4',
							messageKey: 'content_opt_bb4_677df539'
						},
						{
							id: 'C#5',
							text: 'C#5',
							messageKey: 'content_opt_c_5_e3849a02'
						},
						{
							id: 'B4',
							text: 'B4',
							messageKey: 'content_opt_b4_c6400eae'
						},
						{
							id: 'A4',
							text: 'A4',
							messageKey: 'content_opt_a4_de69a629'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'intervals-compare-1-F4-minor-third-B4-major-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Compare the second interval with the first.',
					payload: {
						kind: 'compare-interval',
						first: {
							root: {
								id: 'F4',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							second: {
								id: 'Ab4',
								name: 'Ab',
								letter: 'A',
								accidental: -1,
								octave: 4,
								pitchClass: 8,
								midi: 68,
								frequencyHz: 415.3046975799451,
								degree: 6,
								solfege: 'la'
							},
							natureId: 'minor-third',
							semitones: 3
						},
						second: {
							root: {
								id: 'B4',
								name: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								pitchClass: 11,
								midi: 71,
								frequencyHz: 493.8833012561241,
								degree: 7,
								solfege: 'si'
							},
							second: {
								id: 'D#5',
								name: 'D#',
								letter: 'D',
								accidental: 1,
								octave: 5,
								pitchClass: 3,
								midi: 75,
								frequencyHz: 622.2539674441618,
								degree: 2,
								solfege: 're'
							},
							natureId: 'major-third',
							semitones: 4
						},
						options: [
							{
								id: 'larger',
								text: 'Larger',
								messageKey: 'content_opt_larger_84ed5875'
							},
							{
								id: 'smaller',
								text: 'Smaller',
								messageKey: 'content_opt_smaller_30219022'
							},
							{
								id: 'equal',
								text: 'Equal',
								messageKey: 'content_opt_equal_a472ce8d'
							}
						]
					},
					messageKey: 'content_stmt_compare_the_second_interval_with_the_fir_67f055b6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'larger'
				},
				representations: ['audio', 'keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
				parameters: {
					level: 1,
					firstNatureId: 'minor-third',
					secondNatureId: 'major-third',
					relation: 'larger',
					kind: 'choice',
					options: [
						{
							id: 'larger',
							text: 'Larger',
							messageKey: 'content_opt_larger_84ed5875'
						},
						{
							id: 'smaller',
							text: 'Smaller',
							messageKey: 'content_opt_smaller_30219022'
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
				id: 'intervals-compare-1-G4-major-third-A4-minor-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Compare the second interval with the first.',
					payload: {
						kind: 'compare-interval',
						first: {
							root: {
								id: 'G4',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							},
							second: {
								id: 'B4',
								name: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								pitchClass: 11,
								midi: 71,
								frequencyHz: 493.8833012561241,
								degree: 7,
								solfege: 'si'
							},
							natureId: 'major-third',
							semitones: 4
						},
						second: {
							root: {
								id: 'A4',
								name: 'A',
								letter: 'A',
								accidental: 0,
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							},
							second: {
								id: 'C5',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								pitchClass: 0,
								midi: 72,
								frequencyHz: 523.2511306011972,
								degree: 1,
								solfege: 'do'
							},
							natureId: 'minor-third',
							semitones: 3
						},
						options: [
							{
								id: 'larger',
								text: 'Larger',
								messageKey: 'content_opt_larger_84ed5875'
							},
							{
								id: 'smaller',
								text: 'Smaller',
								messageKey: 'content_opt_smaller_30219022'
							},
							{
								id: 'equal',
								text: 'Equal',
								messageKey: 'content_opt_equal_a472ce8d'
							}
						]
					},
					messageKey: 'content_stmt_compare_the_second_interval_with_the_fir_67f055b6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'smaller'
				},
				representations: ['audio', 'keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
				parameters: {
					level: 1,
					firstNatureId: 'major-third',
					secondNatureId: 'minor-third',
					relation: 'smaller',
					kind: 'choice',
					options: [
						{
							id: 'larger',
							text: 'Larger',
							messageKey: 'content_opt_larger_84ed5875'
						},
						{
							id: 'smaller',
							text: 'Smaller',
							messageKey: 'content_opt_smaller_30219022'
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
				id: 'intervals-compare-1-F4-minor-third-F4-major-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Compare the second interval with the first.',
					payload: {
						kind: 'compare-interval',
						first: {
							root: {
								id: 'F4',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							second: {
								id: 'Ab4',
								name: 'Ab',
								letter: 'A',
								accidental: -1,
								octave: 4,
								pitchClass: 8,
								midi: 68,
								frequencyHz: 415.3046975799451,
								degree: 6,
								solfege: 'la'
							},
							natureId: 'minor-third',
							semitones: 3
						},
						second: {
							root: {
								id: 'F4',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							second: {
								id: 'A4',
								name: 'A',
								letter: 'A',
								accidental: 0,
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							},
							natureId: 'major-third',
							semitones: 4
						},
						options: [
							{
								id: 'larger',
								text: 'Larger',
								messageKey: 'content_opt_larger_84ed5875'
							},
							{
								id: 'smaller',
								text: 'Smaller',
								messageKey: 'content_opt_smaller_30219022'
							},
							{
								id: 'equal',
								text: 'Equal',
								messageKey: 'content_opt_equal_a472ce8d'
							}
						]
					},
					messageKey: 'content_stmt_compare_the_second_interval_with_the_fir_67f055b6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'larger'
				},
				representations: ['audio', 'keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
				parameters: {
					level: 1,
					firstNatureId: 'minor-third',
					secondNatureId: 'major-third',
					relation: 'larger',
					kind: 'choice',
					options: [
						{
							id: 'larger',
							text: 'Larger',
							messageKey: 'content_opt_larger_84ed5875'
						},
						{
							id: 'smaller',
							text: 'Smaller',
							messageKey: 'content_opt_smaller_30219022'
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
				id: 'intervals-compare-1-D4-minor-third-D4-minor-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Compare the second interval with the first.',
					payload: {
						kind: 'compare-interval',
						first: {
							root: {
								id: 'D4',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 4,
								pitchClass: 2,
								midi: 62,
								frequencyHz: 293.6647679174076,
								degree: 2,
								solfege: 're'
							},
							second: {
								id: 'F4',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							natureId: 'minor-third',
							semitones: 3
						},
						second: {
							root: {
								id: 'D4',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 4,
								pitchClass: 2,
								midi: 62,
								frequencyHz: 293.6647679174076,
								degree: 2,
								solfege: 're'
							},
							second: {
								id: 'F4',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							natureId: 'minor-third',
							semitones: 3
						},
						options: [
							{
								id: 'larger',
								text: 'Larger',
								messageKey: 'content_opt_larger_84ed5875'
							},
							{
								id: 'smaller',
								text: 'Smaller',
								messageKey: 'content_opt_smaller_30219022'
							},
							{
								id: 'equal',
								text: 'Equal',
								messageKey: 'content_opt_equal_a472ce8d'
							}
						]
					},
					messageKey: 'content_stmt_compare_the_second_interval_with_the_fir_67f055b6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'equal'
				},
				representations: ['audio', 'keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
				parameters: {
					level: 1,
					firstNatureId: 'minor-third',
					secondNatureId: 'minor-third',
					relation: 'equal',
					kind: 'choice',
					options: [
						{
							id: 'larger',
							text: 'Larger',
							messageKey: 'content_opt_larger_84ed5875'
						},
						{
							id: 'smaller',
							text: 'Smaller',
							messageKey: 'content_opt_smaller_30219022'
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
				id: 'intervals-compare-2-F4-perfect-unison-B4-perfect-fourth',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Compare the second interval with the first.',
					payload: {
						kind: 'compare-interval',
						first: {
							root: {
								id: 'F4',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							second: {
								id: 'F4',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							natureId: 'perfect-unison',
							semitones: 0
						},
						second: {
							root: {
								id: 'B4',
								name: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								pitchClass: 11,
								midi: 71,
								frequencyHz: 493.8833012561241,
								degree: 7,
								solfege: 'si'
							},
							second: {
								id: 'E5',
								name: 'E',
								letter: 'E',
								accidental: 0,
								octave: 5,
								pitchClass: 4,
								midi: 76,
								frequencyHz: 659.2551138257398,
								degree: 3,
								solfege: 'mi'
							},
							natureId: 'perfect-fourth',
							semitones: 5
						},
						options: [
							{
								id: 'larger',
								text: 'Larger',
								messageKey: 'content_opt_larger_84ed5875'
							},
							{
								id: 'smaller',
								text: 'Smaller',
								messageKey: 'content_opt_smaller_30219022'
							},
							{
								id: 'equal',
								text: 'Equal',
								messageKey: 'content_opt_equal_a472ce8d'
							}
						]
					},
					messageKey: 'content_stmt_compare_the_second_interval_with_the_fir_67f055b6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'larger'
				},
				representations: ['audio', 'keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
				parameters: {
					level: 2,
					firstNatureId: 'perfect-unison',
					secondNatureId: 'perfect-fourth',
					relation: 'larger',
					kind: 'choice',
					options: [
						{
							id: 'larger',
							text: 'Larger',
							messageKey: 'content_opt_larger_84ed5875'
						},
						{
							id: 'smaller',
							text: 'Smaller',
							messageKey: 'content_opt_smaller_30219022'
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
				id: 'intervals-compare-2-G4-perfect-fifth-A4-perfect-unison',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Compare the second interval with the first.',
					payload: {
						kind: 'compare-interval',
						first: {
							root: {
								id: 'G4',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							},
							second: {
								id: 'D5',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 5,
								pitchClass: 2,
								midi: 74,
								frequencyHz: 587.3295358348151,
								degree: 2,
								solfege: 're'
							},
							natureId: 'perfect-fifth',
							semitones: 7
						},
						second: {
							root: {
								id: 'A4',
								name: 'A',
								letter: 'A',
								accidental: 0,
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							},
							second: {
								id: 'A4',
								name: 'A',
								letter: 'A',
								accidental: 0,
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							},
							natureId: 'perfect-unison',
							semitones: 0
						},
						options: [
							{
								id: 'larger',
								text: 'Larger',
								messageKey: 'content_opt_larger_84ed5875'
							},
							{
								id: 'smaller',
								text: 'Smaller',
								messageKey: 'content_opt_smaller_30219022'
							},
							{
								id: 'equal',
								text: 'Equal',
								messageKey: 'content_opt_equal_a472ce8d'
							}
						]
					},
					messageKey: 'content_stmt_compare_the_second_interval_with_the_fir_67f055b6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'smaller'
				},
				representations: ['audio', 'keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
				parameters: {
					level: 2,
					firstNatureId: 'perfect-fifth',
					secondNatureId: 'perfect-unison',
					relation: 'smaller',
					kind: 'choice',
					options: [
						{
							id: 'larger',
							text: 'Larger',
							messageKey: 'content_opt_larger_84ed5875'
						},
						{
							id: 'smaller',
							text: 'Smaller',
							messageKey: 'content_opt_smaller_30219022'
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
				id: 'intervals-compare-2-F4-perfect-fifth-F4-perfect-octave',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Compare the second interval with the first.',
					payload: {
						kind: 'compare-interval',
						first: {
							root: {
								id: 'F4',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							second: {
								id: 'C5',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								pitchClass: 0,
								midi: 72,
								frequencyHz: 523.2511306011972,
								degree: 1,
								solfege: 'do'
							},
							natureId: 'perfect-fifth',
							semitones: 7
						},
						second: {
							root: {
								id: 'F4',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							second: {
								id: 'F5',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 5,
								pitchClass: 5,
								midi: 77,
								frequencyHz: 698.4564628660078,
								degree: 4,
								solfege: 'fa'
							},
							natureId: 'perfect-octave',
							semitones: 12
						},
						options: [
							{
								id: 'larger',
								text: 'Larger',
								messageKey: 'content_opt_larger_84ed5875'
							},
							{
								id: 'smaller',
								text: 'Smaller',
								messageKey: 'content_opt_smaller_30219022'
							},
							{
								id: 'equal',
								text: 'Equal',
								messageKey: 'content_opt_equal_a472ce8d'
							}
						]
					},
					messageKey: 'content_stmt_compare_the_second_interval_with_the_fir_67f055b6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'larger'
				},
				representations: ['audio', 'keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
				parameters: {
					level: 2,
					firstNatureId: 'perfect-fifth',
					secondNatureId: 'perfect-octave',
					relation: 'larger',
					kind: 'choice',
					options: [
						{
							id: 'larger',
							text: 'Larger',
							messageKey: 'content_opt_larger_84ed5875'
						},
						{
							id: 'smaller',
							text: 'Smaller',
							messageKey: 'content_opt_smaller_30219022'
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
				id: 'intervals-compare-2-D4-perfect-fourth-D4-perfect-fourth',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Compare the second interval with the first.',
					payload: {
						kind: 'compare-interval',
						first: {
							root: {
								id: 'D4',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 4,
								pitchClass: 2,
								midi: 62,
								frequencyHz: 293.6647679174076,
								degree: 2,
								solfege: 're'
							},
							second: {
								id: 'G4',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							},
							natureId: 'perfect-fourth',
							semitones: 5
						},
						second: {
							root: {
								id: 'D4',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 4,
								pitchClass: 2,
								midi: 62,
								frequencyHz: 293.6647679174076,
								degree: 2,
								solfege: 're'
							},
							second: {
								id: 'G4',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							},
							natureId: 'perfect-fourth',
							semitones: 5
						},
						options: [
							{
								id: 'larger',
								text: 'Larger',
								messageKey: 'content_opt_larger_84ed5875'
							},
							{
								id: 'smaller',
								text: 'Smaller',
								messageKey: 'content_opt_smaller_30219022'
							},
							{
								id: 'equal',
								text: 'Equal',
								messageKey: 'content_opt_equal_a472ce8d'
							}
						]
					},
					messageKey: 'content_stmt_compare_the_second_interval_with_the_fir_67f055b6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'equal'
				},
				representations: ['audio', 'keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
				parameters: {
					level: 2,
					firstNatureId: 'perfect-fourth',
					secondNatureId: 'perfect-fourth',
					relation: 'equal',
					kind: 'choice',
					options: [
						{
							id: 'larger',
							text: 'Larger',
							messageKey: 'content_opt_larger_84ed5875'
						},
						{
							id: 'smaller',
							text: 'Smaller',
							messageKey: 'content_opt_smaller_30219022'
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
				id: 'intervals-compare-3-F4-perfect-unison-B4-minor-second',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Compare the second interval with the first.',
					payload: {
						kind: 'compare-interval',
						first: {
							root: {
								id: 'F4',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							second: {
								id: 'F4',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							natureId: 'perfect-unison',
							semitones: 0
						},
						second: {
							root: {
								id: 'B4',
								name: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								pitchClass: 11,
								midi: 71,
								frequencyHz: 493.8833012561241,
								degree: 7,
								solfege: 'si'
							},
							second: {
								id: 'C5',
								name: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								pitchClass: 0,
								midi: 72,
								frequencyHz: 523.2511306011972,
								degree: 1,
								solfege: 'do'
							},
							natureId: 'minor-second',
							semitones: 1
						},
						options: [
							{
								id: 'larger',
								text: 'Larger',
								messageKey: 'content_opt_larger_84ed5875'
							},
							{
								id: 'smaller',
								text: 'Smaller',
								messageKey: 'content_opt_smaller_30219022'
							},
							{
								id: 'equal',
								text: 'Equal',
								messageKey: 'content_opt_equal_a472ce8d'
							}
						]
					},
					messageKey: 'content_stmt_compare_the_second_interval_with_the_fir_67f055b6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'larger'
				},
				representations: ['audio', 'keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
				parameters: {
					level: 3,
					firstNatureId: 'perfect-unison',
					secondNatureId: 'minor-second',
					relation: 'larger',
					kind: 'choice',
					options: [
						{
							id: 'larger',
							text: 'Larger',
							messageKey: 'content_opt_larger_84ed5875'
						},
						{
							id: 'smaller',
							text: 'Smaller',
							messageKey: 'content_opt_smaller_30219022'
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
				id: 'intervals-compare-3-G4-diminished-fifth-A4-major-third',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Compare the second interval with the first.',
					payload: {
						kind: 'compare-interval',
						first: {
							root: {
								id: 'G4',
								name: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							},
							second: {
								id: 'Db5',
								name: 'Db',
								letter: 'D',
								accidental: -1,
								octave: 5,
								pitchClass: 1,
								midi: 73,
								frequencyHz: 554.3652619537442,
								degree: 2,
								solfege: 're'
							},
							natureId: 'diminished-fifth',
							semitones: 6
						},
						second: {
							root: {
								id: 'A4',
								name: 'A',
								letter: 'A',
								accidental: 0,
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							},
							second: {
								id: 'C#5',
								name: 'C#',
								letter: 'C',
								accidental: 1,
								octave: 5,
								pitchClass: 1,
								midi: 73,
								frequencyHz: 554.3652619537442,
								degree: 1,
								solfege: 'do'
							},
							natureId: 'major-third',
							semitones: 4
						},
						options: [
							{
								id: 'larger',
								text: 'Larger',
								messageKey: 'content_opt_larger_84ed5875'
							},
							{
								id: 'smaller',
								text: 'Smaller',
								messageKey: 'content_opt_smaller_30219022'
							},
							{
								id: 'equal',
								text: 'Equal',
								messageKey: 'content_opt_equal_a472ce8d'
							}
						]
					},
					messageKey: 'content_stmt_compare_the_second_interval_with_the_fir_67f055b6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'smaller'
				},
				representations: ['audio', 'keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
				parameters: {
					level: 3,
					firstNatureId: 'diminished-fifth',
					secondNatureId: 'major-third',
					relation: 'smaller',
					kind: 'choice',
					options: [
						{
							id: 'larger',
							text: 'Larger',
							messageKey: 'content_opt_larger_84ed5875'
						},
						{
							id: 'smaller',
							text: 'Smaller',
							messageKey: 'content_opt_smaller_30219022'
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
				id: 'intervals-compare-3-F4-major-seventh-F4-perfect-octave',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Compare the second interval with the first.',
					payload: {
						kind: 'compare-interval',
						first: {
							root: {
								id: 'F4',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							second: {
								id: 'E5',
								name: 'E',
								letter: 'E',
								accidental: 0,
								octave: 5,
								pitchClass: 4,
								midi: 76,
								frequencyHz: 659.2551138257398,
								degree: 3,
								solfege: 'mi'
							},
							natureId: 'major-seventh',
							semitones: 11
						},
						second: {
							root: {
								id: 'F4',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							second: {
								id: 'F5',
								name: 'F',
								letter: 'F',
								accidental: 0,
								octave: 5,
								pitchClass: 5,
								midi: 77,
								frequencyHz: 698.4564628660078,
								degree: 4,
								solfege: 'fa'
							},
							natureId: 'perfect-octave',
							semitones: 12
						},
						options: [
							{
								id: 'larger',
								text: 'Larger',
								messageKey: 'content_opt_larger_84ed5875'
							},
							{
								id: 'smaller',
								text: 'Smaller',
								messageKey: 'content_opt_smaller_30219022'
							},
							{
								id: 'equal',
								text: 'Equal',
								messageKey: 'content_opt_equal_a472ce8d'
							}
						]
					},
					messageKey: 'content_stmt_compare_the_second_interval_with_the_fir_67f055b6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'larger'
				},
				representations: ['audio', 'keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
				parameters: {
					level: 3,
					firstNatureId: 'major-seventh',
					secondNatureId: 'perfect-octave',
					relation: 'larger',
					kind: 'choice',
					options: [
						{
							id: 'larger',
							text: 'Larger',
							messageKey: 'content_opt_larger_84ed5875'
						},
						{
							id: 'smaller',
							text: 'Smaller',
							messageKey: 'content_opt_smaller_30219022'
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
				id: 'intervals-compare-3-D4-augmented-fourth-D4-augmented-fourth',
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					text: 'Compare the second interval with the first.',
					payload: {
						kind: 'compare-interval',
						first: {
							root: {
								id: 'D4',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 4,
								pitchClass: 2,
								midi: 62,
								frequencyHz: 293.6647679174076,
								degree: 2,
								solfege: 're'
							},
							second: {
								id: 'G#4',
								name: 'G#',
								letter: 'G',
								accidental: 1,
								octave: 4,
								pitchClass: 8,
								midi: 68,
								frequencyHz: 415.3046975799451,
								degree: 5,
								solfege: 'sol'
							},
							natureId: 'augmented-fourth',
							semitones: 6
						},
						second: {
							root: {
								id: 'D4',
								name: 'D',
								letter: 'D',
								accidental: 0,
								octave: 4,
								pitchClass: 2,
								midi: 62,
								frequencyHz: 293.6647679174076,
								degree: 2,
								solfege: 're'
							},
							second: {
								id: 'G#4',
								name: 'G#',
								letter: 'G',
								accidental: 1,
								octave: 4,
								pitchClass: 8,
								midi: 68,
								frequencyHz: 415.3046975799451,
								degree: 5,
								solfege: 'sol'
							},
							natureId: 'augmented-fourth',
							semitones: 6
						},
						options: [
							{
								id: 'larger',
								text: 'Larger',
								messageKey: 'content_opt_larger_84ed5875'
							},
							{
								id: 'smaller',
								text: 'Smaller',
								messageKey: 'content_opt_smaller_30219022'
							},
							{
								id: 'equal',
								text: 'Equal',
								messageKey: 'content_opt_equal_a472ce8d'
							}
						]
					},
					messageKey: 'content_stmt_compare_the_second_interval_with_the_fir_67f055b6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'equal'
				},
				representations: ['audio', 'keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'],
				parameters: {
					level: 3,
					firstNatureId: 'augmented-fourth',
					secondNatureId: 'augmented-fourth',
					relation: 'equal',
					kind: 'choice',
					options: [
						{
							id: 'larger',
							text: 'Larger',
							messageKey: 'content_opt_larger_84ed5875'
						},
						{
							id: 'smaller',
							text: 'Smaller',
							messageKey: 'content_opt_smaller_30219022'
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
