import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'staff-reading',
	parentId: 'notes',

	titleKey: 'activity_tutorial_staff_reading',
	draft: true,
	activity: {
		id: 'tutorial-staff-reading',
		titleKey: 'activity_tutorial_staff_reading',
		descriptionKey: 'tutorial_staff_reading_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: true
	},
	steps: [
		{
			id: 'staff-reading-clefs',
			body: {
				messageKey: 'tutorial_staff_reading_step_clefs_text'
			},
			blocks: [
				{
					kind: 'note',
					noteId: 'C4'
				}
			],
			representations: [
				'staff',
				'keyboard',
				'piano-roll',
				'fretboard',
				'degrees',
				'chromatic-circle',
				'solfege'
			],
			checkpoint: {
				question: {
					id: 'staff-reading-clefs-checkpoint',
					topicId: 'staff-reading',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'mini_quiz_staff_reading_q1',
						payload: {
							options: [
								{
									id: 'G4',

									messageKey: 'mini_quiz_staff_reading_q1_g4'
								},
								{
									id: 'E4',

									messageKey: 'mini_quiz_staff_reading_q1_e4'
								},
								{
									id: 'C4',

									messageKey: 'mini_quiz_staff_reading_q1_c4'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: 'G4'
					},
					representations: ['staff', 'keyboard', 'degrees'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'G4',

								messageKey: 'mini_quiz_staff_reading_q1_g4'
							},
							{
								id: 'E4',

								messageKey: 'mini_quiz_staff_reading_q1_e4'
							},
							{
								id: 'C4',

								messageKey: 'mini_quiz_staff_reading_q1_c4'
							}
						],
						noteNameOptions: true
					}
				}
			},
			representationLessons: [
				{
					representation: 'staff',
					mode: 'read'
				}
			]
		},
		{
			id: 'staff-reading-accidentals',
			body: {
				messageKey: 'tutorial_staff_reading_step_accidentals_text'
			},
			blocks: [
				{
					kind: 'note',
					noteId: 'F4'
				}
			],
			representations: [
				'staff',
				'keyboard',
				'piano-roll',
				'fretboard',
				'degrees',
				'chromatic-circle',
				'solfege'
			],
			checkpoint: {
				question: {
					id: 'staff-reading-accidentals-checkpoint',
					topicId: 'staff-reading',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'mini_quiz_staff_reading_q2',
						payload: {
							options: [
								{
									id: 'raises',

									messageKey: 'mini_quiz_staff_reading_q2_raises'
								},
								{
									id: 'lowers',

									messageKey: 'mini_quiz_staff_reading_q2_lowers'
								},
								{
									id: 'octave',

									messageKey: 'mini_quiz_staff_reading_q2_octave'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: 'raises'
					},
					representations: ['staff', 'keyboard', 'degrees'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'raises',

								messageKey: 'mini_quiz_staff_reading_q2_raises'
							},
							{
								id: 'lowers',

								messageKey: 'mini_quiz_staff_reading_q2_lowers'
							},
							{
								id: 'octave',

								messageKey: 'mini_quiz_staff_reading_q2_octave'
							}
						]
					}
				}
			},
			representationLessons: [
				{
					representation: 'staff',
					mode: 'write'
				}
			]
		},
		{
			id: 'staff-reading-note-values',
			body: {
				messageKey: 'tutorial_staff_reading_step_note_values_text'
			},
			blocks: [
				{
					kind: 'note',
					noteId: 'G4'
				}
			],
			representations: [
				'staff',
				'keyboard',
				'piano-roll',
				'fretboard',
				'degrees',
				'chromatic-circle',
				'solfege'
			],
			checkpoint: {
				question: {
					id: 'staff-reading-note-values-checkpoint',
					topicId: 'staff-reading',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'mini_quiz_staff_reading_q3',
						payload: {
							options: [
								{
									id: '2',

									messageKey: 'mini_quiz_staff_reading_q3_2'
								},
								{
									id: '3',

									messageKey: 'mini_quiz_staff_reading_q3_3'
								},
								{
									id: '4',

									messageKey: 'mini_quiz_staff_reading_q3_4'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: '2'
					},
					representations: ['staff', 'keyboard', 'degrees'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: '2',

								messageKey: 'mini_quiz_staff_reading_q3_2'
							},
							{
								id: '3',

								messageKey: 'mini_quiz_staff_reading_q3_3'
							},
							{
								id: '4',

								messageKey: 'mini_quiz_staff_reading_q3_4'
							}
						]
					}
				}
			},
			representationLessons: [
				{
					representation: 'staff',
					mode: 'read'
				}
			]
		}
	],
	quiz: {
		length: 7,
		difficulty: 'medium',
		kind: 'draft',
		questions: [
			{
				id: 'staff-reading-q1',
				topicId: 'staff-reading',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'mini_quiz_staff_reading_q1',
					payload: {
						options: [
							{
								id: 'G4',

								messageKey: 'mini_quiz_staff_reading_q1_g4'
							},
							{
								id: 'E4',

								messageKey: 'mini_quiz_staff_reading_q1_e4'
							},
							{
								id: 'C4',

								messageKey: 'mini_quiz_staff_reading_q1_c4'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'G4'
				},
				representations: ['staff', 'keyboard', 'degrees'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'G4',

							messageKey: 'mini_quiz_staff_reading_q1_g4'
						},
						{
							id: 'E4',

							messageKey: 'mini_quiz_staff_reading_q1_e4'
						},
						{
							id: 'C4',

							messageKey: 'mini_quiz_staff_reading_q1_c4'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'staff-reading-q2',
				topicId: 'staff-reading',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'mini_quiz_staff_reading_q2',
					payload: {
						options: [
							{
								id: 'raises',

								messageKey: 'mini_quiz_staff_reading_q2_raises'
							},
							{
								id: 'lowers',

								messageKey: 'mini_quiz_staff_reading_q2_lowers'
							},
							{
								id: 'octave',

								messageKey: 'mini_quiz_staff_reading_q2_octave'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'raises'
				},
				representations: ['staff', 'keyboard', 'degrees'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'raises',

							messageKey: 'mini_quiz_staff_reading_q2_raises'
						},
						{
							id: 'lowers',

							messageKey: 'mini_quiz_staff_reading_q2_lowers'
						},
						{
							id: 'octave',

							messageKey: 'mini_quiz_staff_reading_q2_octave'
						}
					]
				}
			},
			{
				id: 'staff-reading-q3',
				topicId: 'staff-reading',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'mini_quiz_staff_reading_q3',
					payload: {
						options: [
							{
								id: '2',

								messageKey: 'mini_quiz_staff_reading_q3_2'
							},
							{
								id: '3',

								messageKey: 'mini_quiz_staff_reading_q3_3'
							},
							{
								id: '4',

								messageKey: 'mini_quiz_staff_reading_q3_4'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: '2'
				},
				representations: ['staff', 'keyboard', 'degrees'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: '2',

							messageKey: 'mini_quiz_staff_reading_q3_2'
						},
						{
							id: '3',

							messageKey: 'mini_quiz_staff_reading_q3_3'
						},
						{
							id: '4',

							messageKey: 'mini_quiz_staff_reading_q3_4'
						}
					]
				}
			},
			{
				id: 'note-names-identify-2-G4',
				topicId: 'staff-reading',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					payload: {
						kind: 'identify-note',
						note: {
							id: 'G4',
							name: 'G',
							octave: 4,
							pitchClass: 7,
							midi: 67,
							frequencyHz: 391.99543598174927,
							degree: 5,
							solfege: 'sol'
						},
						options: [
							{
								id: 'C',

								messageKey: 'content_opt_c_32096c2e'
							},
							{
								id: 'D',

								messageKey: 'content_opt_d_50c9e8d5'
							},
							{
								id: 'E',

								messageKey: 'content_opt_e_e0184ade'
							},
							{
								id: 'F',

								messageKey: 'content_opt_f_e69f20e9'
							},
							{
								id: 'G',

								messageKey: 'content_opt_g_a36a6718'
							},
							{
								id: 'A',

								messageKey: 'content_opt_a_6dcd4ce2'
							},
							{
								id: 'B',

								messageKey: 'content_opt_b_ae4f281d'
							}
						]
					},
					messageKey: 'content_stmt_what_is_the_name_of_the_note_shown_4995a249'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'G'
				},
				representations: ['staff'],
				parameters: {
					noteId: 'G4',
					noteName: 'G',
					octave: 4,
					kind: 'choice',
					promptNotes: ['G4'],
					options: [
						{
							id: 'C',

							messageKey: 'content_opt_c_32096c2e'
						},
						{
							id: 'D',

							messageKey: 'content_opt_d_50c9e8d5'
						},
						{
							id: 'E',

							messageKey: 'content_opt_e_e0184ade'
						},
						{
							id: 'F',

							messageKey: 'content_opt_f_e69f20e9'
						},
						{
							id: 'G',

							messageKey: 'content_opt_g_a36a6718'
						},
						{
							id: 'A',

							messageKey: 'content_opt_a_6dcd4ce2'
						},
						{
							id: 'B',

							messageKey: 'content_opt_b_ae4f281d'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'note-names-identify-2-C4',
				topicId: 'staff-reading',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					payload: {
						kind: 'identify-note',
						note: {
							id: 'C4',
							name: 'C',
							octave: 4,
							pitchClass: 0,
							midi: 60,
							frequencyHz: 261.6255653005986,
							degree: 1,
							solfege: 'do'
						},
						options: [
							{
								id: 'C',

								messageKey: 'content_opt_c_32096c2e'
							},
							{
								id: 'D',

								messageKey: 'content_opt_d_50c9e8d5'
							},
							{
								id: 'E',

								messageKey: 'content_opt_e_e0184ade'
							},
							{
								id: 'F',

								messageKey: 'content_opt_f_e69f20e9'
							},
							{
								id: 'G',

								messageKey: 'content_opt_g_a36a6718'
							},
							{
								id: 'A',

								messageKey: 'content_opt_a_6dcd4ce2'
							},
							{
								id: 'B',

								messageKey: 'content_opt_b_ae4f281d'
							}
						]
					},
					messageKey: 'content_stmt_what_is_the_name_of_the_note_shown_4995a249'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'C'
				},
				representations: ['staff'],
				parameters: {
					noteId: 'C4',
					noteName: 'C',
					octave: 4,
					kind: 'choice',
					promptNotes: ['C4'],
					options: [
						{
							id: 'C',

							messageKey: 'content_opt_c_32096c2e'
						},
						{
							id: 'D',

							messageKey: 'content_opt_d_50c9e8d5'
						},
						{
							id: 'E',

							messageKey: 'content_opt_e_e0184ade'
						},
						{
							id: 'F',

							messageKey: 'content_opt_f_e69f20e9'
						},
						{
							id: 'G',

							messageKey: 'content_opt_g_a36a6718'
						},
						{
							id: 'A',

							messageKey: 'content_opt_a_6dcd4ce2'
						},
						{
							id: 'B',

							messageKey: 'content_opt_b_ae4f281d'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'note-names-identify-2-B4',
				topicId: 'staff-reading',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					payload: {
						kind: 'identify-note',
						note: {
							id: 'B4',
							name: 'B',
							octave: 4,
							pitchClass: 11,
							midi: 71,
							frequencyHz: 493.8833012561241,
							degree: 7,
							solfege: 'si'
						},
						options: [
							{
								id: 'C',

								messageKey: 'content_opt_c_32096c2e'
							},
							{
								id: 'D',

								messageKey: 'content_opt_d_50c9e8d5'
							},
							{
								id: 'E',

								messageKey: 'content_opt_e_e0184ade'
							},
							{
								id: 'F',

								messageKey: 'content_opt_f_e69f20e9'
							},
							{
								id: 'G',

								messageKey: 'content_opt_g_a36a6718'
							},
							{
								id: 'A',

								messageKey: 'content_opt_a_6dcd4ce2'
							},
							{
								id: 'B',

								messageKey: 'content_opt_b_ae4f281d'
							}
						]
					},
					messageKey: 'content_stmt_what_is_the_name_of_the_note_shown_4995a249'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'B'
				},
				representations: ['staff'],
				parameters: {
					noteId: 'B4',
					noteName: 'B',
					octave: 4,
					kind: 'choice',
					promptNotes: ['B4'],
					options: [
						{
							id: 'C',

							messageKey: 'content_opt_c_32096c2e'
						},
						{
							id: 'D',

							messageKey: 'content_opt_d_50c9e8d5'
						},
						{
							id: 'E',

							messageKey: 'content_opt_e_e0184ade'
						},
						{
							id: 'F',

							messageKey: 'content_opt_f_e69f20e9'
						},
						{
							id: 'G',

							messageKey: 'content_opt_g_a36a6718'
						},
						{
							id: 'A',

							messageKey: 'content_opt_a_6dcd4ce2'
						},
						{
							id: 'B',

							messageKey: 'content_opt_b_ae4f281d'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'note-names-identify-2-A4',
				topicId: 'staff-reading',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					payload: {
						kind: 'identify-note',
						note: {
							id: 'A4',
							name: 'A',
							octave: 4,
							pitchClass: 9,
							midi: 69,
							frequencyHz: 440,
							degree: 6,
							solfege: 'la'
						},
						options: [
							{
								id: 'C',

								messageKey: 'content_opt_c_32096c2e'
							},
							{
								id: 'D',

								messageKey: 'content_opt_d_50c9e8d5'
							},
							{
								id: 'E',

								messageKey: 'content_opt_e_e0184ade'
							},
							{
								id: 'F',

								messageKey: 'content_opt_f_e69f20e9'
							},
							{
								id: 'G',

								messageKey: 'content_opt_g_a36a6718'
							},
							{
								id: 'A',

								messageKey: 'content_opt_a_6dcd4ce2'
							},
							{
								id: 'B',

								messageKey: 'content_opt_b_ae4f281d'
							}
						]
					},
					messageKey: 'content_stmt_what_is_the_name_of_the_note_shown_4995a249'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'A'
				},
				representations: ['staff'],
				parameters: {
					noteId: 'A4',
					noteName: 'A',
					octave: 4,
					kind: 'choice',
					promptNotes: ['A4'],
					options: [
						{
							id: 'C',

							messageKey: 'content_opt_c_32096c2e'
						},
						{
							id: 'D',

							messageKey: 'content_opt_d_50c9e8d5'
						},
						{
							id: 'E',

							messageKey: 'content_opt_e_e0184ade'
						},
						{
							id: 'F',

							messageKey: 'content_opt_f_e69f20e9'
						},
						{
							id: 'G',

							messageKey: 'content_opt_g_a36a6718'
						},
						{
							id: 'A',

							messageKey: 'content_opt_a_6dcd4ce2'
						},
						{
							id: 'B',

							messageKey: 'content_opt_b_ae4f281d'
						}
					],
					noteNameOptions: true
				}
			}
		]
	}
} satisfies TopicContentModule;
