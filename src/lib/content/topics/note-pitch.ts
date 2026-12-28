import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'note-pitch',
	parentId: 'notes',

	titleKey: 'topic_note_pitch',
	draft: true,
	activity: {
		id: 'activity-note-pitch',
		titleKey: 'activity_note_pitch_title',
		descriptionKey: 'activity_note_pitch_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false,
		keyboardNoteNames: false
	},
	steps: [
		{
			id: 'note-pitch-pitch-class-slider',
			title: {
				messageKey: 'notes_note_pitch_step_slider_title'
			},
			body: {
				messageKey: 'notes_note_pitch_step_slider_body'
			},
			instruction: {
				messageKey: 'notes_note_pitch_step_slider_instruction'
			},
			blocks: [
				{
					kind: 'pitch-class-slider'
				}
			],
			representations: ['keyboard', 'audio'],
			checkpoint: {
				action: {
					pitchClassCount: 12
				}
			}
		},
		{
			id: 'note-pitch-octave-match',
			title: {
				messageKey: 'notes_note_pitch_step_octave_title'
			},
			body: {
				messageKey: 'notes_note_pitch_step_octave_body'
			},
			instruction: {
				messageKey: 'notes_note_pitch_step_octave_instruction'
			},
			blocks: [
				{
					kind: 'octave-match-sliders',
					referenceNoteId: 'C4'
				}
			],
			representations: ['keyboard', 'audio'],
			checkpoint: {
				action: {
					octaveMatch: {
						referenceNoteId: 'C4',
						semitones: 12
					}
				}
			}
		},
		{
			id: 'note-pitch-keyboard-playground',
			title: {
				messageKey: 'notes_note_pitch_step_keyboard_title'
			},
			body: {
				messageKey: 'notes_note_pitch_step_keyboard_body'
			},
			instruction: {
				messageKey: 'notes_note_pitch_step_keyboard_instruction'
			},
			blocks: [
				{
					kind: 'keyboard-playground',
					startOctave: 4,
					octaves: 2,
					showNoteNames: false
				}
			],
			representations: ['keyboard', 'audio'],
			checkpoint: {
				action: {
					minDistinctNotes: 5,
					minOctaves: 2
				}
			}
		},
		{
			id: 'note-pitch-piano-roll-playground',
			title: {
				messageKey: 'notes_note_pitch_step_piano_roll_title'
			},
			body: {
				messageKey: 'notes_note_pitch_step_piano_roll_body'
			},
			instruction: {
				messageKey: 'notes_note_pitch_step_piano_roll_instruction'
			},
			blocks: [
				{
					kind: 'piano-roll-playground',
					startOctave: 4,
					octaves: 2,
					showNoteNames: false
				}
			],
			representations: ['piano-roll', 'audio'],
			checkpoint: {
				action: {
					minDistinctNotes: 5,
					minOctaves: 2
				}
			}
		},
		{
			id: 'note-pitch-movable-staff-note',
			title: {
				messageKey: 'notes_note_pitch_step_staff_title'
			},
			body: {
				messageKey: 'notes_note_pitch_step_staff_body'
			},
			instruction: {
				messageKey: 'notes_note_pitch_step_staff_instruction'
			},
			blocks: [
				{
					kind: 'movable-staff-note',
					initialNoteId: 'C4'
				}
			],
			representations: ['staff', 'audio'],
			checkpoint: {
				action: {
					minSemitoneDistance: 7
				}
			}
		}
	],
	quiz: {
		length: 3,
		difficulty: 'easy',
		kind: 'draft',
		questions: [
			{
				id: 'note-pitch-visual-higher-buttons-C4-A4',
				topicId: 'note-pitch',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'designate',
				format: 'discriminate',
				statement: {
					messageKey: 'notes_note_pitch_quiz_visual_higher_prompt'
				},
				expectedAnswer: {
					type: 'note-relation',
					value: 'higher'
				},
				representations: ['keyboard'],
				hint: {
					messageKey: 'notes_note_pitch_quiz_visual_higher_hint'
				},
				parameters: {
					kind: 'visual-comparison',
					referenceNoteId: 'C4',
					surface: 'buttons',
					showNoteNames: true,
					options: [
						{ id: 'C4', messageKey: 'content_opt_c4_aaa025b3' },
						{ id: 'A4', messageKey: 'content_opt_a4_de69a629' }
					]
				}
			},
			{
				id: 'note-pitch-visual-lower-buttons-E4-D4',
				topicId: 'note-pitch',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'designate',
				format: 'discriminate',
				statement: {
					messageKey: 'notes_note_pitch_quiz_visual_lower_prompt'
				},
				expectedAnswer: {
					type: 'note-relation',
					value: 'lower'
				},
				representations: ['keyboard'],
				hint: {
					messageKey: 'notes_note_pitch_quiz_visual_lower_hint'
				},
				parameters: {
					kind: 'visual-comparison',
					referenceNoteId: 'E4',
					surface: 'buttons',
					showNoteNames: true,
					options: [
						{ id: 'G4', messageKey: 'content_opt_g4_57c24c56' },
						{ id: 'D4', messageKey: 'content_opt_d4_0a7d078d' }
					]
				}
			},
			{
				id: 'note-pitch-visual-higher-keyboard-G4',
				topicId: 'note-pitch',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'designate',
				format: 'discriminate',
				statement: {
					messageKey: 'notes_note_pitch_quiz_visual_higher_prompt'
				},
				expectedAnswer: {
					type: 'note-relation',
					value: 'higher'
				},
				representations: ['keyboard'],
				hint: {
					messageKey: 'notes_note_pitch_quiz_visual_higher_hint'
				},
				parameters: {
					kind: 'visual-comparison',
					referenceNoteId: 'G4',
					surface: 'keyboard',
					showNoteNames: true,
					octaves: [4, 5]
				}
			},
			{
				id: 'note-pitch-construct-higher-C4',
				topicId: 'note-pitch',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					messageKey: 'notes_note_pitch_quiz_construction_higher_prompt'
				},
				expectedAnswer: {
					type: 'note-relation',
					value: 'higher'
				},
				representations: ['piano-roll'],
				answerControl: 'note-builder',
				hint: {
					messageKey: 'notes_note_pitch_quiz_construction_higher_hint'
				},
				parameters: {
					kind: 'note-construction',
					referenceNoteId: 'C4',
					promptNotes: ['C4'],
					octaves: [3, 4]
				}
			},
			{
				id: 'note-pitch-construct-lower-E4',
				topicId: 'note-pitch',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					messageKey: 'notes_note_pitch_quiz_construction_lower_prompt'
				},
				expectedAnswer: {
					type: 'note-relation',
					value: 'lower'
				},
				representations: ['piano-roll'],
				answerControl: 'note-builder',
				hint: {
					messageKey: 'notes_note_pitch_quiz_construction_lower_hint'
				},
				parameters: {
					kind: 'note-construction',
					referenceNoteId: 'E4',
					promptNotes: ['E4'],
					octaves: [3, 4]
				}
			},
			{
				id: 'note-pitch-construct-higher-D4',
				topicId: 'note-pitch',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'play',
				format: 'construct',
				statement: {
					messageKey: 'notes_note_pitch_quiz_construction_higher_prompt'
				},
				expectedAnswer: {
					type: 'note-relation',
					value: 'higher'
				},
				representations: ['piano-roll'],
				answerControl: 'note-builder',
				hint: {
					messageKey: 'notes_note_pitch_quiz_construction_higher_hint'
				},
				parameters: {
					kind: 'note-construction',
					referenceNoteId: 'D4',
					promptNotes: ['D4'],
					octaves: [3, 4]
				}
			},
			{
				id: 'note-pitch-auditory-first-A4-C4',
				topicId: 'note-pitch',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					messageKey: 'notes_note_pitch_quiz_auditory_prompt'
				},
				expectedAnswer: {
					type: 'auditory-comparison',
					value: 'first'
				},
				representations: ['audio'],
				hint: {
					messageKey: 'notes_note_pitch_quiz_auditory_hint'
				},
				parameters: {
					kind: 'auditory-comparison',
					firstNoteId: 'A4',
					secondNoteId: 'C4',
					options: [
						{ id: 'first', messageKey: 'quiz_answer_first' },
						{ id: 'second', messageKey: 'quiz_answer_second' },
						{ id: 'equal', messageKey: 'quiz_answer_equal' }
					]
				}
			},
			{
				id: 'note-pitch-auditory-second-C4-E4',
				topicId: 'note-pitch',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					messageKey: 'notes_note_pitch_quiz_auditory_prompt'
				},
				expectedAnswer: {
					type: 'auditory-comparison',
					value: 'second'
				},
				representations: ['audio'],
				hint: {
					messageKey: 'notes_note_pitch_quiz_auditory_hint'
				},
				parameters: {
					kind: 'auditory-comparison',
					firstNoteId: 'C4',
					secondNoteId: 'E4',
					options: [
						{ id: 'first', messageKey: 'quiz_answer_first' },
						{ id: 'second', messageKey: 'quiz_answer_second' },
						{ id: 'equal', messageKey: 'quiz_answer_equal' }
					]
				}
			},
			{
				id: 'note-pitch-auditory-equal-E4-E4',
				topicId: 'note-pitch',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					messageKey: 'notes_note_pitch_quiz_auditory_prompt'
				},
				expectedAnswer: {
					type: 'auditory-comparison',
					value: 'equal'
				},
				representations: ['audio'],
				hint: {
					messageKey: 'notes_note_pitch_quiz_auditory_hint'
				},
				parameters: {
					kind: 'auditory-comparison',
					firstNoteId: 'E4',
					secondNoteId: 'E4',
					options: [
						{ id: 'first', messageKey: 'quiz_answer_first' },
						{ id: 'second', messageKey: 'quiz_answer_second' },
						{ id: 'equal', messageKey: 'quiz_answer_equal' }
					]
				}
			},
			{
				id: 'note-pitch-auditory-first-G4-F#4',
				topicId: 'note-pitch',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate',
				statement: {
					messageKey: 'notes_note_pitch_quiz_auditory_prompt'
				},
				expectedAnswer: {
					type: 'auditory-comparison',
					value: 'first'
				},
				representations: ['audio'],
				hint: {
					messageKey: 'notes_note_pitch_quiz_auditory_hint'
				},
				parameters: {
					kind: 'auditory-comparison',
					firstNoteId: 'G4',
					secondNoteId: 'F#4',
					options: [
						{ id: 'first', messageKey: 'quiz_answer_first' },
						{ id: 'second', messageKey: 'quiz_answer_second' },
						{ id: 'equal', messageKey: 'quiz_answer_equal' }
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
