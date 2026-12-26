import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'chords',
	parentId: 'chords-section',
	title: 'Chords',
	titleKey: 'activity_tutorial_chords',
	draft: true,
	activity: {
		id: 'tutorial-chords',
		titleKey: 'activity_tutorial_chords',
		descriptionKey: 'tutorial_chords_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false
	},
	steps: [
		{
			id: 'chords-step-1',
			body: {
				text: 'A chord is a set of notes that sound together. A triad stacks two thirds on top of a root, for example C, E and G for C major, or A, C and E for A minor. Listen to both and notice the different colour.',
				messageKey: 'tutorial_chords_step_1_text'
			},
			blocks: [
				{
					kind: 'chord',
					symbol: 'C'
				},
				{
					kind: 'chord',
					symbol: 'Am'
				}
			],
			representations: ['keyboard', 'staff', 'degrees', 'audio'],
			checkpoint: {
				question: {
					id: 'chords-step-1-checkpoint',
					topicId: 'chords',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Which notes make up a C major triad?',
						payload: {
							options: [
								{
									id: 'c-e-g',
									text: 'C, E, G',
									messageKey: 'content_opt_c_e_g_ad2b4bf8'
								},
								{
									id: 'c-eb-g',
									text: 'C, E♭, G',
									messageKey: 'content_opt_c_e_g_fa7f2f6b'
								},
								{
									id: 'c-e-gb',
									text: 'C, E, G♭',
									messageKey: 'content_opt_c_e_g_869a6b2b'
								}
							]
						},
						messageKey: 'content_stmt_which_notes_make_up_a_c_major_triad_a779f28a'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'c-e-g'
					},
					representations: ['keyboard', 'staff', 'degrees', 'audio'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'c-e-g',
								text: 'C, E, G',
								messageKey: 'content_opt_c_e_g_ad2b4bf8'
							},
							{
								id: 'c-eb-g',
								text: 'C, E♭, G',
								messageKey: 'content_opt_c_e_g_fa7f2f6b'
							},
							{
								id: 'c-e-gb',
								text: 'C, E, G♭',
								messageKey: 'content_opt_c_e_g_869a6b2b'
							}
						]
					}
				}
			}
		},
		{
			id: 'chords-step-2',
			body: {
				text: 'Triads come in four qualities. Major and minor are the most common; diminished has a narrow fifth and augmented a wide fifth. Compare B diminished (B, D, F) with F augmented (F, A, C♯), and keep the spelling of every note.',
				messageKey: 'tutorial_chords_step_2_text'
			},
			blocks: [
				{
					kind: 'chord',
					symbol: 'Bdim'
				},
				{
					kind: 'chord',
					symbol: 'Faug'
				}
			],
			representations: ['keyboard', 'staff', 'degrees', 'audio'],
			checkpoint: {
				question: {
					id: 'chords-step-2-checkpoint',
					topicId: 'chords',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Which interval separates the root and the fifth of a diminished triad?',
						payload: {
							options: [
								{
									id: 'diminished-fifth',
									text: 'A diminished fifth',
									messageKey: 'content_opt_a_diminished_fifth_39704624'
								},
								{
									id: 'perfect-fifth',
									text: 'A perfect fifth',
									messageKey: 'content_opt_a_perfect_fifth_62ab25cd'
								},
								{
									id: 'augmented-fifth',
									text: 'An augmented fifth',
									messageKey: 'content_opt_an_augmented_fifth_67935a0b'
								}
							]
						},
						messageKey: 'content_stmt_which_interval_separates_the_root_and_th_7f2c2c09'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'diminished-fifth'
					},
					representations: ['keyboard', 'staff', 'degrees', 'audio'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'diminished-fifth',
								text: 'A diminished fifth',
								messageKey: 'content_opt_a_diminished_fifth_39704624'
							},
							{
								id: 'perfect-fifth',
								text: 'A perfect fifth',
								messageKey: 'content_opt_a_perfect_fifth_62ab25cd'
							},
							{
								id: 'augmented-fifth',
								text: 'An augmented fifth',
								messageKey: 'content_opt_an_augmented_fifth_67935a0b'
							}
						]
					}
				}
			}
		},
		{
			id: 'chords-step-3',
			body: {
				text: 'Add a seventh on top of a triad and you get a seventh chord. The main four are major seventh, dominant seventh, minor seventh and half-diminished seventh. Listen to C major seventh, G dominant seventh and D minor seventh.',
				messageKey: 'tutorial_chords_step_3_text'
			},
			blocks: [
				{
					kind: 'chord',
					symbol: 'Cmaj7'
				},
				{
					kind: 'chord',
					symbol: 'G7'
				},
				{
					kind: 'chord',
					symbol: 'Dm7'
				}
			],
			representations: ['keyboard', 'staff', 'degrees', 'audio'],
			checkpoint: {
				question: {
					id: 'chords-step-3-checkpoint',
					topicId: 'chords',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'Which chord symbol names a dominant seventh chord?',
						payload: {
							options: [
								{
									id: 'g7',
									text: 'G7',
									messageKey: 'content_opt_g7_cde5d983'
								},
								{
									id: 'gmaj7',
									text: 'Gmaj7',
									messageKey: 'content_opt_gmaj7_72c38d84'
								},
								{
									id: 'gm7',
									text: 'Gm7',
									messageKey: 'content_opt_gm7_42abddec'
								}
							]
						},
						messageKey: 'content_stmt_which_chord_symbol_names_a_dominant_seve_8f287aac'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'g7'
					},
					representations: ['keyboard', 'staff', 'degrees', 'audio'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'g7',
								text: 'G7',
								messageKey: 'content_opt_g7_cde5d983'
							},
							{
								id: 'gmaj7',
								text: 'Gmaj7',
								messageKey: 'content_opt_gmaj7_72c38d84'
							},
							{
								id: 'gm7',
								text: 'Gm7',
								messageKey: 'content_opt_gm7_42abddec'
							}
						]
					}
				}
			}
		},
		{
			id: 'chords-step-4',
			body: {
				text: 'An inversion moves the lowest note up an octave while keeping the same chord. C major in first inversion has E in the bass and is written C/E; in second inversion G is in the bass and it is written C/G. Flip through the inversions and listen to how the bass changes.',
				messageKey: 'tutorial_chords_step_4_text'
			},
			blocks: [
				{
					kind: 'chord',
					symbol: 'C/E'
				},
				{
					kind: 'chord',
					symbol: 'C/G'
				}
			],
			representations: ['keyboard', 'staff', 'degrees', 'audio'],
			checkpoint: {
				question: {
					id: 'chords-step-4-checkpoint',
					topicId: 'chords',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						text: 'In the first inversion of a C major triad, which note is in the bass?',
						payload: {
							options: [
								{
									id: 'e',
									text: 'E',
									messageKey: 'content_opt_e_e0184ade'
								},
								{
									id: 'g',
									text: 'G',
									messageKey: 'content_opt_g_a36a6718'
								},
								{
									id: 'c',
									text: 'C',
									messageKey: 'content_opt_c_32096c2e'
								}
							]
						},
						messageKey: 'content_stmt_in_the_first_inversion_of_a_c_major_tria_5bdbdc2c'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'e'
					},
					representations: ['keyboard', 'staff', 'degrees', 'audio'],
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'e',
								text: 'E',
								messageKey: 'content_opt_e_e0184ade'
							},
							{
								id: 'g',
								text: 'G',
								messageKey: 'content_opt_g_a36a6718'
							},
							{
								id: 'c',
								text: 'C',
								messageKey: 'content_opt_c_32096c2e'
							}
						]
					}
				}
			}
		}
	],
	quiz: {
		length: 30,
		difficulty: 'medium',
		kind: 'draft',
		questions: [
			{
				id: 'chord-c-major',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify this chord.',
					messageKey: 'content_stmt_identify_this_chord_926fbb13'
				},
				expectedAnswer: {
					type: 'chord',
					value: {
						root: 'C',
						quality: 'major'
					}
				},
				representations: ['keyboard', 'staff', 'degrees'],
				hint: {
					text: 'The notes are spaced in major then minor thirds.',
					messageKey: 'content_hint_the_notes_are_spaced_in_major_then_minor_150394cb'
				},
				parameters: {
					kind: 'chord',
					allowAccidentals: true,
					allowNatural: true,
					accidentalDisplay: 'symbols',
					promptNotes: ['C4', 'E4', 'G4'],
					qualities: ['major', 'minor', 'diminished', 'augmented']
				}
			},
			{
				id: 'chord-bb-major',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify this chord.',
					messageKey: 'content_stmt_identify_this_chord_926fbb13'
				},
				expectedAnswer: {
					type: 'chord',
					value: {
						root: 'Bb',
						quality: 'major'
					}
				},
				representations: ['keyboard', 'staff', 'degrees'],
				hint: {
					text: 'The lowest note is a lowered B.',
					messageKey: 'content_hint_the_lowest_note_is_a_lowered_b_fcffd9ef'
				},
				parameters: {
					kind: 'chord',
					allowAccidentals: true,
					allowNatural: true,
					accidentalDisplay: 'symbols',
					promptNotes: ['Bb4', 'D5', 'F5'],
					qualities: ['major', 'minor', 'diminished', 'augmented']
				}
			},
			{
				id: 'chords-q1',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which notes make up a C major triad?',
					payload: {
						options: [
							{
								id: 'c-e-g',
								text: 'C, E, G',
								messageKey: 'content_opt_c_e_g_ad2b4bf8'
							},
							{
								id: 'c-eb-g',
								text: 'C, E♭, G',
								messageKey: 'content_opt_c_e_g_fa7f2f6b'
							},
							{
								id: 'c-e-gb',
								text: 'C, E, G♭',
								messageKey: 'content_opt_c_e_g_869a6b2b'
							}
						]
					},
					messageKey: 'content_stmt_which_notes_make_up_a_c_major_triad_a779f28a'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'c-e-g'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'c-e-g',
							text: 'C, E, G',
							messageKey: 'content_opt_c_e_g_ad2b4bf8'
						},
						{
							id: 'c-eb-g',
							text: 'C, E♭, G',
							messageKey: 'content_opt_c_e_g_fa7f2f6b'
						},
						{
							id: 'c-e-gb',
							text: 'C, E, G♭',
							messageKey: 'content_opt_c_e_g_869a6b2b'
						}
					]
				}
			},
			{
				id: 'chords-q2',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which interval separates the root and the fifth of a diminished triad?',
					payload: {
						options: [
							{
								id: 'diminished-fifth',
								text: 'A diminished fifth',
								messageKey: 'content_opt_a_diminished_fifth_39704624'
							},
							{
								id: 'perfect-fifth',
								text: 'A perfect fifth',
								messageKey: 'content_opt_a_perfect_fifth_62ab25cd'
							},
							{
								id: 'augmented-fifth',
								text: 'An augmented fifth',
								messageKey: 'content_opt_an_augmented_fifth_67935a0b'
							}
						]
					},
					messageKey: 'content_stmt_which_interval_separates_the_root_and_th_7f2c2c09'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'diminished-fifth'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'diminished-fifth',
							text: 'A diminished fifth',
							messageKey: 'content_opt_a_diminished_fifth_39704624'
						},
						{
							id: 'perfect-fifth',
							text: 'A perfect fifth',
							messageKey: 'content_opt_a_perfect_fifth_62ab25cd'
						},
						{
							id: 'augmented-fifth',
							text: 'An augmented fifth',
							messageKey: 'content_opt_an_augmented_fifth_67935a0b'
						}
					]
				}
			},
			{
				id: 'chords-q3',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Which chord symbol names a dominant seventh chord?',
					payload: {
						options: [
							{
								id: 'g7',
								text: 'G7',
								messageKey: 'content_opt_g7_cde5d983'
							},
							{
								id: 'gmaj7',
								text: 'Gmaj7',
								messageKey: 'content_opt_gmaj7_72c38d84'
							},
							{
								id: 'gm7',
								text: 'Gm7',
								messageKey: 'content_opt_gm7_42abddec'
							}
						]
					},
					messageKey: 'content_stmt_which_chord_symbol_names_a_dominant_seve_8f287aac'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'g7'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'g7',
							text: 'G7',
							messageKey: 'content_opt_g7_cde5d983'
						},
						{
							id: 'gmaj7',
							text: 'Gmaj7',
							messageKey: 'content_opt_gmaj7_72c38d84'
						},
						{
							id: 'gm7',
							text: 'Gm7',
							messageKey: 'content_opt_gm7_42abddec'
						}
					]
				}
			},
			{
				id: 'chords-q4',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'In the first inversion of a C major triad, which note is in the bass?',
					payload: {
						options: [
							{
								id: 'e',
								text: 'E',
								messageKey: 'content_opt_e_e0184ade'
							},
							{
								id: 'g',
								text: 'G',
								messageKey: 'content_opt_g_a36a6718'
							},
							{
								id: 'c',
								text: 'C',
								messageKey: 'content_opt_c_32096c2e'
							}
						]
					},
					messageKey: 'content_stmt_in_the_first_inversion_of_a_c_major_tria_5bdbdc2c'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'e'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'e',
							text: 'E',
							messageKey: 'content_opt_e_e0184ade'
						},
						{
							id: 'g',
							text: 'G',
							messageKey: 'content_opt_g_a36a6718'
						},
						{
							id: 'c',
							text: 'C',
							messageKey: 'content_opt_c_32096c2e'
						}
					]
				}
			},
			{
				id: 'chords-identify-1-Eb/augmented/1',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify this chord: Ebaug',
					payload: {
						kind: 'identify-chord',
						chord: {
							root: 'Eb',
							rootSpelling: 'E♭',
							rootOctave: 4,
							type: 'augmented',
							family: 'triad',
							symbol: 'Ebaug',
							inversion: 1,
							notes: [
								{
									id: 'Eb4',
									name: 'Eb',
									spelling: 'E♭',
									letter: 'E',
									accidental: -1,
									octave: 4,
									midi: 63,
									pitchClass: 3,
									frequencyHz: 311.1269837220809,
									chordDegree: 1
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 3
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								}
							],
							inversionNotes: [
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 3
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								},
								{
									id: 'Eb5',
									name: 'Eb',
									spelling: 'E♭',
									letter: 'E',
									accidental: -1,
									octave: 5,
									midi: 75,
									pitchClass: 3,
									frequencyHz: 622.2539674441618,
									chordDegree: 1
								}
							],
							bassNoteId: 'G4'
						},
						options: [
							{
								id: 'Bb|augmented|1',
								text: 'B♭ augmented, first inversion',
								messageKey: 'content_opt_b_augmented_first_inversion_443eda60'
							},
							{
								id: 'Eb|augmented|2',
								text: 'E♭ augmented, second inversion',
								messageKey: 'content_opt_e_augmented_second_inversion_e0a4ee18'
							},
							{
								id: 'F#|augmented|1',
								text: 'F♯ augmented, first inversion',
								messageKey: 'content_opt_f_augmented_first_inversion_d82f56b0'
							},
							{
								id: 'Eb|augmented|1',
								text: 'E♭ augmented, first inversion',
								messageKey: 'content_opt_e_augmented_first_inversion_e2390f6c'
							}
						]
					},
					messageKey: 'content_stmt_identify_this_chord_ebaug_b99f71c4'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'Eb|augmented|1'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'Eb',
					type: 'augmented',
					inversion: 1,
					symbol: 'Ebaug',
					kind: 'choice',
					options: [
						{
							id: 'Bb|augmented|1',
							text: 'B♭ augmented, first inversion',
							messageKey: 'content_opt_b_augmented_first_inversion_443eda60'
						},
						{
							id: 'Eb|augmented|2',
							text: 'E♭ augmented, second inversion',
							messageKey: 'content_opt_e_augmented_second_inversion_e0a4ee18'
						},
						{
							id: 'F#|augmented|1',
							text: 'F♯ augmented, first inversion',
							messageKey: 'content_opt_f_augmented_first_inversion_d82f56b0'
						},
						{
							id: 'Eb|augmented|1',
							text: 'E♭ augmented, first inversion',
							messageKey: 'content_opt_e_augmented_first_inversion_e2390f6c'
						}
					]
				}
			},
			{
				id: 'chords-identify-1-E/minor/2',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify this chord: Em',
					payload: {
						kind: 'identify-chord',
						chord: {
							root: 'E',
							rootSpelling: 'E',
							rootOctave: 4,
							type: 'minor',
							family: 'triad',
							symbol: 'Em',
							inversion: 2,
							notes: [
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 1
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 3
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								}
							],
							inversionNotes: [
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								},
								{
									id: 'E5',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 5,
									midi: 76,
									pitchClass: 4,
									frequencyHz: 659.2551138257398,
									chordDegree: 1
								},
								{
									id: 'G5',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 5,
									midi: 79,
									pitchClass: 7,
									frequencyHz: 783.9908719634985,
									chordDegree: 3
								}
							],
							bassNoteId: 'B4'
						},
						options: [
							{
								id: 'Eb|minor|2',
								text: 'E♭ minor, second inversion',
								messageKey: 'content_opt_e_minor_second_inversion_cbb6a079'
							},
							{
								id: 'F#|minor|2',
								text: 'F♯ minor, second inversion',
								messageKey: 'content_opt_f_minor_second_inversion_b7a6f960'
							},
							{
								id: 'E|minor|2',
								text: 'E minor, second inversion',
								messageKey: 'content_opt_e_minor_second_inversion_cf0dd64f'
							},
							{
								id: 'E|minor|1',
								text: 'E minor, first inversion',
								messageKey: 'content_opt_e_minor_first_inversion_185325a7'
							}
						]
					},
					messageKey: 'content_stmt_identify_this_chord_em_624f2d8e'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'E|minor|2'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'E',
					type: 'minor',
					inversion: 2,
					symbol: 'Em',
					kind: 'choice',
					options: [
						{
							id: 'Eb|minor|2',
							text: 'E♭ minor, second inversion',
							messageKey: 'content_opt_e_minor_second_inversion_cbb6a079'
						},
						{
							id: 'F#|minor|2',
							text: 'F♯ minor, second inversion',
							messageKey: 'content_opt_f_minor_second_inversion_b7a6f960'
						},
						{
							id: 'E|minor|2',
							text: 'E minor, second inversion',
							messageKey: 'content_opt_e_minor_second_inversion_cf0dd64f'
						},
						{
							id: 'E|minor|1',
							text: 'E minor, first inversion',
							messageKey: 'content_opt_e_minor_first_inversion_185325a7'
						}
					]
				}
			},
			{
				id: 'chords-identify-1-C/major/0',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify this chord: C',
					payload: {
						kind: 'identify-chord',
						chord: {
							root: 'C',
							rootSpelling: 'C',
							rootOctave: 4,
							type: 'major',
							family: 'triad',
							symbol: 'C',
							inversion: 0,
							notes: [
								{
									id: 'C4',
									name: 'C',
									spelling: 'C',
									letter: 'C',
									accidental: 0,
									octave: 4,
									midi: 60,
									pitchClass: 0,
									frequencyHz: 261.6255653005986,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								}
							],
							inversionNotes: [
								{
									id: 'C4',
									name: 'C',
									spelling: 'C',
									letter: 'C',
									accidental: 0,
									octave: 4,
									midi: 60,
									pitchClass: 0,
									frequencyHz: 261.6255653005986,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								}
							],
							bassNoteId: 'C4'
						},
						options: [
							{
								id: 'C|major|0',
								text: 'C major, root position',
								messageKey: 'content_opt_c_major_root_position_8e82179b'
							},
							{
								id: 'C|augmented|0',
								text: 'C augmented, root position',
								messageKey: 'content_opt_c_augmented_root_position_c5d597ce'
							},
							{
								id: 'B|major|0',
								text: 'B major, root position',
								messageKey: 'content_opt_b_major_root_position_cc8fbb4f'
							},
							{
								id: 'C|diminished|0',
								text: 'C diminished, root position',
								messageKey: 'content_opt_c_diminished_root_position_6bcf4c78'
							}
						]
					},
					messageKey: 'content_stmt_identify_this_chord_c_1b0eaedc'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'C|major|0'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'C',
					type: 'major',
					inversion: 0,
					symbol: 'C',
					kind: 'choice',
					options: [
						{
							id: 'C|major|0',
							text: 'C major, root position',
							messageKey: 'content_opt_c_major_root_position_8e82179b'
						},
						{
							id: 'C|augmented|0',
							text: 'C augmented, root position',
							messageKey: 'content_opt_c_augmented_root_position_c5d597ce'
						},
						{
							id: 'B|major|0',
							text: 'B major, root position',
							messageKey: 'content_opt_b_major_root_position_cc8fbb4f'
						},
						{
							id: 'C|diminished|0',
							text: 'C diminished, root position',
							messageKey: 'content_opt_c_diminished_root_position_6bcf4c78'
						}
					]
				}
			},
			{
				id: 'chords-identify-1-C#/diminished/1',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify this chord: C#dim',
					payload: {
						kind: 'identify-chord',
						chord: {
							root: 'C#',
							rootSpelling: 'C♯',
							rootOctave: 4,
							type: 'diminished',
							family: 'triad',
							symbol: 'C#dim',
							inversion: 1,
							notes: [
								{
									id: 'C#4',
									name: 'C#',
									spelling: 'C♯',
									letter: 'C',
									accidental: 1,
									octave: 4,
									midi: 61,
									pitchClass: 1,
									frequencyHz: 277.1826309768721,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								}
							],
							inversionNotes: [
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								},
								{
									id: 'C#5',
									name: 'C#',
									spelling: 'C♯',
									letter: 'C',
									accidental: 1,
									octave: 5,
									midi: 73,
									pitchClass: 1,
									frequencyHz: 554.3652619537442,
									chordDegree: 1
								}
							],
							bassNoteId: 'E4'
						},
						options: [
							{
								id: 'Eb|diminished|1',
								text: 'E♭ diminished, first inversion',
								messageKey: 'content_opt_e_diminished_first_inversion_914d0023'
							},
							{
								id: 'F#|diminished|1',
								text: 'F♯ diminished, first inversion',
								messageKey: 'content_opt_f_diminished_first_inversion_e29ca159'
							},
							{
								id: 'C#|diminished|1',
								text: 'C♯ diminished, first inversion',
								messageKey: 'content_opt_c_diminished_first_inversion_67fc20ee'
							},
							{
								id: 'C#|major|1',
								text: 'C♯ major, first inversion',
								messageKey: 'content_opt_c_major_first_inversion_a0e4e2d9'
							}
						]
					},
					messageKey: 'content_stmt_identify_this_chord_c_dim_15bfa207'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'C#|diminished|1'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'C#',
					type: 'diminished',
					inversion: 1,
					symbol: 'C#dim',
					kind: 'choice',
					options: [
						{
							id: 'Eb|diminished|1',
							text: 'E♭ diminished, first inversion',
							messageKey: 'content_opt_e_diminished_first_inversion_914d0023'
						},
						{
							id: 'F#|diminished|1',
							text: 'F♯ diminished, first inversion',
							messageKey: 'content_opt_f_diminished_first_inversion_e29ca159'
						},
						{
							id: 'C#|diminished|1',
							text: 'C♯ diminished, first inversion',
							messageKey: 'content_opt_c_diminished_first_inversion_67fc20ee'
						},
						{
							id: 'C#|major|1',
							text: 'C♯ major, first inversion',
							messageKey: 'content_opt_c_major_first_inversion_a0e4e2d9'
						}
					]
				}
			},
			{
				id: 'chords-identify-2-Eb/half-diminished7/1',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify this chord: Ebm7b5',
					payload: {
						kind: 'identify-chord',
						chord: {
							root: 'Eb',
							rootSpelling: 'E♭',
							rootOctave: 4,
							type: 'half-diminished7',
							family: 'seventh',
							symbol: 'Ebm7b5',
							inversion: 1,
							notes: [
								{
									id: 'Eb4',
									name: 'Eb',
									spelling: 'E♭',
									letter: 'E',
									accidental: -1,
									octave: 4,
									midi: 63,
									pitchClass: 3,
									frequencyHz: 311.1269837220809,
									chordDegree: 1
								},
								{
									id: 'Gb4',
									name: 'Gb',
									spelling: 'G♭',
									letter: 'G',
									accidental: -1,
									octave: 4,
									midi: 66,
									pitchClass: 6,
									frequencyHz: 369.9944227116344,
									chordDegree: 3
								},
								{
									id: 'Bbb4',
									name: 'Bbb',
									spelling: 'B♭♭',
									letter: 'B',
									accidental: -2,
									octave: 4,
									midi: 69,
									pitchClass: 9,
									frequencyHz: 440,
									chordDegree: 5
								},
								{
									id: 'Db5',
									name: 'Db',
									spelling: 'D♭',
									letter: 'D',
									accidental: -1,
									octave: 5,
									midi: 73,
									pitchClass: 1,
									frequencyHz: 554.3652619537442,
									chordDegree: 7
								}
							],
							inversionNotes: [
								{
									id: 'Gb4',
									name: 'Gb',
									spelling: 'G♭',
									letter: 'G',
									accidental: -1,
									octave: 4,
									midi: 66,
									pitchClass: 6,
									frequencyHz: 369.9944227116344,
									chordDegree: 3
								},
								{
									id: 'Bbb4',
									name: 'Bbb',
									spelling: 'B♭♭',
									letter: 'B',
									accidental: -2,
									octave: 4,
									midi: 69,
									pitchClass: 9,
									frequencyHz: 440,
									chordDegree: 5
								},
								{
									id: 'Db5',
									name: 'Db',
									spelling: 'D♭',
									letter: 'D',
									accidental: -1,
									octave: 5,
									midi: 73,
									pitchClass: 1,
									frequencyHz: 554.3652619537442,
									chordDegree: 7
								},
								{
									id: 'Eb5',
									name: 'Eb',
									spelling: 'E♭',
									letter: 'E',
									accidental: -1,
									octave: 5,
									midi: 75,
									pitchClass: 3,
									frequencyHz: 622.2539674441618,
									chordDegree: 1
								}
							],
							bassNoteId: 'Gb4'
						},
						options: [
							{
								id: 'Eb|half-diminished7|1',
								text: 'E♭ half-diminished 7, first inversion',
								messageKey: 'content_opt_e_half_diminished_7_first_inversion_3a8ac07a'
							},
							{
								id: 'Eb|half-diminished7|0',
								text: 'E♭ half-diminished 7, root position',
								messageKey: 'content_opt_e_half_diminished_7_root_position_f442ba89'
							},
							{
								id: 'Eb|half-diminished7|2',
								text: 'E♭ half-diminished 7, second inversion',
								messageKey: 'content_opt_e_half_diminished_7_second_inversion_0a418cc0'
							},
							{
								id: 'Ab|half-diminished7|1',
								text: 'A♭ half-diminished 7, first inversion',
								messageKey: 'content_opt_a_half_diminished_7_first_inversion_dc0593e2'
							}
						]
					},
					messageKey: 'content_stmt_identify_this_chord_ebm7b5_7ed88f85'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'Eb|half-diminished7|1'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'Eb',
					type: 'half-diminished7',
					inversion: 1,
					symbol: 'Ebm7b5',
					kind: 'choice',
					options: [
						{
							id: 'Eb|half-diminished7|1',
							text: 'E♭ half-diminished 7, first inversion',
							messageKey: 'content_opt_e_half_diminished_7_first_inversion_3a8ac07a'
						},
						{
							id: 'Eb|half-diminished7|0',
							text: 'E♭ half-diminished 7, root position',
							messageKey: 'content_opt_e_half_diminished_7_root_position_f442ba89'
						},
						{
							id: 'Eb|half-diminished7|2',
							text: 'E♭ half-diminished 7, second inversion',
							messageKey: 'content_opt_e_half_diminished_7_second_inversion_0a418cc0'
						},
						{
							id: 'Ab|half-diminished7|1',
							text: 'A♭ half-diminished 7, first inversion',
							messageKey: 'content_opt_a_half_diminished_7_first_inversion_dc0593e2'
						}
					]
				}
			},
			{
				id: 'chords-identify-2-E/dominant7/2',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify this chord: E7',
					payload: {
						kind: 'identify-chord',
						chord: {
							root: 'E',
							rootSpelling: 'E',
							rootOctave: 4,
							type: 'dominant7',
							family: 'seventh',
							symbol: 'E7',
							inversion: 2,
							notes: [
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 1
								},
								{
									id: 'G#4',
									name: 'G#',
									spelling: 'G♯',
									letter: 'G',
									accidental: 1,
									octave: 4,
									midi: 68,
									pitchClass: 8,
									frequencyHz: 415.3046975799451,
									chordDegree: 3
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								},
								{
									id: 'D5',
									name: 'D',
									spelling: 'D',
									letter: 'D',
									accidental: 0,
									octave: 5,
									midi: 74,
									pitchClass: 2,
									frequencyHz: 587.3295358348151,
									chordDegree: 7
								}
							],
							inversionNotes: [
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								},
								{
									id: 'D5',
									name: 'D',
									spelling: 'D',
									letter: 'D',
									accidental: 0,
									octave: 5,
									midi: 74,
									pitchClass: 2,
									frequencyHz: 587.3295358348151,
									chordDegree: 7
								},
								{
									id: 'E5',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 5,
									midi: 76,
									pitchClass: 4,
									frequencyHz: 659.2551138257398,
									chordDegree: 1
								},
								{
									id: 'G#5',
									name: 'G#',
									spelling: 'G♯',
									letter: 'G',
									accidental: 1,
									octave: 5,
									midi: 80,
									pitchClass: 8,
									frequencyHz: 830.6093951598903,
									chordDegree: 3
								}
							],
							bassNoteId: 'B4'
						},
						options: [
							{
								id: 'F#|dominant7|2',
								text: 'F♯ dominant 7, second inversion',
								messageKey: 'content_opt_f_dominant_7_second_inversion_8cb40bbd'
							},
							{
								id: 'E|dominant7|2',
								text: 'E dominant 7, second inversion',
								messageKey: 'content_opt_e_dominant_7_second_inversion_03278470'
							},
							{
								id: 'A|dominant7|2',
								text: 'A dominant 7, second inversion',
								messageKey: 'content_opt_a_dominant_7_second_inversion_e31ce2a6'
							},
							{
								id: 'Eb|dominant7|2',
								text: 'E♭ dominant 7, second inversion',
								messageKey: 'content_opt_e_dominant_7_second_inversion_3d4ffc2a'
							}
						]
					},
					messageKey: 'content_stmt_identify_this_chord_e7_c5868f39'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'E|dominant7|2'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'E',
					type: 'dominant7',
					inversion: 2,
					symbol: 'E7',
					kind: 'choice',
					options: [
						{
							id: 'F#|dominant7|2',
							text: 'F♯ dominant 7, second inversion',
							messageKey: 'content_opt_f_dominant_7_second_inversion_8cb40bbd'
						},
						{
							id: 'E|dominant7|2',
							text: 'E dominant 7, second inversion',
							messageKey: 'content_opt_e_dominant_7_second_inversion_03278470'
						},
						{
							id: 'A|dominant7|2',
							text: 'A dominant 7, second inversion',
							messageKey: 'content_opt_a_dominant_7_second_inversion_e31ce2a6'
						},
						{
							id: 'Eb|dominant7|2',
							text: 'E♭ dominant 7, second inversion',
							messageKey: 'content_opt_e_dominant_7_second_inversion_3d4ffc2a'
						}
					]
				}
			},
			{
				id: 'chords-identify-2-C/major7/3',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify this chord: Cmaj7',
					payload: {
						kind: 'identify-chord',
						chord: {
							root: 'C',
							rootSpelling: 'C',
							rootOctave: 4,
							type: 'major7',
							family: 'seventh',
							symbol: 'Cmaj7',
							inversion: 3,
							notes: [
								{
									id: 'C4',
									name: 'C',
									spelling: 'C',
									letter: 'C',
									accidental: 0,
									octave: 4,
									midi: 60,
									pitchClass: 0,
									frequencyHz: 261.6255653005986,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 7
								}
							],
							inversionNotes: [
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 7
								},
								{
									id: 'C5',
									name: 'C',
									spelling: 'C',
									letter: 'C',
									accidental: 0,
									octave: 5,
									midi: 72,
									pitchClass: 0,
									frequencyHz: 523.2511306011972,
									chordDegree: 1
								},
								{
									id: 'E5',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 5,
									midi: 76,
									pitchClass: 4,
									frequencyHz: 659.2551138257398,
									chordDegree: 3
								},
								{
									id: 'G5',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 5,
									midi: 79,
									pitchClass: 7,
									frequencyHz: 783.9908719634985,
									chordDegree: 5
								}
							],
							bassNoteId: 'B4'
						},
						options: [
							{
								id: 'C|major7|0',
								text: 'C major 7, root position',
								messageKey: 'content_opt_c_major_7_root_position_29da2e56'
							},
							{
								id: 'C|major7|3',
								text: 'C major 7, third inversion',
								messageKey: 'content_opt_c_major_7_third_inversion_b8fea4c5'
							},
							{
								id: 'D|major7|3',
								text: 'D major 7, third inversion',
								messageKey: 'content_opt_d_major_7_third_inversion_cef01974'
							},
							{
								id: 'F#|major7|3',
								text: 'F♯ major 7, third inversion',
								messageKey: 'content_opt_f_major_7_third_inversion_1ab646b7'
							}
						]
					},
					messageKey: 'content_stmt_identify_this_chord_cmaj7_90fd9ab5'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'C|major7|3'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'C',
					type: 'major7',
					inversion: 3,
					symbol: 'Cmaj7',
					kind: 'choice',
					options: [
						{
							id: 'C|major7|0',
							text: 'C major 7, root position',
							messageKey: 'content_opt_c_major_7_root_position_29da2e56'
						},
						{
							id: 'C|major7|3',
							text: 'C major 7, third inversion',
							messageKey: 'content_opt_c_major_7_third_inversion_b8fea4c5'
						},
						{
							id: 'D|major7|3',
							text: 'D major 7, third inversion',
							messageKey: 'content_opt_d_major_7_third_inversion_cef01974'
						},
						{
							id: 'F#|major7|3',
							text: 'F♯ major 7, third inversion',
							messageKey: 'content_opt_f_major_7_third_inversion_1ab646b7'
						}
					]
				}
			},
			{
				id: 'chords-identify-2-C#/minor7/0',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					text: 'Identify this chord: C#m7',
					payload: {
						kind: 'identify-chord',
						chord: {
							root: 'C#',
							rootSpelling: 'C♯',
							rootOctave: 4,
							type: 'minor7',
							family: 'seventh',
							symbol: 'C#m7',
							inversion: 0,
							notes: [
								{
									id: 'C#4',
									name: 'C#',
									spelling: 'C♯',
									letter: 'C',
									accidental: 1,
									octave: 4,
									midi: 61,
									pitchClass: 1,
									frequencyHz: 277.1826309768721,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G#4',
									name: 'G#',
									spelling: 'G♯',
									letter: 'G',
									accidental: 1,
									octave: 4,
									midi: 68,
									pitchClass: 8,
									frequencyHz: 415.3046975799451,
									chordDegree: 5
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 7
								}
							],
							inversionNotes: [
								{
									id: 'C#4',
									name: 'C#',
									spelling: 'C♯',
									letter: 'C',
									accidental: 1,
									octave: 4,
									midi: 61,
									pitchClass: 1,
									frequencyHz: 277.1826309768721,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G#4',
									name: 'G#',
									spelling: 'G♯',
									letter: 'G',
									accidental: 1,
									octave: 4,
									midi: 68,
									pitchClass: 8,
									frequencyHz: 415.3046975799451,
									chordDegree: 5
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 7
								}
							],
							bassNoteId: 'C#4'
						},
						options: [
							{
								id: 'F#|minor7|0',
								text: 'F♯ minor 7, root position',
								messageKey: 'content_opt_f_minor_7_root_position_51a6c050'
							},
							{
								id: 'A|minor7|0',
								text: 'A minor 7, root position',
								messageKey: 'content_opt_a_minor_7_root_position_544fb656'
							},
							{
								id: 'C#|minor7|0',
								text: 'C♯ minor 7, root position',
								messageKey: 'content_opt_c_minor_7_root_position_d24d9279'
							},
							{
								id: 'C#|minor7|2',
								text: 'C♯ minor 7, second inversion',
								messageKey: 'content_opt_c_minor_7_second_inversion_d5ac4d0f'
							}
						]
					},
					messageKey: 'content_stmt_identify_this_chord_c_m7_f4da0497'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'C#|minor7|0'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'C#',
					type: 'minor7',
					inversion: 0,
					symbol: 'C#m7',
					kind: 'choice',
					options: [
						{
							id: 'F#|minor7|0',
							text: 'F♯ minor 7, root position',
							messageKey: 'content_opt_f_minor_7_root_position_51a6c050'
						},
						{
							id: 'A|minor7|0',
							text: 'A minor 7, root position',
							messageKey: 'content_opt_a_minor_7_root_position_544fb656'
						},
						{
							id: 'C#|minor7|0',
							text: 'C♯ minor 7, root position',
							messageKey: 'content_opt_c_minor_7_root_position_d24d9279'
						},
						{
							id: 'C#|minor7|2',
							text: 'C♯ minor 7, second inversion',
							messageKey: 'content_opt_c_minor_7_second_inversion_d5ac4d0f'
						}
					]
				}
			},
			{
				id: 'chords-construct-1-Eb/augmented/1',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build E♭ augmented, first inversion.',
					payload: {
						kind: 'construct-chord',
						target: {
							root: 'Eb',
							rootSpelling: 'E♭',
							rootOctave: 4,
							type: 'augmented',
							family: 'triad',
							symbol: 'Ebaug',
							inversion: 1,
							notes: [
								{
									id: 'Eb4',
									name: 'Eb',
									spelling: 'E♭',
									letter: 'E',
									accidental: -1,
									octave: 4,
									midi: 63,
									pitchClass: 3,
									frequencyHz: 311.1269837220809,
									chordDegree: 1
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 3
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								}
							],
							inversionNotes: [
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 3
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								},
								{
									id: 'Eb5',
									name: 'Eb',
									spelling: 'E♭',
									letter: 'E',
									accidental: -1,
									octave: 5,
									midi: 75,
									pitchClass: 3,
									frequencyHz: 622.2539674441618,
									chordDegree: 1
								}
							],
							bassNoteId: 'G4'
						},
						choices: [
							{
								id: 'G4',
								name: 'G',
								spelling: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								midi: 67,
								pitchClass: 7,
								frequencyHz: 391.99543598174927,
								chordDegree: 3
							},
							{
								id: 'B#4',
								name: 'B#',
								spelling: 'B♯',
								letter: 'B',
								accidental: 1,
								octave: 4,
								midi: 72,
								pitchClass: 0,
								frequencyHz: 523.2511306011972,
								chordDegree: 5
							},
							{
								id: 'Bbb4',
								name: 'Bbb',
								spelling: 'B♭♭',
								letter: 'B',
								accidental: -2,
								octave: 4,
								midi: 69,
								pitchClass: 9,
								frequencyHz: 440,
								chordDegree: 5
							},
							{
								id: 'Eb5',
								name: 'Eb',
								spelling: 'E♭',
								letter: 'E',
								accidental: -1,
								octave: 5,
								midi: 75,
								pitchClass: 3,
								frequencyHz: 622.2539674441618,
								chordDegree: 1
							},
							{
								id: 'E5',
								name: 'E',
								spelling: 'E',
								letter: 'E',
								accidental: 0,
								octave: 5,
								midi: 76,
								pitchClass: 4,
								frequencyHz: 659.2551138257398,
								chordDegree: 1
							},
							{
								id: 'B4',
								name: 'B',
								spelling: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								midi: 71,
								pitchClass: 11,
								frequencyHz: 493.8833012561241,
								chordDegree: 5
							}
						]
					},
					messageKey: 'content_stmt_build_e_augmented_first_inversion_a570aba3'
				},
				expectedAnswer: {
					type: 'note-set',
					value: ['G4', 'B4', 'Eb5']
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'Eb',
					type: 'augmented',
					inversion: 1,
					symbol: 'Ebaug',
					kind: 'note-set',
					options: [
						{
							id: 'G4',
							text: 'G4',
							messageKey: 'content_opt_g4_57c24c56'
						},
						{
							id: 'B#4',
							text: 'B♯4',
							messageKey: 'content_opt_b_4_07ccccff'
						},
						{
							id: 'Bbb4',
							text: 'B♭♭4',
							messageKey: 'content_opt_b_4_93c5dc4f'
						},
						{
							id: 'Eb5',
							text: 'E♭5',
							messageKey: 'content_opt_e_5_802a5e9c'
						},
						{
							id: 'E5',
							text: 'E5',
							messageKey: 'content_opt_e5_9a86054e'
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
				id: 'chords-construct-1-E/minor/2',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build E minor, second inversion.',
					payload: {
						kind: 'construct-chord',
						target: {
							root: 'E',
							rootSpelling: 'E',
							rootOctave: 4,
							type: 'minor',
							family: 'triad',
							symbol: 'Em',
							inversion: 2,
							notes: [
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 1
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 3
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								}
							],
							inversionNotes: [
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								},
								{
									id: 'E5',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 5,
									midi: 76,
									pitchClass: 4,
									frequencyHz: 659.2551138257398,
									chordDegree: 1
								},
								{
									id: 'G5',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 5,
									midi: 79,
									pitchClass: 7,
									frequencyHz: 783.9908719634985,
									chordDegree: 3
								}
							],
							bassNoteId: 'B4'
						},
						choices: [
							{
								id: 'E5',
								name: 'E',
								spelling: 'E',
								letter: 'E',
								accidental: 0,
								octave: 5,
								midi: 76,
								pitchClass: 4,
								frequencyHz: 659.2551138257398,
								chordDegree: 1
							},
							{
								id: 'Eb5',
								name: 'Eb',
								spelling: 'E♭',
								letter: 'E',
								accidental: -1,
								octave: 5,
								midi: 75,
								pitchClass: 3,
								frequencyHz: 622.2539674441618,
								chordDegree: 1
							},
							{
								id: 'Bbb4',
								name: 'Bbb',
								spelling: 'B♭♭',
								letter: 'B',
								accidental: -2,
								octave: 4,
								midi: 69,
								pitchClass: 9,
								frequencyHz: 440,
								chordDegree: 5
							},
							{
								id: 'G5',
								name: 'G',
								spelling: 'G',
								letter: 'G',
								accidental: 0,
								octave: 5,
								midi: 79,
								pitchClass: 7,
								frequencyHz: 783.9908719634985,
								chordDegree: 3
							},
							{
								id: 'Gbb5',
								name: 'Gbb',
								spelling: 'G♭♭',
								letter: 'G',
								accidental: -2,
								octave: 5,
								midi: 77,
								pitchClass: 5,
								frequencyHz: 698.4564628660078,
								chordDegree: 3
							},
							{
								id: 'B4',
								name: 'B',
								spelling: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								midi: 71,
								pitchClass: 11,
								frequencyHz: 493.8833012561241,
								chordDegree: 5
							}
						]
					},
					messageKey: 'content_stmt_build_e_minor_second_inversion_c043cccb'
				},
				expectedAnswer: {
					type: 'note-set',
					value: ['B4', 'E5', 'G5']
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'E',
					type: 'minor',
					inversion: 2,
					symbol: 'Em',
					kind: 'note-set',
					options: [
						{
							id: 'E5',
							text: 'E5',
							messageKey: 'content_opt_e5_9a86054e'
						},
						{
							id: 'Eb5',
							text: 'E♭5',
							messageKey: 'content_opt_e_5_802a5e9c'
						},
						{
							id: 'Bbb4',
							text: 'B♭♭4',
							messageKey: 'content_opt_b_4_93c5dc4f'
						},
						{
							id: 'G5',
							text: 'G5',
							messageKey: 'content_opt_g5_75cc572d'
						},
						{
							id: 'Gbb5',
							text: 'G♭♭5',
							messageKey: 'content_opt_g_5_a8afa132'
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
				id: 'chords-construct-1-C/major/0',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build C major, root position.',
					payload: {
						kind: 'construct-chord',
						target: {
							root: 'C',
							rootSpelling: 'C',
							rootOctave: 4,
							type: 'major',
							family: 'triad',
							symbol: 'C',
							inversion: 0,
							notes: [
								{
									id: 'C4',
									name: 'C',
									spelling: 'C',
									letter: 'C',
									accidental: 0,
									octave: 4,
									midi: 60,
									pitchClass: 0,
									frequencyHz: 261.6255653005986,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								}
							],
							inversionNotes: [
								{
									id: 'C4',
									name: 'C',
									spelling: 'C',
									letter: 'C',
									accidental: 0,
									octave: 4,
									midi: 60,
									pitchClass: 0,
									frequencyHz: 261.6255653005986,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								}
							],
							bassNoteId: 'C4'
						},
						choices: [
							{
								id: 'E4',
								name: 'E',
								spelling: 'E',
								letter: 'E',
								accidental: 0,
								octave: 4,
								midi: 64,
								pitchClass: 4,
								frequencyHz: 329.6275569128699,
								chordDegree: 3
							},
							{
								id: 'C4',
								name: 'C',
								spelling: 'C',
								letter: 'C',
								accidental: 0,
								octave: 4,
								midi: 60,
								pitchClass: 0,
								frequencyHz: 261.6255653005986,
								chordDegree: 1
							},
							{
								id: 'G4',
								name: 'G',
								spelling: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								midi: 67,
								pitchClass: 7,
								frequencyHz: 391.99543598174927,
								chordDegree: 5
							},
							{
								id: 'Gbb4',
								name: 'Gbb',
								spelling: 'G♭♭',
								letter: 'G',
								accidental: -2,
								octave: 4,
								midi: 65,
								pitchClass: 5,
								frequencyHz: 349.2282314330039,
								chordDegree: 5
							},
							{
								id: 'Cbb4',
								name: 'Cbb',
								spelling: 'C♭♭',
								letter: 'C',
								accidental: -2,
								octave: 4,
								midi: 58,
								pitchClass: 10,
								frequencyHz: 233.08188075904496,
								chordDegree: 1
							},
							{
								id: 'E#4',
								name: 'E#',
								spelling: 'E♯',
								letter: 'E',
								accidental: 1,
								octave: 4,
								midi: 65,
								pitchClass: 5,
								frequencyHz: 349.2282314330039,
								chordDegree: 3
							}
						]
					},
					messageKey: 'content_stmt_build_c_major_root_position_9fed53c2'
				},
				expectedAnswer: {
					type: 'note-set',
					value: ['C4', 'E4', 'G4']
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'C',
					type: 'major',
					inversion: 0,
					symbol: 'C',
					kind: 'note-set',
					options: [
						{
							id: 'E4',
							text: 'E4',
							messageKey: 'content_opt_e4_84809286'
						},
						{
							id: 'C4',
							text: 'C4',
							messageKey: 'content_opt_c4_aaa025b3'
						},
						{
							id: 'G4',
							text: 'G4',
							messageKey: 'content_opt_g4_57c24c56'
						},
						{
							id: 'Gbb4',
							text: 'G♭♭4',
							messageKey: 'content_opt_g_4_e4ca9f1f'
						},
						{
							id: 'Cbb4',
							text: 'C♭♭4',
							messageKey: 'content_opt_c_4_8b3ce742'
						},
						{
							id: 'E#4',
							text: 'E♯4',
							messageKey: 'content_opt_e_4_5555af95'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'chords-construct-1-C#/diminished/1',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build C♯ diminished, first inversion.',
					payload: {
						kind: 'construct-chord',
						target: {
							root: 'C#',
							rootSpelling: 'C♯',
							rootOctave: 4,
							type: 'diminished',
							family: 'triad',
							symbol: 'C#dim',
							inversion: 1,
							notes: [
								{
									id: 'C#4',
									name: 'C#',
									spelling: 'C♯',
									letter: 'C',
									accidental: 1,
									octave: 4,
									midi: 61,
									pitchClass: 1,
									frequencyHz: 277.1826309768721,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								}
							],
							inversionNotes: [
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								},
								{
									id: 'C#5',
									name: 'C#',
									spelling: 'C♯',
									letter: 'C',
									accidental: 1,
									octave: 5,
									midi: 73,
									pitchClass: 1,
									frequencyHz: 554.3652619537442,
									chordDegree: 1
								}
							],
							bassNoteId: 'E4'
						},
						choices: [
							{
								id: 'C#5',
								name: 'C#',
								spelling: 'C♯',
								letter: 'C',
								accidental: 1,
								octave: 5,
								midi: 73,
								pitchClass: 1,
								frequencyHz: 554.3652619537442,
								chordDegree: 1
							},
							{
								id: 'G#4',
								name: 'G#',
								spelling: 'G♯',
								letter: 'G',
								accidental: 1,
								octave: 4,
								midi: 68,
								pitchClass: 8,
								frequencyHz: 415.3046975799451,
								chordDegree: 5
							},
							{
								id: 'G4',
								name: 'G',
								spelling: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								midi: 67,
								pitchClass: 7,
								frequencyHz: 391.99543598174927,
								chordDegree: 5
							},
							{
								id: 'C5',
								name: 'C',
								spelling: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								midi: 72,
								pitchClass: 0,
								frequencyHz: 523.2511306011972,
								chordDegree: 1
							},
							{
								id: 'Eb4',
								name: 'Eb',
								spelling: 'E♭',
								letter: 'E',
								accidental: -1,
								octave: 4,
								midi: 63,
								pitchClass: 3,
								frequencyHz: 311.1269837220809,
								chordDegree: 3
							},
							{
								id: 'E4',
								name: 'E',
								spelling: 'E',
								letter: 'E',
								accidental: 0,
								octave: 4,
								midi: 64,
								pitchClass: 4,
								frequencyHz: 329.6275569128699,
								chordDegree: 3
							}
						]
					},
					messageKey: 'content_stmt_build_c_diminished_first_inversion_6c817a2b'
				},
				expectedAnswer: {
					type: 'note-set',
					value: ['E4', 'G4', 'C#5']
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'C#',
					type: 'diminished',
					inversion: 1,
					symbol: 'C#dim',
					kind: 'note-set',
					options: [
						{
							id: 'C#5',
							text: 'C♯5',
							messageKey: 'content_opt_c_5_eee3479d'
						},
						{
							id: 'G#4',
							text: 'G♯4',
							messageKey: 'content_opt_g_4_ec54daec'
						},
						{
							id: 'G4',
							text: 'G4',
							messageKey: 'content_opt_g4_57c24c56'
						},
						{
							id: 'C5',
							text: 'C5',
							messageKey: 'content_opt_c5_fbeff728'
						},
						{
							id: 'Eb4',
							text: 'E♭4',
							messageKey: 'content_opt_e_4_34ca5c07'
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
				id: 'chords-construct-2-Eb/half-diminished7/1',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build E♭ half-diminished 7, first inversion.',
					payload: {
						kind: 'construct-chord',
						target: {
							root: 'Eb',
							rootSpelling: 'E♭',
							rootOctave: 4,
							type: 'half-diminished7',
							family: 'seventh',
							symbol: 'Ebm7b5',
							inversion: 1,
							notes: [
								{
									id: 'Eb4',
									name: 'Eb',
									spelling: 'E♭',
									letter: 'E',
									accidental: -1,
									octave: 4,
									midi: 63,
									pitchClass: 3,
									frequencyHz: 311.1269837220809,
									chordDegree: 1
								},
								{
									id: 'Gb4',
									name: 'Gb',
									spelling: 'G♭',
									letter: 'G',
									accidental: -1,
									octave: 4,
									midi: 66,
									pitchClass: 6,
									frequencyHz: 369.9944227116344,
									chordDegree: 3
								},
								{
									id: 'Bbb4',
									name: 'Bbb',
									spelling: 'B♭♭',
									letter: 'B',
									accidental: -2,
									octave: 4,
									midi: 69,
									pitchClass: 9,
									frequencyHz: 440,
									chordDegree: 5
								},
								{
									id: 'Db5',
									name: 'Db',
									spelling: 'D♭',
									letter: 'D',
									accidental: -1,
									octave: 5,
									midi: 73,
									pitchClass: 1,
									frequencyHz: 554.3652619537442,
									chordDegree: 7
								}
							],
							inversionNotes: [
								{
									id: 'Gb4',
									name: 'Gb',
									spelling: 'G♭',
									letter: 'G',
									accidental: -1,
									octave: 4,
									midi: 66,
									pitchClass: 6,
									frequencyHz: 369.9944227116344,
									chordDegree: 3
								},
								{
									id: 'Bbb4',
									name: 'Bbb',
									spelling: 'B♭♭',
									letter: 'B',
									accidental: -2,
									octave: 4,
									midi: 69,
									pitchClass: 9,
									frequencyHz: 440,
									chordDegree: 5
								},
								{
									id: 'Db5',
									name: 'Db',
									spelling: 'D♭',
									letter: 'D',
									accidental: -1,
									octave: 5,
									midi: 73,
									pitchClass: 1,
									frequencyHz: 554.3652619537442,
									chordDegree: 7
								},
								{
									id: 'Eb5',
									name: 'Eb',
									spelling: 'E♭',
									letter: 'E',
									accidental: -1,
									octave: 5,
									midi: 75,
									pitchClass: 3,
									frequencyHz: 622.2539674441618,
									chordDegree: 1
								}
							],
							bassNoteId: 'Gb4'
						},
						choices: [
							{
								id: 'E5',
								name: 'E',
								spelling: 'E',
								letter: 'E',
								accidental: 0,
								octave: 5,
								midi: 76,
								pitchClass: 4,
								frequencyHz: 659.2551138257398,
								chordDegree: 1
							},
							{
								id: 'Ebb5',
								name: 'Ebb',
								spelling: 'E♭♭',
								letter: 'E',
								accidental: -2,
								octave: 5,
								midi: 74,
								pitchClass: 2,
								frequencyHz: 587.3295358348151,
								chordDegree: 1
							},
							{
								id: 'Gb4',
								name: 'Gb',
								spelling: 'G♭',
								letter: 'G',
								accidental: -1,
								octave: 4,
								midi: 66,
								pitchClass: 6,
								frequencyHz: 369.9944227116344,
								chordDegree: 3
							},
							{
								id: 'D5',
								name: 'D',
								spelling: 'D',
								letter: 'D',
								accidental: 0,
								octave: 5,
								midi: 74,
								pitchClass: 2,
								frequencyHz: 587.3295358348151,
								chordDegree: 7
							},
							{
								id: 'Db5',
								name: 'Db',
								spelling: 'D♭',
								letter: 'D',
								accidental: -1,
								octave: 5,
								midi: 73,
								pitchClass: 1,
								frequencyHz: 554.3652619537442,
								chordDegree: 7
							},
							{
								id: 'Eb5',
								name: 'Eb',
								spelling: 'E♭',
								letter: 'E',
								accidental: -1,
								octave: 5,
								midi: 75,
								pitchClass: 3,
								frequencyHz: 622.2539674441618,
								chordDegree: 1
							},
							{
								id: 'Bbb4',
								name: 'Bbb',
								spelling: 'B♭♭',
								letter: 'B',
								accidental: -2,
								octave: 4,
								midi: 69,
								pitchClass: 9,
								frequencyHz: 440,
								chordDegree: 5
							}
						]
					},
					messageKey: 'content_stmt_build_e_half_diminished_7_first_inversio_6ff7d4a0'
				},
				expectedAnswer: {
					type: 'note-set',
					value: ['Gb4', 'Bbb4', 'Db5', 'Eb5']
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'Eb',
					type: 'half-diminished7',
					inversion: 1,
					symbol: 'Ebm7b5',
					kind: 'note-set',
					options: [
						{
							id: 'E5',
							text: 'E5',
							messageKey: 'content_opt_e5_9a86054e'
						},
						{
							id: 'Ebb5',
							text: 'E♭♭5',
							messageKey: 'content_opt_e_5_b04582af'
						},
						{
							id: 'Gb4',
							text: 'G♭4',
							messageKey: 'content_opt_g_4_c87cb3db'
						},
						{
							id: 'D5',
							text: 'D5',
							messageKey: 'content_opt_d5_d5183bf9'
						},
						{
							id: 'Db5',
							text: 'D♭5',
							messageKey: 'content_opt_d_5_5bcd61e4'
						},
						{
							id: 'Eb5',
							text: 'E♭5',
							messageKey: 'content_opt_e_5_802a5e9c'
						},
						{
							id: 'Bbb4',
							text: 'B♭♭4',
							messageKey: 'content_opt_b_4_93c5dc4f'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'chords-construct-2-E/dominant7/2',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build E dominant 7, second inversion.',
					payload: {
						kind: 'construct-chord',
						target: {
							root: 'E',
							rootSpelling: 'E',
							rootOctave: 4,
							type: 'dominant7',
							family: 'seventh',
							symbol: 'E7',
							inversion: 2,
							notes: [
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 1
								},
								{
									id: 'G#4',
									name: 'G#',
									spelling: 'G♯',
									letter: 'G',
									accidental: 1,
									octave: 4,
									midi: 68,
									pitchClass: 8,
									frequencyHz: 415.3046975799451,
									chordDegree: 3
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								},
								{
									id: 'D5',
									name: 'D',
									spelling: 'D',
									letter: 'D',
									accidental: 0,
									octave: 5,
									midi: 74,
									pitchClass: 2,
									frequencyHz: 587.3295358348151,
									chordDegree: 7
								}
							],
							inversionNotes: [
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								},
								{
									id: 'D5',
									name: 'D',
									spelling: 'D',
									letter: 'D',
									accidental: 0,
									octave: 5,
									midi: 74,
									pitchClass: 2,
									frequencyHz: 587.3295358348151,
									chordDegree: 7
								},
								{
									id: 'E5',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 5,
									midi: 76,
									pitchClass: 4,
									frequencyHz: 659.2551138257398,
									chordDegree: 1
								},
								{
									id: 'G#5',
									name: 'G#',
									spelling: 'G♯',
									letter: 'G',
									accidental: 1,
									octave: 5,
									midi: 80,
									pitchClass: 8,
									frequencyHz: 830.6093951598903,
									chordDegree: 3
								}
							],
							bassNoteId: 'B4'
						},
						choices: [
							{
								id: 'D#5',
								name: 'D#',
								spelling: 'D♯',
								letter: 'D',
								accidental: 1,
								octave: 5,
								midi: 75,
								pitchClass: 3,
								frequencyHz: 622.2539674441618,
								chordDegree: 7
							},
							{
								id: 'D5',
								name: 'D',
								spelling: 'D',
								letter: 'D',
								accidental: 0,
								octave: 5,
								midi: 74,
								pitchClass: 2,
								frequencyHz: 587.3295358348151,
								chordDegree: 7
							},
							{
								id: 'E5',
								name: 'E',
								spelling: 'E',
								letter: 'E',
								accidental: 0,
								octave: 5,
								midi: 76,
								pitchClass: 4,
								frequencyHz: 659.2551138257398,
								chordDegree: 1
							},
							{
								id: 'Db5',
								name: 'Db',
								spelling: 'D♭',
								letter: 'D',
								accidental: -1,
								octave: 5,
								midi: 73,
								pitchClass: 1,
								frequencyHz: 554.3652619537442,
								chordDegree: 7
							},
							{
								id: 'Gb5',
								name: 'Gb',
								spelling: 'G♭',
								letter: 'G',
								accidental: -1,
								octave: 5,
								midi: 78,
								pitchClass: 6,
								frequencyHz: 739.9888454232688,
								chordDegree: 3
							},
							{
								id: 'G#5',
								name: 'G#',
								spelling: 'G♯',
								letter: 'G',
								accidental: 1,
								octave: 5,
								midi: 80,
								pitchClass: 8,
								frequencyHz: 830.6093951598903,
								chordDegree: 3
							},
							{
								id: 'B4',
								name: 'B',
								spelling: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								midi: 71,
								pitchClass: 11,
								frequencyHz: 493.8833012561241,
								chordDegree: 5
							}
						]
					},
					messageKey: 'content_stmt_build_e_dominant_7_second_inversion_5a07bd9e'
				},
				expectedAnswer: {
					type: 'note-set',
					value: ['B4', 'D5', 'E5', 'G#5']
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'E',
					type: 'dominant7',
					inversion: 2,
					symbol: 'E7',
					kind: 'note-set',
					options: [
						{
							id: 'D#5',
							text: 'D♯5',
							messageKey: 'content_opt_d_5_6d225c3b'
						},
						{
							id: 'D5',
							text: 'D5',
							messageKey: 'content_opt_d5_d5183bf9'
						},
						{
							id: 'E5',
							text: 'E5',
							messageKey: 'content_opt_e5_9a86054e'
						},
						{
							id: 'Db5',
							text: 'D♭5',
							messageKey: 'content_opt_d_5_5bcd61e4'
						},
						{
							id: 'Gb5',
							text: 'G♭5',
							messageKey: 'content_opt_g_5_d8b962a2'
						},
						{
							id: 'G#5',
							text: 'G♯5',
							messageKey: 'content_opt_g_5_b726adab'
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
				id: 'chords-construct-2-C/major7/3',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build C major 7, third inversion.',
					payload: {
						kind: 'construct-chord',
						target: {
							root: 'C',
							rootSpelling: 'C',
							rootOctave: 4,
							type: 'major7',
							family: 'seventh',
							symbol: 'Cmaj7',
							inversion: 3,
							notes: [
								{
									id: 'C4',
									name: 'C',
									spelling: 'C',
									letter: 'C',
									accidental: 0,
									octave: 4,
									midi: 60,
									pitchClass: 0,
									frequencyHz: 261.6255653005986,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 7
								}
							],
							inversionNotes: [
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 7
								},
								{
									id: 'C5',
									name: 'C',
									spelling: 'C',
									letter: 'C',
									accidental: 0,
									octave: 5,
									midi: 72,
									pitchClass: 0,
									frequencyHz: 523.2511306011972,
									chordDegree: 1
								},
								{
									id: 'E5',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 5,
									midi: 76,
									pitchClass: 4,
									frequencyHz: 659.2551138257398,
									chordDegree: 3
								},
								{
									id: 'G5',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 5,
									midi: 79,
									pitchClass: 7,
									frequencyHz: 783.9908719634985,
									chordDegree: 5
								}
							],
							bassNoteId: 'B4'
						},
						choices: [
							{
								id: 'C5',
								name: 'C',
								spelling: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								midi: 72,
								pitchClass: 0,
								frequencyHz: 523.2511306011972,
								chordDegree: 1
							},
							{
								id: 'Bbb4',
								name: 'Bbb',
								spelling: 'B♭♭',
								letter: 'B',
								accidental: -2,
								octave: 4,
								midi: 69,
								pitchClass: 9,
								frequencyHz: 440,
								chordDegree: 7
							},
							{
								id: 'G5',
								name: 'G',
								spelling: 'G',
								letter: 'G',
								accidental: 0,
								octave: 5,
								midi: 79,
								pitchClass: 7,
								frequencyHz: 783.9908719634985,
								chordDegree: 5
							},
							{
								id: 'E5',
								name: 'E',
								spelling: 'E',
								letter: 'E',
								accidental: 0,
								octave: 5,
								midi: 76,
								pitchClass: 4,
								frequencyHz: 659.2551138257398,
								chordDegree: 3
							},
							{
								id: 'B4',
								name: 'B',
								spelling: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								midi: 71,
								pitchClass: 11,
								frequencyHz: 493.8833012561241,
								chordDegree: 7
							},
							{
								id: 'Cb5',
								name: 'Cb',
								spelling: 'C♭',
								letter: 'C',
								accidental: -1,
								octave: 5,
								midi: 71,
								pitchClass: 11,
								frequencyHz: 493.8833012561241,
								chordDegree: 1
							},
							{
								id: 'B##4',
								name: 'B##',
								spelling: 'B♯♯',
								letter: 'B',
								accidental: 2,
								octave: 4,
								midi: 73,
								pitchClass: 1,
								frequencyHz: 554.3652619537442,
								chordDegree: 7
							}
						]
					},
					messageKey: 'content_stmt_build_c_major_7_third_inversion_83f36fa7'
				},
				expectedAnswer: {
					type: 'note-set',
					value: ['B4', 'C5', 'E5', 'G5']
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'C',
					type: 'major7',
					inversion: 3,
					symbol: 'Cmaj7',
					kind: 'note-set',
					options: [
						{
							id: 'C5',
							text: 'C5',
							messageKey: 'content_opt_c5_fbeff728'
						},
						{
							id: 'Bbb4',
							text: 'B♭♭4',
							messageKey: 'content_opt_b_4_93c5dc4f'
						},
						{
							id: 'G5',
							text: 'G5',
							messageKey: 'content_opt_g5_75cc572d'
						},
						{
							id: 'E5',
							text: 'E5',
							messageKey: 'content_opt_e5_9a86054e'
						},
						{
							id: 'B4',
							text: 'B4',
							messageKey: 'content_opt_b4_c6400eae'
						},
						{
							id: 'Cb5',
							text: 'C♭5',
							messageKey: 'content_opt_c_5_6b1097c6'
						},
						{
							id: 'B##4',
							text: 'B♯♯4',
							messageKey: 'content_opt_b_4_d247f473'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'chords-construct-2-C#/minor7/0',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					text: 'Build C♯ minor 7, root position.',
					payload: {
						kind: 'construct-chord',
						target: {
							root: 'C#',
							rootSpelling: 'C♯',
							rootOctave: 4,
							type: 'minor7',
							family: 'seventh',
							symbol: 'C#m7',
							inversion: 0,
							notes: [
								{
									id: 'C#4',
									name: 'C#',
									spelling: 'C♯',
									letter: 'C',
									accidental: 1,
									octave: 4,
									midi: 61,
									pitchClass: 1,
									frequencyHz: 277.1826309768721,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G#4',
									name: 'G#',
									spelling: 'G♯',
									letter: 'G',
									accidental: 1,
									octave: 4,
									midi: 68,
									pitchClass: 8,
									frequencyHz: 415.3046975799451,
									chordDegree: 5
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 7
								}
							],
							inversionNotes: [
								{
									id: 'C#4',
									name: 'C#',
									spelling: 'C♯',
									letter: 'C',
									accidental: 1,
									octave: 4,
									midi: 61,
									pitchClass: 1,
									frequencyHz: 277.1826309768721,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G#4',
									name: 'G#',
									spelling: 'G♯',
									letter: 'G',
									accidental: 1,
									octave: 4,
									midi: 68,
									pitchClass: 8,
									frequencyHz: 415.3046975799451,
									chordDegree: 5
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 7
								}
							],
							bassNoteId: 'C#4'
						},
						choices: [
							{
								id: 'G#4',
								name: 'G#',
								spelling: 'G♯',
								letter: 'G',
								accidental: 1,
								octave: 4,
								midi: 68,
								pitchClass: 8,
								frequencyHz: 415.3046975799451,
								chordDegree: 5
							},
							{
								id: 'B4',
								name: 'B',
								spelling: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								midi: 71,
								pitchClass: 11,
								frequencyHz: 493.8833012561241,
								chordDegree: 7
							},
							{
								id: 'C#4',
								name: 'C#',
								spelling: 'C♯',
								letter: 'C',
								accidental: 1,
								octave: 4,
								midi: 61,
								pitchClass: 1,
								frequencyHz: 277.1826309768721,
								chordDegree: 1
							},
							{
								id: 'Gb4',
								name: 'Gb',
								spelling: 'G♭',
								letter: 'G',
								accidental: -1,
								octave: 4,
								midi: 66,
								pitchClass: 6,
								frequencyHz: 369.9944227116344,
								chordDegree: 5
							},
							{
								id: 'B#4',
								name: 'B#',
								spelling: 'B♯',
								letter: 'B',
								accidental: 1,
								octave: 4,
								midi: 72,
								pitchClass: 0,
								frequencyHz: 523.2511306011972,
								chordDegree: 7
							},
							{
								id: 'G4',
								name: 'G',
								spelling: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								midi: 67,
								pitchClass: 7,
								frequencyHz: 391.99543598174927,
								chordDegree: 5
							},
							{
								id: 'E4',
								name: 'E',
								spelling: 'E',
								letter: 'E',
								accidental: 0,
								octave: 4,
								midi: 64,
								pitchClass: 4,
								frequencyHz: 329.6275569128699,
								chordDegree: 3
							}
						]
					},
					messageKey: 'content_stmt_build_c_minor_7_root_position_1f449f25'
				},
				expectedAnswer: {
					type: 'note-set',
					value: ['C#4', 'E4', 'G#4', 'B4']
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'C#',
					type: 'minor7',
					inversion: 0,
					symbol: 'C#m7',
					kind: 'note-set',
					options: [
						{
							id: 'G#4',
							text: 'G♯4',
							messageKey: 'content_opt_g_4_ec54daec'
						},
						{
							id: 'B4',
							text: 'B4',
							messageKey: 'content_opt_b4_c6400eae'
						},
						{
							id: 'C#4',
							text: 'C♯4',
							messageKey: 'content_opt_c_4_2b943c11'
						},
						{
							id: 'Gb4',
							text: 'G♭4',
							messageKey: 'content_opt_g_4_c87cb3db'
						},
						{
							id: 'B#4',
							text: 'B♯4',
							messageKey: 'content_opt_b_4_07ccccff'
						},
						{
							id: 'G4',
							text: 'G4',
							messageKey: 'content_opt_g4_57c24c56'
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
				id: 'chords-fix-1-Eb/augmented/1-Bb4',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'fix',
				statement: {
					text: 'One note in this chord is wrong. Fix it so it matches E♭ augmented, first inversion.',
					payload: {
						kind: 'fix-chord',
						target: {
							root: 'Eb',
							rootSpelling: 'E♭',
							rootOctave: 4,
							type: 'augmented',
							family: 'triad',
							symbol: 'Ebaug',
							inversion: 1,
							notes: [
								{
									id: 'Eb4',
									name: 'Eb',
									spelling: 'E♭',
									letter: 'E',
									accidental: -1,
									octave: 4,
									midi: 63,
									pitchClass: 3,
									frequencyHz: 311.1269837220809,
									chordDegree: 1
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 3
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								}
							],
							inversionNotes: [
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 3
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								},
								{
									id: 'Eb5',
									name: 'Eb',
									spelling: 'E♭',
									letter: 'E',
									accidental: -1,
									octave: 5,
									midi: 75,
									pitchClass: 3,
									frequencyHz: 622.2539674441618,
									chordDegree: 1
								}
							],
							bassNoteId: 'G4'
						},
						presentedNotes: [
							{
								id: 'G4',
								name: 'G',
								spelling: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								midi: 67,
								pitchClass: 7,
								frequencyHz: 391.99543598174927,
								chordDegree: 3
							},
							{
								id: 'Bb4',
								name: 'Bb',
								spelling: 'B♭',
								letter: 'B',
								accidental: -1,
								octave: 4,
								midi: 70,
								pitchClass: 10,
								frequencyHz: 466.1637615180899,
								chordDegree: 5
							},
							{
								id: 'Eb5',
								name: 'Eb',
								spelling: 'E♭',
								letter: 'E',
								accidental: -1,
								octave: 5,
								midi: 75,
								pitchClass: 3,
								frequencyHz: 622.2539674441618,
								chordDegree: 1
							}
						],
						wrongNoteId: 'Bb4',
						choices: [
							{
								id: 'B4',
								name: 'B',
								spelling: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								midi: 71,
								pitchClass: 11,
								frequencyHz: 493.8833012561241,
								chordDegree: 5
							},
							{
								id: 'B##4',
								name: 'B##',
								spelling: 'B♯♯',
								letter: 'B',
								accidental: 2,
								octave: 4,
								midi: 73,
								pitchClass: 1,
								frequencyHz: 554.3652619537442,
								chordDegree: 5
							},
							{
								id: 'Ebb5',
								name: 'Ebb',
								spelling: 'E♭♭',
								letter: 'E',
								accidental: -2,
								octave: 5,
								midi: 74,
								pitchClass: 2,
								frequencyHz: 587.3295358348151,
								chordDegree: 1
							},
							{
								id: 'E#5',
								name: 'E#',
								spelling: 'E♯',
								letter: 'E',
								accidental: 1,
								octave: 5,
								midi: 77,
								pitchClass: 5,
								frequencyHz: 698.4564628660078,
								chordDegree: 1
							}
						]
					},
					messageKey: 'content_stmt_one_note_in_this_chord_is_wrong_fix_it_s_ebeb0a74'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'B4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'Eb',
					type: 'augmented',
					inversion: 1,
					symbol: 'Ebaug',
					wrongNoteId: 'Bb4',
					kind: 'choice',
					options: [
						{
							id: 'B4',
							text: 'B4',
							messageKey: 'content_opt_b4_c6400eae'
						},
						{
							id: 'B##4',
							text: 'B♯♯4',
							messageKey: 'content_opt_b_4_d247f473'
						},
						{
							id: 'Ebb5',
							text: 'E♭♭5',
							messageKey: 'content_opt_e_5_b04582af'
						},
						{
							id: 'E#5',
							text: 'E♯5',
							messageKey: 'content_opt_e_5_25687c24'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'chords-fix-1-E/minor/2-B#4',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'fix',
				statement: {
					text: 'One note in this chord is wrong. Fix it so it matches E minor, second inversion.',
					payload: {
						kind: 'fix-chord',
						target: {
							root: 'E',
							rootSpelling: 'E',
							rootOctave: 4,
							type: 'minor',
							family: 'triad',
							symbol: 'Em',
							inversion: 2,
							notes: [
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 1
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 3
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								}
							],
							inversionNotes: [
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								},
								{
									id: 'E5',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 5,
									midi: 76,
									pitchClass: 4,
									frequencyHz: 659.2551138257398,
									chordDegree: 1
								},
								{
									id: 'G5',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 5,
									midi: 79,
									pitchClass: 7,
									frequencyHz: 783.9908719634985,
									chordDegree: 3
								}
							],
							bassNoteId: 'B4'
						},
						presentedNotes: [
							{
								id: 'B#4',
								name: 'B#',
								spelling: 'B♯',
								letter: 'B',
								accidental: 1,
								octave: 4,
								midi: 72,
								pitchClass: 0,
								frequencyHz: 523.2511306011972,
								chordDegree: 5
							},
							{
								id: 'E5',
								name: 'E',
								spelling: 'E',
								letter: 'E',
								accidental: 0,
								octave: 5,
								midi: 76,
								pitchClass: 4,
								frequencyHz: 659.2551138257398,
								chordDegree: 1
							},
							{
								id: 'G5',
								name: 'G',
								spelling: 'G',
								letter: 'G',
								accidental: 0,
								octave: 5,
								midi: 79,
								pitchClass: 7,
								frequencyHz: 783.9908719634985,
								chordDegree: 3
							}
						],
						wrongNoteId: 'B#4',
						choices: [
							{
								id: 'E#5',
								name: 'E#',
								spelling: 'E♯',
								letter: 'E',
								accidental: 1,
								octave: 5,
								midi: 77,
								pitchClass: 5,
								frequencyHz: 698.4564628660078,
								chordDegree: 1
							},
							{
								id: 'Bbb4',
								name: 'Bbb',
								spelling: 'B♭♭',
								letter: 'B',
								accidental: -2,
								octave: 4,
								midi: 69,
								pitchClass: 9,
								frequencyHz: 440,
								chordDegree: 5
							},
							{
								id: 'B4',
								name: 'B',
								spelling: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								midi: 71,
								pitchClass: 11,
								frequencyHz: 493.8833012561241,
								chordDegree: 5
							},
							{
								id: 'Gbb5',
								name: 'Gbb',
								spelling: 'G♭♭',
								letter: 'G',
								accidental: -2,
								octave: 5,
								midi: 77,
								pitchClass: 5,
								frequencyHz: 698.4564628660078,
								chordDegree: 3
							}
						]
					},
					messageKey: 'content_stmt_one_note_in_this_chord_is_wrong_fix_it_s_0e5422c3'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'B4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'E',
					type: 'minor',
					inversion: 2,
					symbol: 'Em',
					wrongNoteId: 'B#4',
					kind: 'choice',
					options: [
						{
							id: 'E#5',
							text: 'E♯5',
							messageKey: 'content_opt_e_5_25687c24'
						},
						{
							id: 'Bbb4',
							text: 'B♭♭4',
							messageKey: 'content_opt_b_4_93c5dc4f'
						},
						{
							id: 'B4',
							text: 'B4',
							messageKey: 'content_opt_b4_c6400eae'
						},
						{
							id: 'Gbb5',
							text: 'G♭♭5',
							messageKey: 'content_opt_g_5_a8afa132'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'chords-fix-1-C/major/0-C#4',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'fix',
				statement: {
					text: 'One note in this chord is wrong. Fix it so it matches C major, root position.',
					payload: {
						kind: 'fix-chord',
						target: {
							root: 'C',
							rootSpelling: 'C',
							rootOctave: 4,
							type: 'major',
							family: 'triad',
							symbol: 'C',
							inversion: 0,
							notes: [
								{
									id: 'C4',
									name: 'C',
									spelling: 'C',
									letter: 'C',
									accidental: 0,
									octave: 4,
									midi: 60,
									pitchClass: 0,
									frequencyHz: 261.6255653005986,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								}
							],
							inversionNotes: [
								{
									id: 'C4',
									name: 'C',
									spelling: 'C',
									letter: 'C',
									accidental: 0,
									octave: 4,
									midi: 60,
									pitchClass: 0,
									frequencyHz: 261.6255653005986,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								}
							],
							bassNoteId: 'C4'
						},
						presentedNotes: [
							{
								id: 'C#4',
								name: 'C#',
								spelling: 'C♯',
								letter: 'C',
								accidental: 1,
								octave: 4,
								midi: 61,
								pitchClass: 1,
								frequencyHz: 277.1826309768721,
								chordDegree: 1
							},
							{
								id: 'E4',
								name: 'E',
								spelling: 'E',
								letter: 'E',
								accidental: 0,
								octave: 4,
								midi: 64,
								pitchClass: 4,
								frequencyHz: 329.6275569128699,
								chordDegree: 3
							},
							{
								id: 'G4',
								name: 'G',
								spelling: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								midi: 67,
								pitchClass: 7,
								frequencyHz: 391.99543598174927,
								chordDegree: 5
							}
						],
						wrongNoteId: 'C#4',
						choices: [
							{
								id: 'C#4',
								name: 'C#',
								spelling: 'C♯',
								letter: 'C',
								accidental: 1,
								octave: 4,
								midi: 61,
								pitchClass: 1,
								frequencyHz: 277.1826309768721,
								chordDegree: 1
							},
							{
								id: 'C4',
								name: 'C',
								spelling: 'C',
								letter: 'C',
								accidental: 0,
								octave: 4,
								midi: 60,
								pitchClass: 0,
								frequencyHz: 261.6255653005986,
								chordDegree: 1
							},
							{
								id: 'Cb4',
								name: 'Cb',
								spelling: 'C♭',
								letter: 'C',
								accidental: -1,
								octave: 4,
								midi: 59,
								pitchClass: 11,
								frequencyHz: 246.94165062806206,
								chordDegree: 1
							},
							{
								id: 'G#4',
								name: 'G#',
								spelling: 'G♯',
								letter: 'G',
								accidental: 1,
								octave: 4,
								midi: 68,
								pitchClass: 8,
								frequencyHz: 415.3046975799451,
								chordDegree: 5
							}
						]
					},
					messageKey: 'content_stmt_one_note_in_this_chord_is_wrong_fix_it_s_2aaf84ac'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'C4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'C',
					type: 'major',
					inversion: 0,
					symbol: 'C',
					wrongNoteId: 'C#4',
					kind: 'choice',
					options: [
						{
							id: 'C#4',
							text: 'C♯4',
							messageKey: 'content_opt_c_4_2b943c11'
						},
						{
							id: 'C4',
							text: 'C4',
							messageKey: 'content_opt_c4_aaa025b3'
						},
						{
							id: 'Cb4',
							text: 'C♭4',
							messageKey: 'content_opt_c_4_80c1d0c9'
						},
						{
							id: 'G#4',
							text: 'G♯4',
							messageKey: 'content_opt_g_4_ec54daec'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'chords-fix-1-C#/diminished/1-E#4',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'fix',
				statement: {
					text: 'One note in this chord is wrong. Fix it so it matches C♯ diminished, first inversion.',
					payload: {
						kind: 'fix-chord',
						target: {
							root: 'C#',
							rootSpelling: 'C♯',
							rootOctave: 4,
							type: 'diminished',
							family: 'triad',
							symbol: 'C#dim',
							inversion: 1,
							notes: [
								{
									id: 'C#4',
									name: 'C#',
									spelling: 'C♯',
									letter: 'C',
									accidental: 1,
									octave: 4,
									midi: 61,
									pitchClass: 1,
									frequencyHz: 277.1826309768721,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								}
							],
							inversionNotes: [
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								},
								{
									id: 'C#5',
									name: 'C#',
									spelling: 'C♯',
									letter: 'C',
									accidental: 1,
									octave: 5,
									midi: 73,
									pitchClass: 1,
									frequencyHz: 554.3652619537442,
									chordDegree: 1
								}
							],
							bassNoteId: 'E4'
						},
						presentedNotes: [
							{
								id: 'E#4',
								name: 'E#',
								spelling: 'E♯',
								letter: 'E',
								accidental: 1,
								octave: 4,
								midi: 65,
								pitchClass: 5,
								frequencyHz: 349.2282314330039,
								chordDegree: 3
							},
							{
								id: 'G4',
								name: 'G',
								spelling: 'G',
								letter: 'G',
								accidental: 0,
								octave: 4,
								midi: 67,
								pitchClass: 7,
								frequencyHz: 391.99543598174927,
								chordDegree: 5
							},
							{
								id: 'C#5',
								name: 'C#',
								spelling: 'C♯',
								letter: 'C',
								accidental: 1,
								octave: 5,
								midi: 73,
								pitchClass: 1,
								frequencyHz: 554.3652619537442,
								chordDegree: 1
							}
						],
						wrongNoteId: 'E#4',
						choices: [
							{
								id: 'Eb4',
								name: 'Eb',
								spelling: 'E♭',
								letter: 'E',
								accidental: -1,
								octave: 4,
								midi: 63,
								pitchClass: 3,
								frequencyHz: 311.1269837220809,
								chordDegree: 3
							},
							{
								id: 'Gb4',
								name: 'Gb',
								spelling: 'G♭',
								letter: 'G',
								accidental: -1,
								octave: 4,
								midi: 66,
								pitchClass: 6,
								frequencyHz: 369.9944227116344,
								chordDegree: 5
							},
							{
								id: 'E##4',
								name: 'E##',
								spelling: 'E♯♯',
								letter: 'E',
								accidental: 2,
								octave: 4,
								midi: 66,
								pitchClass: 6,
								frequencyHz: 369.9944227116344,
								chordDegree: 3
							},
							{
								id: 'E4',
								name: 'E',
								spelling: 'E',
								letter: 'E',
								accidental: 0,
								octave: 4,
								midi: 64,
								pitchClass: 4,
								frequencyHz: 329.6275569128699,
								chordDegree: 3
							}
						]
					},
					messageKey: 'content_stmt_one_note_in_this_chord_is_wrong_fix_it_s_4e25695f'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'E4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'C#',
					type: 'diminished',
					inversion: 1,
					symbol: 'C#dim',
					wrongNoteId: 'E#4',
					kind: 'choice',
					options: [
						{
							id: 'Eb4',
							text: 'E♭4',
							messageKey: 'content_opt_e_4_34ca5c07'
						},
						{
							id: 'Gb4',
							text: 'G♭4',
							messageKey: 'content_opt_g_4_c87cb3db'
						},
						{
							id: 'E##4',
							text: 'E♯♯4',
							messageKey: 'content_opt_e_4_06141e57'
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
				id: 'chords-fix-2-Eb/half-diminished7/1-Gbb4',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'fix',
				statement: {
					text: 'One note in this chord is wrong. Fix it so it matches E♭ half-diminished 7, first inversion.',
					payload: {
						kind: 'fix-chord',
						target: {
							root: 'Eb',
							rootSpelling: 'E♭',
							rootOctave: 4,
							type: 'half-diminished7',
							family: 'seventh',
							symbol: 'Ebm7b5',
							inversion: 1,
							notes: [
								{
									id: 'Eb4',
									name: 'Eb',
									spelling: 'E♭',
									letter: 'E',
									accidental: -1,
									octave: 4,
									midi: 63,
									pitchClass: 3,
									frequencyHz: 311.1269837220809,
									chordDegree: 1
								},
								{
									id: 'Gb4',
									name: 'Gb',
									spelling: 'G♭',
									letter: 'G',
									accidental: -1,
									octave: 4,
									midi: 66,
									pitchClass: 6,
									frequencyHz: 369.9944227116344,
									chordDegree: 3
								},
								{
									id: 'Bbb4',
									name: 'Bbb',
									spelling: 'B♭♭',
									letter: 'B',
									accidental: -2,
									octave: 4,
									midi: 69,
									pitchClass: 9,
									frequencyHz: 440,
									chordDegree: 5
								},
								{
									id: 'Db5',
									name: 'Db',
									spelling: 'D♭',
									letter: 'D',
									accidental: -1,
									octave: 5,
									midi: 73,
									pitchClass: 1,
									frequencyHz: 554.3652619537442,
									chordDegree: 7
								}
							],
							inversionNotes: [
								{
									id: 'Gb4',
									name: 'Gb',
									spelling: 'G♭',
									letter: 'G',
									accidental: -1,
									octave: 4,
									midi: 66,
									pitchClass: 6,
									frequencyHz: 369.9944227116344,
									chordDegree: 3
								},
								{
									id: 'Bbb4',
									name: 'Bbb',
									spelling: 'B♭♭',
									letter: 'B',
									accidental: -2,
									octave: 4,
									midi: 69,
									pitchClass: 9,
									frequencyHz: 440,
									chordDegree: 5
								},
								{
									id: 'Db5',
									name: 'Db',
									spelling: 'D♭',
									letter: 'D',
									accidental: -1,
									octave: 5,
									midi: 73,
									pitchClass: 1,
									frequencyHz: 554.3652619537442,
									chordDegree: 7
								},
								{
									id: 'Eb5',
									name: 'Eb',
									spelling: 'E♭',
									letter: 'E',
									accidental: -1,
									octave: 5,
									midi: 75,
									pitchClass: 3,
									frequencyHz: 622.2539674441618,
									chordDegree: 1
								}
							],
							bassNoteId: 'Gb4'
						},
						presentedNotes: [
							{
								id: 'Gbb4',
								name: 'Gbb',
								spelling: 'G♭♭',
								letter: 'G',
								accidental: -2,
								octave: 4,
								midi: 65,
								pitchClass: 5,
								frequencyHz: 349.2282314330039,
								chordDegree: 3
							},
							{
								id: 'Bbb4',
								name: 'Bbb',
								spelling: 'B♭♭',
								letter: 'B',
								accidental: -2,
								octave: 4,
								midi: 69,
								pitchClass: 9,
								frequencyHz: 440,
								chordDegree: 5
							},
							{
								id: 'Db5',
								name: 'Db',
								spelling: 'D♭',
								letter: 'D',
								accidental: -1,
								octave: 5,
								midi: 73,
								pitchClass: 1,
								frequencyHz: 554.3652619537442,
								chordDegree: 7
							},
							{
								id: 'Eb5',
								name: 'Eb',
								spelling: 'E♭',
								letter: 'E',
								accidental: -1,
								octave: 5,
								midi: 75,
								pitchClass: 3,
								frequencyHz: 622.2539674441618,
								chordDegree: 1
							}
						],
						wrongNoteId: 'Gbb4',
						choices: [
							{
								id: 'Dbb5',
								name: 'Dbb',
								spelling: 'D♭♭',
								letter: 'D',
								accidental: -2,
								octave: 5,
								midi: 72,
								pitchClass: 0,
								frequencyHz: 523.2511306011972,
								chordDegree: 7
							},
							{
								id: 'Gb4',
								name: 'Gb',
								spelling: 'G♭',
								letter: 'G',
								accidental: -1,
								octave: 4,
								midi: 66,
								pitchClass: 6,
								frequencyHz: 369.9944227116344,
								chordDegree: 3
							},
							{
								id: 'D#5',
								name: 'D#',
								spelling: 'D♯',
								letter: 'D',
								accidental: 1,
								octave: 5,
								midi: 75,
								pitchClass: 3,
								frequencyHz: 622.2539674441618,
								chordDegree: 7
							},
							{
								id: 'B4',
								name: 'B',
								spelling: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								midi: 71,
								pitchClass: 11,
								frequencyHz: 493.8833012561241,
								chordDegree: 5
							}
						]
					},
					messageKey: 'content_stmt_one_note_in_this_chord_is_wrong_fix_it_s_bac28c7c'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'Gb4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'Eb',
					type: 'half-diminished7',
					inversion: 1,
					symbol: 'Ebm7b5',
					wrongNoteId: 'Gbb4',
					kind: 'choice',
					options: [
						{
							id: 'Dbb5',
							text: 'D♭♭5',
							messageKey: 'content_opt_d_5_09bc370f'
						},
						{
							id: 'Gb4',
							text: 'G♭4',
							messageKey: 'content_opt_g_4_c87cb3db'
						},
						{
							id: 'D#5',
							text: 'D♯5',
							messageKey: 'content_opt_d_5_6d225c3b'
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
				id: 'chords-fix-2-E/dominant7/2-Eb5',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'fix',
				statement: {
					text: 'One note in this chord is wrong. Fix it so it matches E dominant 7, second inversion.',
					payload: {
						kind: 'fix-chord',
						target: {
							root: 'E',
							rootSpelling: 'E',
							rootOctave: 4,
							type: 'dominant7',
							family: 'seventh',
							symbol: 'E7',
							inversion: 2,
							notes: [
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 1
								},
								{
									id: 'G#4',
									name: 'G#',
									spelling: 'G♯',
									letter: 'G',
									accidental: 1,
									octave: 4,
									midi: 68,
									pitchClass: 8,
									frequencyHz: 415.3046975799451,
									chordDegree: 3
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								},
								{
									id: 'D5',
									name: 'D',
									spelling: 'D',
									letter: 'D',
									accidental: 0,
									octave: 5,
									midi: 74,
									pitchClass: 2,
									frequencyHz: 587.3295358348151,
									chordDegree: 7
								}
							],
							inversionNotes: [
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 5
								},
								{
									id: 'D5',
									name: 'D',
									spelling: 'D',
									letter: 'D',
									accidental: 0,
									octave: 5,
									midi: 74,
									pitchClass: 2,
									frequencyHz: 587.3295358348151,
									chordDegree: 7
								},
								{
									id: 'E5',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 5,
									midi: 76,
									pitchClass: 4,
									frequencyHz: 659.2551138257398,
									chordDegree: 1
								},
								{
									id: 'G#5',
									name: 'G#',
									spelling: 'G♯',
									letter: 'G',
									accidental: 1,
									octave: 5,
									midi: 80,
									pitchClass: 8,
									frequencyHz: 830.6093951598903,
									chordDegree: 3
								}
							],
							bassNoteId: 'B4'
						},
						presentedNotes: [
							{
								id: 'B4',
								name: 'B',
								spelling: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								midi: 71,
								pitchClass: 11,
								frequencyHz: 493.8833012561241,
								chordDegree: 5
							},
							{
								id: 'D5',
								name: 'D',
								spelling: 'D',
								letter: 'D',
								accidental: 0,
								octave: 5,
								midi: 74,
								pitchClass: 2,
								frequencyHz: 587.3295358348151,
								chordDegree: 7
							},
							{
								id: 'Eb5',
								name: 'Eb',
								spelling: 'E♭',
								letter: 'E',
								accidental: -1,
								octave: 5,
								midi: 75,
								pitchClass: 3,
								frequencyHz: 622.2539674441618,
								chordDegree: 1
							},
							{
								id: 'G#5',
								name: 'G#',
								spelling: 'G♯',
								letter: 'G',
								accidental: 1,
								octave: 5,
								midi: 80,
								pitchClass: 8,
								frequencyHz: 830.6093951598903,
								chordDegree: 3
							}
						],
						wrongNoteId: 'Eb5',
						choices: [
							{
								id: 'Db5',
								name: 'Db',
								spelling: 'D♭',
								letter: 'D',
								accidental: -1,
								octave: 5,
								midi: 73,
								pitchClass: 1,
								frequencyHz: 554.3652619537442,
								chordDegree: 7
							},
							{
								id: 'E5',
								name: 'E',
								spelling: 'E',
								letter: 'E',
								accidental: 0,
								octave: 5,
								midi: 76,
								pitchClass: 4,
								frequencyHz: 659.2551138257398,
								chordDegree: 1
							},
							{
								id: 'Dbb5',
								name: 'Dbb',
								spelling: 'D♭♭',
								letter: 'D',
								accidental: -2,
								octave: 5,
								midi: 72,
								pitchClass: 0,
								frequencyHz: 523.2511306011972,
								chordDegree: 7
							},
							{
								id: 'D#5',
								name: 'D#',
								spelling: 'D♯',
								letter: 'D',
								accidental: 1,
								octave: 5,
								midi: 75,
								pitchClass: 3,
								frequencyHz: 622.2539674441618,
								chordDegree: 7
							}
						]
					},
					messageKey: 'content_stmt_one_note_in_this_chord_is_wrong_fix_it_s_6837ecc8'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'E5'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'E',
					type: 'dominant7',
					inversion: 2,
					symbol: 'E7',
					wrongNoteId: 'Eb5',
					kind: 'choice',
					options: [
						{
							id: 'Db5',
							text: 'D♭5',
							messageKey: 'content_opt_d_5_5bcd61e4'
						},
						{
							id: 'E5',
							text: 'E5',
							messageKey: 'content_opt_e5_9a86054e'
						},
						{
							id: 'Dbb5',
							text: 'D♭♭5',
							messageKey: 'content_opt_d_5_09bc370f'
						},
						{
							id: 'D#5',
							text: 'D♯5',
							messageKey: 'content_opt_d_5_6d225c3b'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'chords-fix-2-C/major7/3-G#5',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'fix',
				statement: {
					text: 'One note in this chord is wrong. Fix it so it matches C major 7, third inversion.',
					payload: {
						kind: 'fix-chord',
						target: {
							root: 'C',
							rootSpelling: 'C',
							rootOctave: 4,
							type: 'major7',
							family: 'seventh',
							symbol: 'Cmaj7',
							inversion: 3,
							notes: [
								{
									id: 'C4',
									name: 'C',
									spelling: 'C',
									letter: 'C',
									accidental: 0,
									octave: 4,
									midi: 60,
									pitchClass: 0,
									frequencyHz: 261.6255653005986,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G4',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 4,
									midi: 67,
									pitchClass: 7,
									frequencyHz: 391.99543598174927,
									chordDegree: 5
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 7
								}
							],
							inversionNotes: [
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 7
								},
								{
									id: 'C5',
									name: 'C',
									spelling: 'C',
									letter: 'C',
									accidental: 0,
									octave: 5,
									midi: 72,
									pitchClass: 0,
									frequencyHz: 523.2511306011972,
									chordDegree: 1
								},
								{
									id: 'E5',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 5,
									midi: 76,
									pitchClass: 4,
									frequencyHz: 659.2551138257398,
									chordDegree: 3
								},
								{
									id: 'G5',
									name: 'G',
									spelling: 'G',
									letter: 'G',
									accidental: 0,
									octave: 5,
									midi: 79,
									pitchClass: 7,
									frequencyHz: 783.9908719634985,
									chordDegree: 5
								}
							],
							bassNoteId: 'B4'
						},
						presentedNotes: [
							{
								id: 'B4',
								name: 'B',
								spelling: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								midi: 71,
								pitchClass: 11,
								frequencyHz: 493.8833012561241,
								chordDegree: 7
							},
							{
								id: 'C5',
								name: 'C',
								spelling: 'C',
								letter: 'C',
								accidental: 0,
								octave: 5,
								midi: 72,
								pitchClass: 0,
								frequencyHz: 523.2511306011972,
								chordDegree: 1
							},
							{
								id: 'E5',
								name: 'E',
								spelling: 'E',
								letter: 'E',
								accidental: 0,
								octave: 5,
								midi: 76,
								pitchClass: 4,
								frequencyHz: 659.2551138257398,
								chordDegree: 3
							},
							{
								id: 'G#5',
								name: 'G#',
								spelling: 'G♯',
								letter: 'G',
								accidental: 1,
								octave: 5,
								midi: 80,
								pitchClass: 8,
								frequencyHz: 830.6093951598903,
								chordDegree: 5
							}
						],
						wrongNoteId: 'G#5',
						choices: [
							{
								id: 'C#5',
								name: 'C#',
								spelling: 'C♯',
								letter: 'C',
								accidental: 1,
								octave: 5,
								midi: 73,
								pitchClass: 1,
								frequencyHz: 554.3652619537442,
								chordDegree: 1
							},
							{
								id: 'G5',
								name: 'G',
								spelling: 'G',
								letter: 'G',
								accidental: 0,
								octave: 5,
								midi: 79,
								pitchClass: 7,
								frequencyHz: 783.9908719634985,
								chordDegree: 5
							},
							{
								id: 'B##4',
								name: 'B##',
								spelling: 'B♯♯',
								letter: 'B',
								accidental: 2,
								octave: 4,
								midi: 73,
								pitchClass: 1,
								frequencyHz: 554.3652619537442,
								chordDegree: 7
							},
							{
								id: 'Bb4',
								name: 'Bb',
								spelling: 'B♭',
								letter: 'B',
								accidental: -1,
								octave: 4,
								midi: 70,
								pitchClass: 10,
								frequencyHz: 466.1637615180899,
								chordDegree: 7
							}
						]
					},
					messageKey: 'content_stmt_one_note_in_this_chord_is_wrong_fix_it_s_417e3f26'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'G5'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'C',
					type: 'major7',
					inversion: 3,
					symbol: 'Cmaj7',
					wrongNoteId: 'G#5',
					kind: 'choice',
					options: [
						{
							id: 'C#5',
							text: 'C♯5',
							messageKey: 'content_opt_c_5_eee3479d'
						},
						{
							id: 'G5',
							text: 'G5',
							messageKey: 'content_opt_g5_75cc572d'
						},
						{
							id: 'B##4',
							text: 'B♯♯4',
							messageKey: 'content_opt_b_4_d247f473'
						},
						{
							id: 'Bb4',
							text: 'B♭4',
							messageKey: 'content_opt_b_4_3aaa8313'
						}
					],
					noteNameOptions: true
				}
			},
			{
				id: 'chords-fix-2-C#/minor7/0-G##4',
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'fix',
				statement: {
					text: 'One note in this chord is wrong. Fix it so it matches C♯ minor 7, root position.',
					payload: {
						kind: 'fix-chord',
						target: {
							root: 'C#',
							rootSpelling: 'C♯',
							rootOctave: 4,
							type: 'minor7',
							family: 'seventh',
							symbol: 'C#m7',
							inversion: 0,
							notes: [
								{
									id: 'C#4',
									name: 'C#',
									spelling: 'C♯',
									letter: 'C',
									accidental: 1,
									octave: 4,
									midi: 61,
									pitchClass: 1,
									frequencyHz: 277.1826309768721,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G#4',
									name: 'G#',
									spelling: 'G♯',
									letter: 'G',
									accidental: 1,
									octave: 4,
									midi: 68,
									pitchClass: 8,
									frequencyHz: 415.3046975799451,
									chordDegree: 5
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 7
								}
							],
							inversionNotes: [
								{
									id: 'C#4',
									name: 'C#',
									spelling: 'C♯',
									letter: 'C',
									accidental: 1,
									octave: 4,
									midi: 61,
									pitchClass: 1,
									frequencyHz: 277.1826309768721,
									chordDegree: 1
								},
								{
									id: 'E4',
									name: 'E',
									spelling: 'E',
									letter: 'E',
									accidental: 0,
									octave: 4,
									midi: 64,
									pitchClass: 4,
									frequencyHz: 329.6275569128699,
									chordDegree: 3
								},
								{
									id: 'G#4',
									name: 'G#',
									spelling: 'G♯',
									letter: 'G',
									accidental: 1,
									octave: 4,
									midi: 68,
									pitchClass: 8,
									frequencyHz: 415.3046975799451,
									chordDegree: 5
								},
								{
									id: 'B4',
									name: 'B',
									spelling: 'B',
									letter: 'B',
									accidental: 0,
									octave: 4,
									midi: 71,
									pitchClass: 11,
									frequencyHz: 493.8833012561241,
									chordDegree: 7
								}
							],
							bassNoteId: 'C#4'
						},
						presentedNotes: [
							{
								id: 'C#4',
								name: 'C#',
								spelling: 'C♯',
								letter: 'C',
								accidental: 1,
								octave: 4,
								midi: 61,
								pitchClass: 1,
								frequencyHz: 277.1826309768721,
								chordDegree: 1
							},
							{
								id: 'E4',
								name: 'E',
								spelling: 'E',
								letter: 'E',
								accidental: 0,
								octave: 4,
								midi: 64,
								pitchClass: 4,
								frequencyHz: 329.6275569128699,
								chordDegree: 3
							},
							{
								id: 'G##4',
								name: 'G##',
								spelling: 'G♯♯',
								letter: 'G',
								accidental: 2,
								octave: 4,
								midi: 69,
								pitchClass: 9,
								frequencyHz: 440,
								chordDegree: 5
							},
							{
								id: 'B4',
								name: 'B',
								spelling: 'B',
								letter: 'B',
								accidental: 0,
								octave: 4,
								midi: 71,
								pitchClass: 11,
								frequencyHz: 493.8833012561241,
								chordDegree: 7
							}
						],
						wrongNoteId: 'G##4',
						choices: [
							{
								id: 'E##4',
								name: 'E##',
								spelling: 'E♯♯',
								letter: 'E',
								accidental: 2,
								octave: 4,
								midi: 66,
								pitchClass: 6,
								frequencyHz: 369.9944227116344,
								chordDegree: 3
							},
							{
								id: 'Gb4',
								name: 'Gb',
								spelling: 'G♭',
								letter: 'G',
								accidental: -1,
								octave: 4,
								midi: 66,
								pitchClass: 6,
								frequencyHz: 369.9944227116344,
								chordDegree: 5
							},
							{
								id: 'G#4',
								name: 'G#',
								spelling: 'G♯',
								letter: 'G',
								accidental: 1,
								octave: 4,
								midi: 68,
								pitchClass: 8,
								frequencyHz: 415.3046975799451,
								chordDegree: 5
							},
							{
								id: 'Eb4',
								name: 'Eb',
								spelling: 'E♭',
								letter: 'E',
								accidental: -1,
								octave: 4,
								midi: 63,
								pitchClass: 3,
								frequencyHz: 311.1269837220809,
								chordDegree: 3
							}
						]
					},
					messageKey: 'content_stmt_one_note_in_this_chord_is_wrong_fix_it_s_091c3d07'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'G#4'
				},
				representations: ['keyboard', 'staff', 'degrees', 'audio'],
				parameters: {
					root: 'C#',
					type: 'minor7',
					inversion: 0,
					symbol: 'C#m7',
					wrongNoteId: 'G##4',
					kind: 'choice',
					options: [
						{
							id: 'E##4',
							text: 'E♯♯4',
							messageKey: 'content_opt_e_4_06141e57'
						},
						{
							id: 'Gb4',
							text: 'G♭4',
							messageKey: 'content_opt_g_4_c87cb3db'
						},
						{
							id: 'G#4',
							text: 'G♯4',
							messageKey: 'content_opt_g_4_ec54daec'
						},
						{
							id: 'Eb4',
							text: 'E♭4',
							messageKey: 'content_opt_e_4_34ca5c07'
						}
					],
					noteNameOptions: true
				}
			}
		]
	}
} satisfies TopicContentModule;
