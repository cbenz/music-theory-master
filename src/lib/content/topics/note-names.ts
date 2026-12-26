import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'note-names',
	parentId: 'notes',
	title: 'Note names',
	titleKey: 'topic_note_names',
	draft: true,
	activity: {
		id: 'activity-note-names',
		titleKey: 'pilot_activity_title',
		descriptionKey: 'pilot_activity_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false
	},
	steps: [
		{
			id: 'note-names-explore',
			title: {
				messageKey: 'pilot_step_1_title'
			},
			body: {
				messageKey: 'pilot_step_1_body'
			},
			instruction: {
				messageKey: 'pilot_step_1_instruction'
			},
			blocks: [
				{
					kind: 'note-playground',
					octave: 4,
					notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']
				}
			],
			representations: ['keyboard', 'grid'],
			representationLessons: [
				{
					representation: 'keyboard',
					mode: 'read'
				},
				{
					representation: 'grid',
					mode: 'read'
				}
			],
			checkpoint: {
				action: {
					requiredNotes: ['C4'],
					minDistinctNotes: 2
				},
				question: {
					id: 'note-names-explore-checkpoint',
					topicId: 'note-names',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'pilot_q1',
						payload: {
							options: [
								{
									id: 'D',
									text: 'D',
									messageKey: 'content_opt_d_50c9e8d5'
								},
								{
									id: 'E',
									text: 'E',
									messageKey: 'content_opt_e_e0184ade'
								},
								{
									id: 'F',
									text: 'F',
									messageKey: 'content_opt_f_e69f20e9'
								}
							]
						}
					},
					expectedAnswer: {
						type: 'choice',
						value: 'D'
					},
					representations: ['keyboard', 'grid'],
					parameters: {
						noteNameOptions: true
					},
					hint: {
						messageKey: 'pilot_q1_hint'
					}
				}
			}
		},
		{
			id: 'note-names-play',
			title: {
				messageKey: 'pilot_step_2_title'
			},
			body: {
				messageKey: 'pilot_step_2_body'
			},
			instruction: {
				messageKey: 'pilot_step_2_instruction'
			},
			blocks: [
				{
					kind: 'note-playground',
					octave: 4,
					notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']
				}
			],
			representations: ['keyboard', 'grid'],
			representationLessons: [
				{
					representation: 'keyboard',
					mode: 'manipulate'
				},
				{
					representation: 'grid',
					mode: 'manipulate'
				}
			]
		}
	],
	quiz: {
		length: 18,
		difficulty: 'medium',
		kind: 'draft',
		questions: [
			{
				id: 'note-names-mini-q1',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'pilot_q1',
					payload: {
						options: [
							{
								id: 'D',
								text: 'D',
								messageKey: 'content_opt_d_50c9e8d5'
							},
							{
								id: 'E',
								text: 'E',
								messageKey: 'content_opt_e_e0184ade'
							},
							{
								id: 'F',
								text: 'F',
								messageKey: 'content_opt_f_e69f20e9'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'D'
				},
				representations: ['keyboard', 'grid'],
				parameters: {
					noteNameOptions: true
				},
				hint: {
					messageKey: 'pilot_q1_hint'
				}
			},
			{
				id: 'note-names-mini-q2',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'pilot_q2',
					payload: {
						options: [
							{
								id: 'A',
								text: 'A',
								messageKey: 'content_opt_a_6dcd4ce2'
							},
							{
								id: 'B',
								text: 'B',
								messageKey: 'content_opt_b_ae4f281d'
							},
							{
								id: 'G',
								text: 'G',
								messageKey: 'content_opt_g_a36a6718'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'B'
				},
				representations: ['keyboard', 'grid'],
				parameters: {
					noteNameOptions: true
				},
				hint: {
					messageKey: 'pilot_q2_hint'
				}
			},
			{
				id: 'note-names-pool-q3',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'pilot_q3',
					payload: {
						options: [
							{
								id: 'F',
								text: 'F',
								messageKey: 'content_opt_f_e69f20e9'
							},
							{
								id: 'G',
								text: 'G',
								messageKey: 'content_opt_g_a36a6718'
							},
							{
								id: 'D',
								text: 'D',
								messageKey: 'content_opt_d_50c9e8d5'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'F'
				},
				representations: ['keyboard', 'grid'],
				parameters: {
					noteNameOptions: true
				},
				hint: {
					messageKey: 'pilot_q3_hint'
				}
			},
			{
				id: 'note-names-pool-q4',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'pilot_q4',
					payload: {
						options: [
							{
								id: 'A',
								text: 'A',
								messageKey: 'content_opt_a_6dcd4ce2'
							},
							{
								id: 'C',
								text: 'C',
								messageKey: 'content_opt_c_32096c2e'
							},
							{
								id: 'D',
								text: 'D',
								messageKey: 'content_opt_d_50c9e8d5'
							}
						]
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: 'C'
				},
				representations: ['keyboard', 'grid'],
				parameters: {
					noteNameOptions: true
				},
				hint: {
					messageKey: 'pilot_q4_hint'
				}
			},
			{
				id: 'note-names-q1',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which note name comes right after C?',
					payload: {
						options: [
							{
								id: 'D',
								text: 'D',
								messageKey: 'content_opt_d_50c9e8d5'
							},
							{
								id: 'E',
								text: 'E',
								messageKey: 'content_opt_e_e0184ade'
							},
							{
								id: 'G',
								text: 'G',
								messageKey: 'content_opt_g_a36a6718'
							}
						]
					},
					messageKey: 'content_stmt_which_note_name_comes_right_after_c_d3dde273'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'D'
				},
				representations: ['keyboard', 'staff', 'degrees'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'D',
							text: 'D',
							messageKey: 'content_opt_d_50c9e8d5'
						},
						{
							id: 'E',
							text: 'E',
							messageKey: 'content_opt_e_e0184ade'
						},
						{
							id: 'G',
							text: 'G',
							messageKey: 'content_opt_g_a36a6718'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'note-names-q2',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'On the treble staff, which note sits on the bottom line?',
					payload: {
						options: [
							{
								id: 'E',
								text: 'E',
								messageKey: 'content_opt_e_e0184ade'
							},
							{
								id: 'F',
								text: 'F',
								messageKey: 'content_opt_f_e69f20e9'
							},
							{
								id: 'G',
								text: 'G',
								messageKey: 'content_opt_g_a36a6718'
							}
						]
					},
					messageKey: 'content_stmt_on_the_treble_staff_which_note_sits_on_t_fad464f5'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'E'
				},
				representations: ['staff', 'keyboard', 'degrees'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'E',
							text: 'E',
							messageKey: 'content_opt_e_e0184ade'
						},
						{
							id: 'F',
							text: 'F',
							messageKey: 'content_opt_f_e69f20e9'
						},
						{
							id: 'G',
							text: 'G',
							messageKey: 'content_opt_g_a36a6718'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'note-names-q3',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'In C major, which scale degree is G?',
					payload: {
						options: [
							{
								id: '4',
								text: '4',
								messageKey: 'content_opt_4_1b645389'
							},
							{
								id: '5',
								text: '5',
								messageKey: 'content_opt_5_ac3478d6'
							},
							{
								id: '6',
								text: '6',
								messageKey: 'content_opt_6_c1dfd96e'
							}
						]
					},
					messageKey: 'content_stmt_in_c_major_which_scale_degree_is_g_21a64d9d'
				},
				expectedAnswer: {
					type: 'choice',
					value: '5'
				},
				representations: ['degrees', 'keyboard', 'staff'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: '4',
							text: '4',
							messageKey: 'content_opt_4_1b645389'
						},
						{
							id: '5',
							text: '5',
							messageKey: 'content_opt_5_ac3478d6'
						},
						{
							id: '6',
							text: '6',
							messageKey: 'content_opt_6_c1dfd96e'
						}
					]
				}
			},
			{
				id: 'note-names-identify-1-G4',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What is the name of the note shown?',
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
								text: 'C',
								messageKey: 'content_opt_c_32096c2e'
							},
							{
								id: 'D',
								text: 'D',
								messageKey: 'content_opt_d_50c9e8d5'
							},
							{
								id: 'E',
								text: 'E',
								messageKey: 'content_opt_e_e0184ade'
							},
							{
								id: 'F',
								text: 'F',
								messageKey: 'content_opt_f_e69f20e9'
							},
							{
								id: 'G',
								text: 'G',
								messageKey: 'content_opt_g_a36a6718'
							},
							{
								id: 'A',
								text: 'A',
								messageKey: 'content_opt_a_6dcd4ce2'
							},
							{
								id: 'B',
								text: 'B',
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
				representations: ['keyboard', 'staff', 'degrees', 'grid', 'fretboard'],
				parameters: {
					noteId: 'G4',
					noteName: 'G',
					octave: 4,
					kind: 'choice',
					promptNotes: ['G4'],
					options: [
						{
							id: 'C',
							text: 'C',
							messageKey: 'content_opt_c_32096c2e'
						},
						{
							id: 'D',
							text: 'D',
							messageKey: 'content_opt_d_50c9e8d5'
						},
						{
							id: 'E',
							text: 'E',
							messageKey: 'content_opt_e_e0184ade'
						},
						{
							id: 'F',
							text: 'F',
							messageKey: 'content_opt_f_e69f20e9'
						},
						{
							id: 'G',
							text: 'G',
							messageKey: 'content_opt_g_a36a6718'
						},
						{
							id: 'A',
							text: 'A',
							messageKey: 'content_opt_a_6dcd4ce2'
						},
						{
							id: 'B',
							text: 'B',
							messageKey: 'content_opt_b_ae4f281d'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'note-names-identify-1-C4',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What is the name of the note shown?',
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
								text: 'C',
								messageKey: 'content_opt_c_32096c2e'
							},
							{
								id: 'D',
								text: 'D',
								messageKey: 'content_opt_d_50c9e8d5'
							},
							{
								id: 'E',
								text: 'E',
								messageKey: 'content_opt_e_e0184ade'
							},
							{
								id: 'F',
								text: 'F',
								messageKey: 'content_opt_f_e69f20e9'
							},
							{
								id: 'G',
								text: 'G',
								messageKey: 'content_opt_g_a36a6718'
							},
							{
								id: 'A',
								text: 'A',
								messageKey: 'content_opt_a_6dcd4ce2'
							},
							{
								id: 'B',
								text: 'B',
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
				representations: ['keyboard', 'staff', 'degrees', 'grid', 'fretboard'],
				parameters: {
					noteId: 'C4',
					noteName: 'C',
					octave: 4,
					kind: 'choice',
					promptNotes: ['C4'],
					options: [
						{
							id: 'C',
							text: 'C',
							messageKey: 'content_opt_c_32096c2e'
						},
						{
							id: 'D',
							text: 'D',
							messageKey: 'content_opt_d_50c9e8d5'
						},
						{
							id: 'E',
							text: 'E',
							messageKey: 'content_opt_e_e0184ade'
						},
						{
							id: 'F',
							text: 'F',
							messageKey: 'content_opt_f_e69f20e9'
						},
						{
							id: 'G',
							text: 'G',
							messageKey: 'content_opt_g_a36a6718'
						},
						{
							id: 'A',
							text: 'A',
							messageKey: 'content_opt_a_6dcd4ce2'
						},
						{
							id: 'B',
							text: 'B',
							messageKey: 'content_opt_b_ae4f281d'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'note-names-identify-1-B4',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What is the name of the note shown?',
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
								text: 'C',
								messageKey: 'content_opt_c_32096c2e'
							},
							{
								id: 'D',
								text: 'D',
								messageKey: 'content_opt_d_50c9e8d5'
							},
							{
								id: 'E',
								text: 'E',
								messageKey: 'content_opt_e_e0184ade'
							},
							{
								id: 'F',
								text: 'F',
								messageKey: 'content_opt_f_e69f20e9'
							},
							{
								id: 'G',
								text: 'G',
								messageKey: 'content_opt_g_a36a6718'
							},
							{
								id: 'A',
								text: 'A',
								messageKey: 'content_opt_a_6dcd4ce2'
							},
							{
								id: 'B',
								text: 'B',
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
				representations: ['keyboard', 'staff', 'degrees', 'grid', 'fretboard'],
				parameters: {
					noteId: 'B4',
					noteName: 'B',
					octave: 4,
					kind: 'choice',
					promptNotes: ['B4'],
					options: [
						{
							id: 'C',
							text: 'C',
							messageKey: 'content_opt_c_32096c2e'
						},
						{
							id: 'D',
							text: 'D',
							messageKey: 'content_opt_d_50c9e8d5'
						},
						{
							id: 'E',
							text: 'E',
							messageKey: 'content_opt_e_e0184ade'
						},
						{
							id: 'F',
							text: 'F',
							messageKey: 'content_opt_f_e69f20e9'
						},
						{
							id: 'G',
							text: 'G',
							messageKey: 'content_opt_g_a36a6718'
						},
						{
							id: 'A',
							text: 'A',
							messageKey: 'content_opt_a_6dcd4ce2'
						},
						{
							id: 'B',
							text: 'B',
							messageKey: 'content_opt_b_ae4f281d'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'note-names-identify-1-A4',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'What is the name of the note shown?',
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
								text: 'C',
								messageKey: 'content_opt_c_32096c2e'
							},
							{
								id: 'D',
								text: 'D',
								messageKey: 'content_opt_d_50c9e8d5'
							},
							{
								id: 'E',
								text: 'E',
								messageKey: 'content_opt_e_e0184ade'
							},
							{
								id: 'F',
								text: 'F',
								messageKey: 'content_opt_f_e69f20e9'
							},
							{
								id: 'G',
								text: 'G',
								messageKey: 'content_opt_g_a36a6718'
							},
							{
								id: 'A',
								text: 'A',
								messageKey: 'content_opt_a_6dcd4ce2'
							},
							{
								id: 'B',
								text: 'B',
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
				representations: ['keyboard', 'staff', 'degrees', 'grid', 'fretboard'],
				parameters: {
					noteId: 'A4',
					noteName: 'A',
					octave: 4,
					kind: 'choice',
					promptNotes: ['A4'],
					options: [
						{
							id: 'C',
							text: 'C',
							messageKey: 'content_opt_c_32096c2e'
						},
						{
							id: 'D',
							text: 'D',
							messageKey: 'content_opt_d_50c9e8d5'
						},
						{
							id: 'E',
							text: 'E',
							messageKey: 'content_opt_e_e0184ade'
						},
						{
							id: 'F',
							text: 'F',
							messageKey: 'content_opt_f_e69f20e9'
						},
						{
							id: 'G',
							text: 'G',
							messageKey: 'content_opt_g_a36a6718'
						},
						{
							id: 'A',
							text: 'A',
							messageKey: 'content_opt_a_6dcd4ce2'
						},
						{
							id: 'B',
							text: 'B',
							messageKey: 'content_opt_b_ae4f281d'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'note-names-construct-1-G4',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Find and click G4 on the representation.',
					payload: {
						kind: 'construct-note',
						target: {
							id: 'G4',
							name: 'G',
							octave: 4,
							pitchClass: 7,
							midi: 67,
							frequencyHz: 391.99543598174927,
							degree: 5,
							solfege: 'sol'
						},
						choices: [
							{
								id: 'C4',
								name: 'C',
								octave: 4,
								pitchClass: 0,
								midi: 60,
								frequencyHz: 261.6255653005986,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'D4',
								name: 'D',
								octave: 4,
								pitchClass: 2,
								midi: 62,
								frequencyHz: 293.6647679174076,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'E4',
								name: 'E',
								octave: 4,
								pitchClass: 4,
								midi: 64,
								frequencyHz: 329.6275569128699,
								degree: 3,
								solfege: 'mi'
							},
							{
								id: 'F4',
								name: 'F',
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							{
								id: 'G4',
								name: 'G',
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							},
							{
								id: 'A4',
								name: 'A',
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							},
							{
								id: 'B4',
								name: 'B',
								octave: 4,
								pitchClass: 11,
								midi: 71,
								frequencyHz: 493.8833012561241,
								degree: 7,
								solfege: 'si'
							}
						]
					},
					messageKey: 'content_stmt_find_and_click_g4_on_the_representation_4b396eb6'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'G4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'grid', 'fretboard'],
				parameters: {
					targetId: 'G4',
					noteName: 'G',
					octave: 4,
					kind: 'choice',
					options: [
						{
							id: 'C4',
							text: 'C4',
							messageKey: 'content_opt_c4_aaa025b3'
						},
						{
							id: 'D4',
							text: 'D4',
							messageKey: 'content_opt_d4_0a7d078d'
						},
						{
							id: 'E4',
							text: 'E4',
							messageKey: 'content_opt_e4_84809286'
						},
						{
							id: 'F4',
							text: 'F4',
							messageKey: 'content_opt_f4_d0d65e61'
						},
						{
							id: 'G4',
							text: 'G4',
							messageKey: 'content_opt_g4_57c24c56'
						},
						{
							id: 'A4',
							text: 'A4',
							messageKey: 'content_opt_a4_de69a629'
						},
						{
							id: 'B4',
							text: 'B4',
							messageKey: 'content_opt_b4_c6400eae'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'note-names-construct-1-C4',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Find and click C4 on the representation.',
					payload: {
						kind: 'construct-note',
						target: {
							id: 'C4',
							name: 'C',
							octave: 4,
							pitchClass: 0,
							midi: 60,
							frequencyHz: 261.6255653005986,
							degree: 1,
							solfege: 'do'
						},
						choices: [
							{
								id: 'C4',
								name: 'C',
								octave: 4,
								pitchClass: 0,
								midi: 60,
								frequencyHz: 261.6255653005986,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'D4',
								name: 'D',
								octave: 4,
								pitchClass: 2,
								midi: 62,
								frequencyHz: 293.6647679174076,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'E4',
								name: 'E',
								octave: 4,
								pitchClass: 4,
								midi: 64,
								frequencyHz: 329.6275569128699,
								degree: 3,
								solfege: 'mi'
							},
							{
								id: 'F4',
								name: 'F',
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							{
								id: 'G4',
								name: 'G',
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							},
							{
								id: 'A4',
								name: 'A',
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							},
							{
								id: 'B4',
								name: 'B',
								octave: 4,
								pitchClass: 11,
								midi: 71,
								frequencyHz: 493.8833012561241,
								degree: 7,
								solfege: 'si'
							}
						]
					},
					messageKey: 'content_stmt_find_and_click_c4_on_the_representation_b745e365'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'C4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'grid', 'fretboard'],
				parameters: {
					targetId: 'C4',
					noteName: 'C',
					octave: 4,
					kind: 'choice',
					options: [
						{
							id: 'C4',
							text: 'C4',
							messageKey: 'content_opt_c4_aaa025b3'
						},
						{
							id: 'D4',
							text: 'D4',
							messageKey: 'content_opt_d4_0a7d078d'
						},
						{
							id: 'E4',
							text: 'E4',
							messageKey: 'content_opt_e4_84809286'
						},
						{
							id: 'F4',
							text: 'F4',
							messageKey: 'content_opt_f4_d0d65e61'
						},
						{
							id: 'G4',
							text: 'G4',
							messageKey: 'content_opt_g4_57c24c56'
						},
						{
							id: 'A4',
							text: 'A4',
							messageKey: 'content_opt_a4_de69a629'
						},
						{
							id: 'B4',
							text: 'B4',
							messageKey: 'content_opt_b4_c6400eae'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'note-names-construct-1-B4',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Find and click B4 on the representation.',
					payload: {
						kind: 'construct-note',
						target: {
							id: 'B4',
							name: 'B',
							octave: 4,
							pitchClass: 11,
							midi: 71,
							frequencyHz: 493.8833012561241,
							degree: 7,
							solfege: 'si'
						},
						choices: [
							{
								id: 'C4',
								name: 'C',
								octave: 4,
								pitchClass: 0,
								midi: 60,
								frequencyHz: 261.6255653005986,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'D4',
								name: 'D',
								octave: 4,
								pitchClass: 2,
								midi: 62,
								frequencyHz: 293.6647679174076,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'E4',
								name: 'E',
								octave: 4,
								pitchClass: 4,
								midi: 64,
								frequencyHz: 329.6275569128699,
								degree: 3,
								solfege: 'mi'
							},
							{
								id: 'F4',
								name: 'F',
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							{
								id: 'G4',
								name: 'G',
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							},
							{
								id: 'A4',
								name: 'A',
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							},
							{
								id: 'B4',
								name: 'B',
								octave: 4,
								pitchClass: 11,
								midi: 71,
								frequencyHz: 493.8833012561241,
								degree: 7,
								solfege: 'si'
							}
						]
					},
					messageKey: 'content_stmt_find_and_click_b4_on_the_representation_6b814d3d'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'B4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'grid', 'fretboard'],
				parameters: {
					targetId: 'B4',
					noteName: 'B',
					octave: 4,
					kind: 'choice',
					options: [
						{
							id: 'C4',
							text: 'C4',
							messageKey: 'content_opt_c4_aaa025b3'
						},
						{
							id: 'D4',
							text: 'D4',
							messageKey: 'content_opt_d4_0a7d078d'
						},
						{
							id: 'E4',
							text: 'E4',
							messageKey: 'content_opt_e4_84809286'
						},
						{
							id: 'F4',
							text: 'F4',
							messageKey: 'content_opt_f4_d0d65e61'
						},
						{
							id: 'G4',
							text: 'G4',
							messageKey: 'content_opt_g4_57c24c56'
						},
						{
							id: 'A4',
							text: 'A4',
							messageKey: 'content_opt_a4_de69a629'
						},
						{
							id: 'B4',
							text: 'B4',
							messageKey: 'content_opt_b4_c6400eae'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'note-names-construct-1-A4',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Find and click A4 on the representation.',
					payload: {
						kind: 'construct-note',
						target: {
							id: 'A4',
							name: 'A',
							octave: 4,
							pitchClass: 9,
							midi: 69,
							frequencyHz: 440,
							degree: 6,
							solfege: 'la'
						},
						choices: [
							{
								id: 'C4',
								name: 'C',
								octave: 4,
								pitchClass: 0,
								midi: 60,
								frequencyHz: 261.6255653005986,
								degree: 1,
								solfege: 'do'
							},
							{
								id: 'D4',
								name: 'D',
								octave: 4,
								pitchClass: 2,
								midi: 62,
								frequencyHz: 293.6647679174076,
								degree: 2,
								solfege: 're'
							},
							{
								id: 'E4',
								name: 'E',
								octave: 4,
								pitchClass: 4,
								midi: 64,
								frequencyHz: 329.6275569128699,
								degree: 3,
								solfege: 'mi'
							},
							{
								id: 'F4',
								name: 'F',
								octave: 4,
								pitchClass: 5,
								midi: 65,
								frequencyHz: 349.2282314330039,
								degree: 4,
								solfege: 'fa'
							},
							{
								id: 'G4',
								name: 'G',
								octave: 4,
								pitchClass: 7,
								midi: 67,
								frequencyHz: 391.99543598174927,
								degree: 5,
								solfege: 'sol'
							},
							{
								id: 'A4',
								name: 'A',
								octave: 4,
								pitchClass: 9,
								midi: 69,
								frequencyHz: 440,
								degree: 6,
								solfege: 'la'
							},
							{
								id: 'B4',
								name: 'B',
								octave: 4,
								pitchClass: 11,
								midi: 71,
								frequencyHz: 493.8833012561241,
								degree: 7,
								solfege: 'si'
							}
						]
					},
					messageKey: 'content_stmt_find_and_click_a4_on_the_representation_71f8df4e'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'A4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'grid', 'fretboard'],
				parameters: {
					targetId: 'A4',
					noteName: 'A',
					octave: 4,
					kind: 'choice',
					options: [
						{
							id: 'C4',
							text: 'C4',
							messageKey: 'content_opt_c4_aaa025b3'
						},
						{
							id: 'D4',
							text: 'D4',
							messageKey: 'content_opt_d4_0a7d078d'
						},
						{
							id: 'E4',
							text: 'E4',
							messageKey: 'content_opt_e4_84809286'
						},
						{
							id: 'F4',
							text: 'F4',
							messageKey: 'content_opt_f4_d0d65e61'
						},
						{
							id: 'G4',
							text: 'G4',
							messageKey: 'content_opt_g4_57c24c56'
						},
						{
							id: 'A4',
							text: 'A4',
							messageKey: 'content_opt_a4_de69a629'
						},
						{
							id: 'B4',
							text: 'B4',
							messageKey: 'content_opt_b4_c6400eae'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'note-e4',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Name this note.',
					messageKey: 'content_stmt_name_this_note_bbea9810'
				},
				expectedAnswer: {
					type: 'note',
					value: {
						name: 'E',
						accidental: 0
					}
				},
				representations: ['staff', 'keyboard', 'grid', 'solfege'],
				hint: {
					text: 'On the treble staff, the bottom line is E.',
					messageKey: 'content_hint_on_the_treble_staff_the_bottom_line_is_e_c613d0fc'
				},
				parameters: {
					kind: 'note',
					allowAccidentals: false,
					promptNotes: ['E4']
				}
			},
			{
				id: 'note-fsharp4',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Name this altered note.',
					messageKey: 'content_stmt_name_this_altered_note_e8700491'
				},
				expectedAnswer: {
					type: 'note',
					value: {
						name: 'F',
						accidental: 1
					}
				},
				representations: ['staff', 'keyboard', 'grid', 'solfege'],
				hint: {
					text: 'The sharp sign raises F by one semitone.',
					messageKey: 'content_hint_the_sharp_sign_raises_f_by_one_semitone_3c12a833'
				},
				parameters: {
					kind: 'note',
					allowAccidentals: true,
					allowNatural: true,
					accidentalDisplay: 'full',
					promptNotes: ['F#4']
				}
			},
			{
				id: 'note-bflat4',
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Name this altered note.',
					messageKey: 'content_stmt_name_this_altered_note_e8700491'
				},
				expectedAnswer: {
					type: 'note',
					value: {
						name: 'B',
						accidental: -1
					}
				},
				representations: ['staff', 'keyboard', 'grid', 'solfege'],
				hint: {
					text: 'The flat sign lowers B by one semitone.',
					messageKey: 'content_hint_the_flat_sign_lowers_b_by_one_semitone_8cecb496'
				},
				parameters: {
					kind: 'note',
					allowAccidentals: true,
					allowNatural: true,
					accidentalDisplay: 'symbols',
					promptNotes: ['Bb4']
				}
			}
		]
	}
} satisfies TopicContentModule;
