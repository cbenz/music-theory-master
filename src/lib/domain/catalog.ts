import {
	CHORDS_CONSTRUCT_LEVEL_ONE_GENERATOR_KEY,
	CHORDS_CONSTRUCT_LEVEL_TWO_GENERATOR_KEY,
	CHORDS_FIX_LEVEL_ONE_GENERATOR_KEY,
	CHORDS_FIX_LEVEL_TWO_GENERATOR_KEY,
	CHORDS_IDENTIFY_LEVEL_FOUR_GENERATOR_KEY,
	CHORDS_IDENTIFY_LEVEL_ONE_GENERATOR_KEY,
	CHORDS_IDENTIFY_LEVEL_THREE_GENERATOR_KEY,
	CHORDS_IDENTIFY_LEVEL_TWO_GENERATOR_KEY,
	COMPARE_PITCH_GENERATOR_KEY,
	INTERVALS_COMPARE_LEVEL_FOUR_GENERATOR_KEY,
	INTERVALS_COMPARE_LEVEL_ONE_GENERATOR_KEY,
	INTERVALS_COMPARE_LEVEL_TWO_GENERATOR_KEY,
	INTERVALS_COMPARE_LEVEL_THREE_GENERATOR_KEY,
	INTERVALS_CONSTRUCT_LEVEL_ONE_GENERATOR_KEY,
	INTERVALS_CONSTRUCT_LEVEL_TWO_GENERATOR_KEY,
	INTERVALS_CONSTRUCT_LEVEL_THREE_GENERATOR_KEY,
	INTERVALS_IDENTIFY_LEVEL_FOUR_GENERATOR_KEY,
	INTERVALS_IDENTIFY_LEVEL_ONE_GENERATOR_KEY,
	INTERVALS_IDENTIFY_LEVEL_THREE_GENERATOR_KEY,
	INTERVALS_IDENTIFY_LEVEL_TWO_GENERATOR_KEY,
	NOTE_NAMES_CONSTRUCT_GENERATOR_KEY,
	NOTE_NAMES_IDENTIFY_GENERATOR_KEY,
	NOTE_NAMES_IDENTIFY_LEVEL_TWO_GENERATOR_KEY,
	SOUND_ACOUSTICS_IDENTIFY_LEVEL_ONE_GENERATOR_KEY,
	createTopicRecapQuestionGenerator,
	getQuestionGenerator,
	quizGeneratorKey,
	registerQuestionGenerator
} from './question-generators';
import { isNonStaffRepresentation, isRepresentation } from './representations';
import type {
	Activity,
	ContentCatalog,
	ExploreActivity,
	Layer,
	LayerFilter,
	QuizActivity,
	Series,
	Step,
	Topic,
	TutorialActivity,
	ValidationIssue
} from './types';

export const LAYERS: readonly Layer[] = ['physical', 'psychoacoustic', 'cultural'];

export function isLayer(value: unknown): value is Layer {
	return typeof value === 'string' && (LAYERS as readonly string[]).includes(value);
}

const ROOT_TOPICS: Topic[] = [
	{
		id: 'sound-acoustics',
		title: 'Sound & acoustics',
		titleKey: 'topic_sound_acoustics',
		layers: []
	},
	{ id: 'notes-notation', title: 'Notes & notation', titleKey: 'topic_notes_notation', layers: [] },
	{ id: 'rhythm-meter', title: 'Rhythm & meter', titleKey: 'topic_rhythm_meter', layers: [] },
	{ id: 'intervals', title: 'Intervals', titleKey: 'topic_intervals', layers: [] },
	{ id: 'scales-keys', title: 'Scales & keys', titleKey: 'topic_scales_keys', layers: [] },
	{ id: 'chords', title: 'Chords', titleKey: 'topic_chords', layers: [] },
	{
		id: 'harmony-progressions',
		title: 'Harmony & progressions',
		titleKey: 'topic_harmony_progressions',
		layers: []
	}
];

const FREQUENCY_TOPIC: Topic = {
	id: 'frequency',
	parentId: 'sound-acoustics',
	title: 'Frequency',
	titleKey: 'topic_frequency',
	layers: []
};

const NOTE_NAMES_TOPIC: Topic = {
	id: 'note-names',
	parentId: 'notes-notation',
	title: 'Note names',
	titleKey: 'topic_note_names',
	layers: [],
	tradition: 'western-common-practice'
};

const FREQUENCY_EXPLORE: ExploreActivity = {
	kind: 'explore',
	id: 'explore-frequency',
	titleKey: 'activity_explore_frequency',
	descriptionKey: 'explore_frequency_description',
	topicId: 'frequency',
	layer: 'physical',
	toolId: 'frequency',
	representations: {
		default: 'waveform',
		allowed: ['waveform', 'spectrum', 'audio']
	},
	requiresNotation: false
};

const NOTE_NAMES_EXPLORE: ExploreActivity = {
	kind: 'explore',
	id: 'explore-note-names',
	titleKey: 'activity_explore_note_names',
	descriptionKey: 'explore_note_names_description',
	topicId: 'note-names',
	layer: 'cultural',
	tradition: 'western-common-practice',
	toolId: 'note-names',
	representations: {
		default: 'keyboard',
		allowed: ['keyboard', 'staff', 'degrees', 'grid']
	},
	requiresNotation: false
};

const NOTE_REPRESENTATIONS_EXPLORE: ExploreActivity = {
	kind: 'explore',
	id: 'explore-note-representations',
	titleKey: 'activity_explore_note_representations',
	descriptionKey: 'explore_note_representations_description',
	topicId: 'note-names',
	layer: 'cultural',
	toolId: 'note-names',
	representations: {
		default: 'keyboard',
		allowed: ['keyboard', 'grid', 'staff', 'degrees']
	},
	requiresNotation: false
};

const NOTE_NAMES_TUTORIAL: TutorialActivity = {
	kind: 'tutorial',
	id: 'tutorial-note-names',
	titleKey: 'activity_tutorial_note_names',
	descriptionKey: 'tutorial_note_names_description',
	topicId: 'note-names',
	layer: 'cultural',
	tradition: 'western-common-practice',
	level: 1,
	representations: {
		default: 'staff',
		allowed: ['staff', 'keyboard', 'degrees', 'grid']
	},
	requiresNotation: false,
	steps: [
		{
			id: 'note-names-step-1',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_note_names_step_1_text',
					content:
						'In Western common-practice music, the seven note names C, D, E, F, G, A and B repeat across octaves. Other traditions use different names and tuning systems.'
				},
				{ kind: 'note', noteId: 'C4' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'note-names-q1',
						topicId: 'note-names',
						layer: 'cultural',
						tradition: 'western-common-practice',
						skill: 'identify',
						statement: {
							text: 'Which note name comes right after C?',
							payload: {
								options: [
									{ id: 'D', text: 'D' },
									{ id: 'E', text: 'E' },
									{ id: 'G', text: 'G' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'D' },
						representations: {
							default: 'keyboard',
							allowed: ['keyboard', 'staff', 'degrees']
						}
					}
				]
			}
		},
		{
			id: 'note-names-step-2',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_note_names_step_2_text',
					content:
						'On a treble-clef staff, the lines from bottom to top are E, G, B, D and F, and the spaces are F, A, C and E. Switch the representation to compare the staff with the keyboard or the scale degrees.'
				},
				{ kind: 'note', noteId: 'E4' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'note-names-q2',
						topicId: 'note-names',
						layer: 'cultural',
						tradition: 'western-common-practice',
						skill: 'identify',
						statement: {
							text: 'On the treble staff, which note sits on the bottom line?',
							payload: {
								options: [
									{ id: 'E', text: 'E' },
									{ id: 'F', text: 'F' },
									{ id: 'G', text: 'G' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'E' },
						representations: {
							default: 'staff',
							allowed: ['staff', 'keyboard', 'degrees']
						}
					}
				]
			}
		},
		{
			id: 'note-names-step-3',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_note_names_step_3_text',
					content:
						'Scale degrees number the notes of a major scale from 1 to 7. In C major, C is 1 (do), D is 2 (re), E is 3 (mi), F is 4 (fa), G is 5 (sol), A is 6 (la) and B is 7 (si).'
				},
				{ kind: 'note', noteId: 'G4' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'note-names-q3',
						topicId: 'note-names',
						layer: 'cultural',
						tradition: 'western-common-practice',
						skill: 'identify',
						statement: {
							text: 'In C major, which scale degree is G?',
							payload: {
								options: [
									{ id: '4', text: '4' },
									{ id: '5', text: '5' },
									{ id: '6', text: '6' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: '5' },
						representations: {
							default: 'degrees',
							allowed: ['degrees', 'keyboard', 'staff']
						}
					}
				]
			}
		},
		{
			id: 'note-names-step-4',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_note_names_step_4_text',
					content:
						'You can now name notes on the staff, on the keyboard and by scale degree. Keep exploring the same note across the three representations, and listen to its pitch as you go.'
				},
				{ kind: 'note', noteId: 'A4' }
			]
		}
	]
};

const VIBRATION_TO_PITCH_TUTORIAL: TutorialActivity = {
	kind: 'tutorial',
	id: 'tutorial-vibration-to-pitch',
	titleKey: 'activity_tutorial_vibration_to_pitch',
	descriptionKey: 'tutorial_vibration_description',
	topicId: 'sound-acoustics',
	layer: 'physical',
	level: 1,
	representations: {
		default: 'audio',
		allowed: ['audio']
	},
	requiresNotation: false,
	steps: [
		{
			id: 'vibration',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_vibration_step_vibration_text',
					content:
						'Every sound starts with a vibration. A drum skin, a guitar string or a column of air moves back and forth and pushes the air around it. Play the oscillator below: move the frequency and listen to how the vibration becomes a sound.'
				},
				{
					kind: 'oscillator',
					frequency: 220,
					minFrequency: 100,
					maxFrequency: 880
				}
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'vibration-q1',
						topicId: 'sound-acoustics',
						layer: 'physical',
						skill: 'identify',
						statement: {
							text: 'What does a vibrating guitar string do to the air around it?',
							payload: {
								options: [
									{ id: 'pushes-air', text: 'It pushes the air back and forth' },
									{ id: 'leaves-air-still', text: 'It leaves the air still' },
									{ id: 'removes-air', text: 'It removes the air around it' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'pushes-air' },
						representations: { default: 'audio', allowed: ['audio', 'waveform'] }
					},
					{
						id: 'vibration-q2',
						topicId: 'sound-acoustics',
						layer: 'physical',
						skill: 'identify',
						statement: {
							text: 'A string vibrates faster. What happens to the pitch you hear?',
							payload: {
								options: [
									{ id: 'higher-pitch', text: 'The pitch sounds higher' },
									{ id: 'lower-pitch', text: 'The pitch sounds lower' },
									{ id: 'same-pitch', text: 'The pitch stays the same' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'higher-pitch' },
						representations: { default: 'audio', allowed: ['audio', 'waveform'] }
					}
				]
			}
		},
		{
			id: 'frequency',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_vibration_step_frequency_text',
					content:
						'Frequency is the number of vibrations per second, measured in hertz (Hz). Doubling the number of vibrations produces a wave that repeats twice as fast. Try 220 Hz, then 440 Hz, then 880 Hz: each doubling is one octave higher.'
				},
				{
					kind: 'oscillator',
					frequency: 440,
					minFrequency: 110,
					maxFrequency: 1760
				}
			]
		},
		{
			id: 'pitch',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_vibration_step_pitch_text',
					content:
						'Our ear hears frequency as pitch: more vibrations per second sound higher, fewer sound lower. That is why a short flute sounds bright and high while a large drum sounds deep and low. Listen to one last time and notice where the pitch sits.'
				},
				{
					kind: 'oscillator',
					frequency: 880,
					minFrequency: 220,
					maxFrequency: 1760
				}
			]
		}
	]
};

const SOUND_COLOUR_TUTORIAL: TutorialActivity = {
	kind: 'tutorial',
	id: 'tutorial-sound-colour',
	topicId: 'sound-acoustics',
	layer: 'physical',
	titleKey: 'activity_tutorial_sound_colour',
	descriptionKey: 'tutorial_sound_colour_description',
	level: 2,
	representations: {
		default: 'waveform',
		allowed: ['waveform', 'spectrum', 'audio']
	},
	requiresNotation: false,
	steps: [
		{
			id: 'sound-colour-amplitude-timbre',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_sound_colour_step_amplitude_text',
					content:
						'Amplitude is how far the air moves back and forth, and we hear it as loudness. Timbre is what makes a piano and a flute sound different even when they play the same pitch: their waveforms have different shapes. Play the oscillator, change its waveform and amplitude, and watch the waveform and spectrum change with the sound.'
				},
				{ kind: 'sound-lab', mode: 'timbre', frequencyA: 220, frequencyB: 440 }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'sound-colour-q1',
						topicId: 'sound-acoustics',
						layer: 'physical',
						skill: 'identify',
						statement: {
							text: 'What changes when you increase the amplitude of a sound wave?',
							messageKey: 'mini_quiz_sound_colour_q1',
							payload: {
								options: [
									{
										id: 'louder',
										text: 'It sounds louder',
										messageKey: 'mini_quiz_sound_colour_q1_louder'
									},
									{
										id: 'higher',
										text: 'It sounds higher',
										messageKey: 'mini_quiz_sound_colour_q1_higher'
									},
									{
										id: 'longer',
										text: 'It lasts longer',
										messageKey: 'mini_quiz_sound_colour_q1_longer'
									}
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'louder' },
						representations: {
							default: 'waveform',
							allowed: ['waveform', 'spectrum', 'audio']
						}
					}
				]
			}
		},
		{
			id: 'sound-colour-harmonics',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_sound_colour_step_harmonics_text',
					content:
						'Most musical sounds contain a fundamental frequency plus harmonics at whole-number multiples of it (2x, 3x, 4x...). The spectrum shows those harmonics as separate peaks, and the balance between them shapes the timbre. Compare a sine wave, which has a single peak, with a sawtooth wave, which spreads energy across many harmonics.'
				},
				{ kind: 'sound-lab', mode: 'harmonics', frequencyA: 220, frequencyB: 440 }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'sound-colour-q2',
						topicId: 'sound-acoustics',
						layer: 'physical',
						skill: 'identify',
						statement: {
							text: 'What are the harmonics of a periodic sound?',
							messageKey: 'mini_quiz_sound_colour_q2',
							payload: {
								options: [
									{
										id: 'multiples',
										text: 'Whole-number multiples of the fundamental',
										messageKey: 'mini_quiz_sound_colour_q2_multiples'
									},
									{
										id: 'random',
										text: 'Random frequencies unrelated to the fundamental',
										messageKey: 'mini_quiz_sound_colour_q2_random'
									},
									{
										id: 'subharmonics',
										text: 'Only frequencies below the fundamental',
										messageKey: 'mini_quiz_sound_colour_q2_subharmonics'
									}
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'multiples' },
						representations: {
							default: 'waveform',
							allowed: ['waveform', 'spectrum', 'audio']
						}
					}
				]
			}
		},
		{
			id: 'sound-colour-interference',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_sound_colour_step_interference_text',
					content:
						'Play two oscillators at once. When their frequencies are close, the waves drift in and out of phase: they add together and cancel, and you hear slow beating. This interference is the physical reason two mistuned strings sound rough. Move one oscillator slightly and watch the combined waveform and spectrum change.'
				},
				{ kind: 'sound-lab', mode: 'interference', frequencyA: 440, frequencyB: 444 }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'sound-colour-q3',
						topicId: 'sound-acoustics',
						layer: 'physical',
						skill: 'identify',
						statement: {
							text: 'Two oscillators at slightly different frequencies play together. What do you hear?',
							messageKey: 'mini_quiz_sound_colour_q3',
							payload: {
								options: [
									{
										id: 'beating',
										text: 'Slow beating from interference',
										messageKey: 'mini_quiz_sound_colour_q3_beating'
									},
									{
										id: 'silence',
										text: 'Silence',
										messageKey: 'mini_quiz_sound_colour_q3_silence'
									},
									{
										id: 'pure',
										text: 'One completely steady pitch',
										messageKey: 'mini_quiz_sound_colour_q3_pure'
									}
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'beating' },
						representations: {
							default: 'waveform',
							allowed: ['waveform', 'spectrum', 'audio']
						}
					}
				]
			}
		}
	]
};

const SOUND_ACOUSTICS_IDENTIFY_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-sound-acoustics-identify-1',
	titleKey: 'activity_quiz_sound_acoustics_identify_1',
	descriptionKey: 'quiz_sound_acoustics_identify_description',
	topicId: 'sound-acoustics',
	layer: 'physical',
	skill: 'identify',
	level: 1,
	generator: getQuestionGenerator(SOUND_ACOUSTICS_IDENTIFY_LEVEL_ONE_GENERATOR_KEY),
	representations: {
		default: 'audio',
		allowed: ['audio', 'waveform', 'spectrum']
	},
	requiresNotation: false
};

const EXPLORE_INTERFERENCE: ExploreActivity = {
	kind: 'explore',
	id: 'explore-interference',
	titleKey: 'activity_explore_interference',
	descriptionKey: 'explore_interference_description',
	topicId: 'sound-acoustics',
	layer: 'physical',
	toolId: 'interference',
	representations: {
		default: 'waveform',
		allowed: ['waveform', 'spectrum', 'audio']
	},
	requiresNotation: false
};

const EXPLORE_TIMBRE: ExploreActivity = {
	kind: 'explore',
	id: 'explore-timbre',
	titleKey: 'activity_explore_timbre',
	descriptionKey: 'explore_timbre_description',
	topicId: 'sound-acoustics',
	layer: 'physical',
	toolId: 'timbre',
	representations: {
		default: 'waveform',
		allowed: ['waveform', 'spectrum', 'audio']
	},
	requiresNotation: false
};

const NOTE_NAMES_IDENTIFY_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-note-names-identify-1',
	titleKey: 'activity_quiz_note_names_identify_1',
	descriptionKey: 'quiz_note_names_identify_description',
	topicId: 'note-names',
	layer: 'cultural',
	tradition: 'western-common-practice',
	skill: 'identify',
	level: 1,
	generator: getQuestionGenerator(NOTE_NAMES_IDENTIFY_GENERATOR_KEY),
	representations: {
		default: 'keyboard',
		allowed: ['keyboard', 'staff', 'degrees', 'grid', 'fretboard']
	},
	keyboardNoteNames: false,
	requiresNotation: false
};

const NOTE_NAMES_IDENTIFY_STAFF_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-note-names-identify-2',
	titleKey: 'activity_quiz_note_names_identify_2',
	descriptionKey: 'quiz_note_names_staff_description',
	topicId: 'note-names',
	layer: 'cultural',
	tradition: 'western-common-practice',
	skill: 'identify',
	level: 2,
	generator: getQuestionGenerator(NOTE_NAMES_IDENTIFY_LEVEL_TWO_GENERATOR_KEY),
	representations: {
		default: 'staff',
		allowed: ['staff']
	},
	keyboardNoteNames: false,
	requiresNotation: true
};

const NOTE_NAMES_CONSTRUCT_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-note-names-construct-1',
	titleKey: 'activity_quiz_note_names_construct_1',
	descriptionKey: 'quiz_note_names_construct_description',
	topicId: 'note-names',
	layer: 'cultural',
	tradition: 'western-common-practice',
	skill: 'construct',
	level: 1,
	generator: getQuestionGenerator(NOTE_NAMES_CONSTRUCT_GENERATOR_KEY),
	representations: {
		default: 'keyboard',
		allowed: ['keyboard', 'staff', 'degrees', 'grid', 'fretboard']
	},
	keyboardNoteNames: false,
	requiresNotation: false
};

const STAFF_READING_TUTORIAL: TutorialActivity = {
	kind: 'tutorial',
	id: 'tutorial-staff-reading',
	titleKey: 'activity_tutorial_staff_reading',
	descriptionKey: 'tutorial_staff_reading_description',
	topicId: 'note-names',
	layer: 'cultural',
	tradition: 'western-common-practice',
	level: 2,
	representations: {
		default: 'staff',
		allowed: ['staff', 'keyboard', 'grid', 'fretboard', 'degrees', 'chromatic-circle', 'solfege']
	},
	requiresNotation: false,
	steps: [
		{
			id: 'staff-reading-clefs',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_staff_reading_step_clefs_text',
					content:
						'A clef tells you which pitches the staff lines represent. The treble clef places G4 on the second line from the bottom; the bass clef places F3 on the second line from the top. Notes outside the five lines use short ledger lines, like middle C (C4) on a ledger line below the treble staff and above the bass staff.'
				},
				{ kind: 'note', noteId: 'C4' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'staff-reading-q1',
						topicId: 'note-names',
						layer: 'cultural',
						tradition: 'western-common-practice',
						skill: 'identify',
						statement: {
							text: 'Which pitch does the treble clef place on the second line from the bottom?',
							messageKey: 'mini_quiz_staff_reading_q1',
							payload: {
								options: [
									{ id: 'G4', text: 'G4', messageKey: 'mini_quiz_staff_reading_q1_g4' },
									{ id: 'E4', text: 'E4', messageKey: 'mini_quiz_staff_reading_q1_e4' },
									{ id: 'C4', text: 'C4', messageKey: 'mini_quiz_staff_reading_q1_c4' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'G4' },
						representations: {
							default: 'staff',
							allowed: ['staff', 'keyboard', 'degrees']
						}
					}
				]
			}
		},
		{
			id: 'staff-reading-accidentals',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_staff_reading_step_accidentals_text',
					content:
						'An accidental changes a note by a semitone. A sharp (♯) raises the written note by one semitone, a flat (♭) lowers it by one semitone, and a natural (♮) cancels an earlier alteration. For example, F sharp is one semitone higher than F natural. Compare the keyboard and the staff to see how the same key can also be spelled as G flat.'
				},
				{ kind: 'note', noteId: 'F4' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'staff-reading-q2',
						topicId: 'note-names',
						layer: 'cultural',
						tradition: 'western-common-practice',
						skill: 'identify',
						statement: {
							text: 'What does a sharp sign do to the written note?',
							messageKey: 'mini_quiz_staff_reading_q2',
							payload: {
								options: [
									{
										id: 'raises',
										text: 'Raises it by one semitone',
										messageKey: 'mini_quiz_staff_reading_q2_raises'
									},
									{
										id: 'lowers',
										text: 'Lowers it by one semitone',
										messageKey: 'mini_quiz_staff_reading_q2_lowers'
									},
									{
										id: 'octave',
										text: 'Raises it by one octave',
										messageKey: 'mini_quiz_staff_reading_q2_octave'
									}
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'raises' },
						representations: {
							default: 'staff',
							allowed: ['staff', 'keyboard', 'degrees']
						}
					}
				]
			}
		},
		{
			id: 'staff-reading-note-values',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_staff_reading_step_note_values_text',
					content:
						'Note values tell you how long a note lasts, not how high it is. A whole note lasts as long as two half notes, four quarter notes or eight eighth notes. A dot adds half the note value again, so a dotted half note equals three quarter notes. The relative lengths stay the same in every tempo.'
				},
				{ kind: 'note', noteId: 'G4' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'staff-reading-q3',
						topicId: 'note-names',
						layer: 'cultural',
						tradition: 'western-common-practice',
						skill: 'identify',
						statement: {
							text: 'How many quarter notes equal one half note?',
							messageKey: 'mini_quiz_staff_reading_q3',
							payload: {
								options: [
									{ id: '2', text: '2', messageKey: 'mini_quiz_staff_reading_q3_2' },
									{ id: '3', text: '3', messageKey: 'mini_quiz_staff_reading_q3_3' },
									{ id: '4', text: '4', messageKey: 'mini_quiz_staff_reading_q3_4' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: '2' },
						representations: {
							default: 'staff',
							allowed: ['staff', 'keyboard', 'degrees']
						}
					}
				]
			}
		}
	]
};

const SOUND_ACOUSTICS_COMPARE_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-sound-acoustics-compare-1',
	titleKey: 'activity_quiz_sound_acoustics_compare_1',
	descriptionKey: 'quiz_compare_description',
	topicId: 'sound-acoustics',
	layer: 'psychoacoustic',
	skill: 'compare',
	level: 1,
	generator: getQuestionGenerator(COMPARE_PITCH_GENERATOR_KEY),
	representations: {
		default: 'audio',
		allowed: ['audio']
	},
	requiresNotation: false
};

export const SOUND_ACOUSTICS_RECAP_GENERATOR_KEY = quizGeneratorKey(
	'sound-acoustics',
	undefined,
	undefined
);

function collectTopicScopeActivities(
	catalog: ContentCatalog,
	topicId: string,
	seen: Set<string>,
	collected: Activity[]
): void {
	if (seen.has(topicId)) return;
	seen.add(topicId);
	collected.push(...getTopicActivities(catalog, topicId));
	for (const child of getChildTopics(catalog, topicId)) {
		collectTopicScopeActivities(catalog, child.id, seen, collected);
	}
}

/**
 * Sound & acoustics Topic quiz sources: every regular quiz in the Topic's
 * subtree, matching the scope used for Topic completion. Recap quizzes are
 * filtered out by the generator to prevent recursion.
 */
function getSoundAcousticsQuizSources(): QuizActivity[] {
	const activities: Activity[] = [];
	collectTopicScopeActivities(contentCatalog, 'sound-acoustics', new Set(), activities);
	return activities.filter(
		(activity): activity is QuizActivity => activity.kind === 'quiz' && activity.recap !== true
	);
}

const generateSoundAcousticsRecapQuestions = createTopicRecapQuestionGenerator(
	getSoundAcousticsQuizSources
);

registerQuestionGenerator(
	SOUND_ACOUSTICS_RECAP_GENERATOR_KEY,
	generateSoundAcousticsRecapQuestions
);

export const NOTES_NOTATION_RECAP_GENERATOR_KEY = quizGeneratorKey(
	'notes-notation',
	undefined,
	undefined
);

function getNotesNotationQuizSources(): QuizActivity[] {
	const activities: Activity[] = [];
	collectTopicScopeActivities(contentCatalog, 'notes-notation', new Set(), activities);
	return activities.filter(
		(activity): activity is QuizActivity => activity.kind === 'quiz' && activity.recap !== true
	);
}

const generateNotesNotationRecapQuestions = createTopicRecapQuestionGenerator(
	getNotesNotationQuizSources
);

registerQuestionGenerator(NOTES_NOTATION_RECAP_GENERATOR_KEY, generateNotesNotationRecapQuestions);

const CHORDS_TUTORIAL: TutorialActivity = {
	kind: 'tutorial',
	id: 'tutorial-chords',
	titleKey: 'activity_tutorial_chords',
	descriptionKey: 'tutorial_chords_description',
	topicId: 'chords',
	layer: 'cultural',
	tradition: 'western-common-practice',
	level: 1,
	representations: {
		default: 'keyboard',
		allowed: ['keyboard', 'staff', 'degrees', 'audio']
	},
	requiresNotation: false,
	steps: [
		{
			id: 'chords-step-1',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_chords_step_1_text',
					content:
						'A chord is a set of notes that sound together. A triad stacks two thirds on top of a root, for example C, E and G for C major, or A, C and E for A minor. Listen to both and notice the different colour.'
				},
				{ kind: 'chord', symbol: 'C' },
				{ kind: 'chord', symbol: 'Am' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'chords-q1',
						topicId: 'chords',
						layer: 'cultural',
						tradition: 'western-common-practice',
						skill: 'identify',
						statement: {
							text: 'Which notes make up a C major triad?',
							payload: {
								options: [
									{ id: 'c-e-g', text: 'C, E, G' },
									{ id: 'c-eb-g', text: 'C, E♭, G' },
									{ id: 'c-e-gb', text: 'C, E, G♭' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'c-e-g' },
						representations: {
							default: 'keyboard',
							allowed: ['keyboard', 'staff', 'degrees', 'audio']
						}
					}
				]
			}
		},
		{
			id: 'chords-step-2',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_chords_step_2_text',
					content:
						'Triads come in four qualities. Major and minor are the most common; diminished has a narrow fifth and augmented a wide fifth. Compare B diminished (B, D, F) with F augmented (F, A, C♯), and keep the spelling of every note.'
				},
				{ kind: 'chord', symbol: 'Bdim' },
				{ kind: 'chord', symbol: 'Faug' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'chords-q2',
						topicId: 'chords',
						layer: 'cultural',
						tradition: 'western-common-practice',
						skill: 'identify',
						statement: {
							text: 'Which interval separates the root and the fifth of a diminished triad?',
							payload: {
								options: [
									{ id: 'diminished-fifth', text: 'A diminished fifth' },
									{ id: 'perfect-fifth', text: 'A perfect fifth' },
									{ id: 'augmented-fifth', text: 'An augmented fifth' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'diminished-fifth' },
						representations: {
							default: 'keyboard',
							allowed: ['keyboard', 'staff', 'degrees', 'audio']
						}
					}
				]
			}
		},
		{
			id: 'chords-step-3',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_chords_step_3_text',
					content:
						'Add a seventh on top of a triad and you get a seventh chord. The main four are major seventh, dominant seventh, minor seventh and half-diminished seventh. Listen to C major seventh, G dominant seventh and D minor seventh.'
				},
				{ kind: 'chord', symbol: 'Cmaj7' },
				{ kind: 'chord', symbol: 'G7' },
				{ kind: 'chord', symbol: 'Dm7' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'chords-q3',
						topicId: 'chords',
						layer: 'cultural',
						tradition: 'western-common-practice',
						skill: 'identify',
						statement: {
							text: 'Which chord symbol names a dominant seventh chord?',
							payload: {
								options: [
									{ id: 'g7', text: 'G7' },
									{ id: 'gmaj7', text: 'Gmaj7' },
									{ id: 'gm7', text: 'Gm7' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'g7' },
						representations: {
							default: 'keyboard',
							allowed: ['keyboard', 'staff', 'degrees', 'audio']
						}
					}
				]
			}
		},
		{
			id: 'chords-step-4',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_chords_step_4_text',
					content:
						'An inversion moves the lowest note up an octave while keeping the same chord. C major in first inversion has E in the bass and is written C/E; in second inversion G is in the bass and it is written C/G. Flip through the inversions and listen to how the bass changes.'
				},
				{ kind: 'chord', symbol: 'C/E' },
				{ kind: 'chord', symbol: 'C/G' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'chords-q4',
						topicId: 'chords',
						layer: 'cultural',
						tradition: 'western-common-practice',
						skill: 'identify',
						statement: {
							text: 'In the first inversion of a C major triad, which note is in the bass?',
							payload: {
								options: [
									{ id: 'e', text: 'E' },
									{ id: 'g', text: 'G' },
									{ id: 'c', text: 'C' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'e' },
						representations: {
							default: 'keyboard',
							allowed: ['keyboard', 'staff', 'degrees', 'audio']
						}
					}
				]
			}
		}
	]
};

const CHORDS_EXPLORE: ExploreActivity = {
	kind: 'explore',
	id: 'explore-chords',
	titleKey: 'activity_explore_chords',
	descriptionKey: 'explore_chords_description',
	topicId: 'chords',
	layer: 'cultural',
	tradition: 'western-common-practice',
	toolId: 'chords',
	representations: {
		default: 'keyboard',
		allowed: ['keyboard', 'staff', 'degrees', 'audio']
	},
	requiresNotation: false
};

function createChordQuiz(
	id: string,
	skill: 'identify' | 'construct' | 'fix',
	level: number,
	generatorKey: string
): QuizActivity {
	return {
		kind: 'quiz',
		id,
		titleKey: `activity_quiz_chords_${skill}_${level}`,
		descriptionKey:
			skill === 'identify'
				? 'quiz_chords_identify_description'
				: skill === 'construct'
					? 'quiz_chords_construct_description'
					: 'quiz_chords_fix_description',
		topicId: 'chords',
		layer: 'cultural',
		tradition: 'western-common-practice',
		skill,
		level,
		generator: getQuestionGenerator(generatorKey),
		representations: {
			default: 'keyboard',
			allowed: ['keyboard', 'staff', 'degrees', 'audio']
		},
		requiresNotation: false
	};
}

const CHORDS_QUIZ_ACTIVITIES: QuizActivity[] = [
	createChordQuiz('quiz-chords-identify-1', 'identify', 1, CHORDS_IDENTIFY_LEVEL_ONE_GENERATOR_KEY),
	createChordQuiz('quiz-chords-identify-2', 'identify', 2, CHORDS_IDENTIFY_LEVEL_TWO_GENERATOR_KEY),
	createChordQuiz(
		'quiz-chords-construct-1',
		'construct',
		1,
		CHORDS_CONSTRUCT_LEVEL_ONE_GENERATOR_KEY
	),
	createChordQuiz(
		'quiz-chords-construct-2',
		'construct',
		2,
		CHORDS_CONSTRUCT_LEVEL_TWO_GENERATOR_KEY
	),
	createChordQuiz('quiz-chords-fix-1', 'fix', 1, CHORDS_FIX_LEVEL_ONE_GENERATOR_KEY),
	createChordQuiz('quiz-chords-fix-2', 'fix', 2, CHORDS_FIX_LEVEL_TWO_GENERATOR_KEY)
];

export const CHORDS_RECAP_GENERATOR_KEY = quizGeneratorKey('chords', undefined, undefined);

function getChordsQuizSources(): QuizActivity[] {
	const activities: Activity[] = [];
	collectTopicScopeActivities(contentCatalog, 'chords', new Set(), activities);
	return activities.filter(
		(activity): activity is QuizActivity => activity.kind === 'quiz' && activity.recap !== true
	);
}

const generateChordsRecapQuestions = createTopicRecapQuestionGenerator(getChordsQuizSources);

registerQuestionGenerator(CHORDS_RECAP_GENERATOR_KEY, generateChordsRecapQuestions);

const CHORDS_TOPIC_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-chords-recap',
	titleKey: 'activity_quiz_chords_recap',
	descriptionKey: 'quiz_recap_description',
	topicId: 'chords',
	layer: 'cultural',
	tradition: 'western-common-practice',
	recap: true,
	generator: generateChordsRecapQuestions,
	representations: {
		default: 'keyboard',
		allowed: ['keyboard', 'staff', 'degrees', 'audio']
	},
	requiresNotation: false
};

const SOUND_ACOUSTICS_TOPIC_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-sound-acoustics-recap',
	titleKey: 'activity_quiz_sound_acoustics_recap',
	descriptionKey: 'quiz_recap_description',
	topicId: 'sound-acoustics',
	layer: 'psychoacoustic',
	recap: true,
	generator: generateSoundAcousticsRecapQuestions,
	representations: {
		default: 'audio',
		allowed: ['audio', 'waveform', 'spectrum']
	},
	requiresNotation: false
};

const INTERVAL_REPRESENTATIONS = {
	default: 'keyboard' as const,
	allowed: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege'] as const
};

const INTERVAL_IDENTIFICATION_EXPLORE: ExploreActivity = {
	kind: 'explore',
	id: 'explore-interval-identification',
	titleKey: 'activity_explore_interval_identification',
	descriptionKey: 'explore_interval_identification_description',
	topicId: 'intervals',
	layer: 'cultural',
	tradition: 'western-common-practice',
	toolId: 'interval-identification',
	representations: {
		default: INTERVAL_REPRESENTATIONS.default,
		allowed: [...INTERVAL_REPRESENTATIONS.allowed]
	},
	requiresNotation: false
};

const INTERVAL_CONSTRUCTION_EXPLORE: ExploreActivity = {
	kind: 'explore',
	id: 'explore-interval-construction',
	titleKey: 'activity_explore_interval_construction',
	descriptionKey: 'explore_interval_construction_description',
	topicId: 'intervals',
	layer: 'cultural',
	tradition: 'western-common-practice',
	toolId: 'interval-construction',
	representations: {
		default: INTERVAL_REPRESENTATIONS.default,
		allowed: [...INTERVAL_REPRESENTATIONS.allowed]
	},
	requiresNotation: false
};

function createIntervalQuiz(
	id: string,
	skill: 'identify' | 'construct' | 'compare',
	level: number,
	generatorKey: string
): QuizActivity {
	const compare = skill === 'compare';
	return {
		kind: 'quiz',
		id,
		titleKey: `activity_quiz_intervals_${skill}_${level}`,
		descriptionKey: `quiz_intervals_${skill}_description`,
		topicId: 'intervals',
		layer: 'cultural',
		tradition: 'western-common-practice',
		skill,
		level,
		generator: getQuestionGenerator(generatorKey),
		representations: compare
			? {
					default: 'audio',
					allowed: ['audio', 'keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege']
				}
			: {
					default: 'keyboard',
					allowed: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio']
				},
		requiresNotation: false
	};
}

const INTERVALS_QUIZ_ACTIVITIES: QuizActivity[] = [
	createIntervalQuiz(
		'quiz-intervals-identify-1',
		'identify',
		1,
		INTERVALS_IDENTIFY_LEVEL_ONE_GENERATOR_KEY
	),
	createIntervalQuiz(
		'quiz-intervals-identify-2',
		'identify',
		2,
		INTERVALS_IDENTIFY_LEVEL_TWO_GENERATOR_KEY
	),
	createIntervalQuiz(
		'quiz-intervals-identify-3',
		'identify',
		3,
		INTERVALS_IDENTIFY_LEVEL_THREE_GENERATOR_KEY
	),
	createIntervalQuiz(
		'quiz-intervals-construct-1',
		'construct',
		1,
		INTERVALS_CONSTRUCT_LEVEL_ONE_GENERATOR_KEY
	),
	createIntervalQuiz(
		'quiz-intervals-construct-2',
		'construct',
		2,
		INTERVALS_CONSTRUCT_LEVEL_TWO_GENERATOR_KEY
	),
	createIntervalQuiz(
		'quiz-intervals-construct-3',
		'construct',
		3,
		INTERVALS_CONSTRUCT_LEVEL_THREE_GENERATOR_KEY
	),
	createIntervalQuiz(
		'quiz-intervals-compare-1',
		'compare',
		1,
		INTERVALS_COMPARE_LEVEL_ONE_GENERATOR_KEY
	),
	createIntervalQuiz(
		'quiz-intervals-compare-2',
		'compare',
		2,
		INTERVALS_COMPARE_LEVEL_TWO_GENERATOR_KEY
	),
	createIntervalQuiz(
		'quiz-intervals-compare-3',
		'compare',
		3,
		INTERVALS_COMPARE_LEVEL_THREE_GENERATOR_KEY
	)
];

export const INTERVALS_RECAP_GENERATOR_KEY = quizGeneratorKey('intervals', undefined, undefined);

function getIntervalsQuizSources(): QuizActivity[] {
	const activities: Activity[] = [];
	collectTopicScopeActivities(contentCatalog, 'intervals', new Set(), activities);
	return activities.filter(
		(activity): activity is QuizActivity => activity.kind === 'quiz' && activity.recap !== true
	);
}

const generateIntervalsRecapQuestions = createTopicRecapQuestionGenerator(getIntervalsQuizSources);

registerQuestionGenerator(INTERVALS_RECAP_GENERATOR_KEY, generateIntervalsRecapQuestions);

const INTERVALS_TOPIC_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-intervals-recap',
	titleKey: 'activity_quiz_intervals_recap',
	descriptionKey: 'quiz_recap_description',
	topicId: 'intervals',
	layer: 'cultural',
	tradition: 'western-common-practice',
	recap: true,
	generator: generateIntervalsRecapQuestions,
	representations: {
		default: 'keyboard',
		allowed: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege', 'audio']
	},
	requiresNotation: false
};

const INTERVALS_TUTORIAL: TutorialActivity = {
	kind: 'tutorial',
	id: 'tutorial-intervals',
	titleKey: 'activity_tutorial_intervals',
	descriptionKey: 'tutorial_intervals_description',
	topicId: 'intervals',
	layer: 'cultural',
	tradition: 'western-common-practice',
	level: 1,
	representations: {
		default: INTERVAL_REPRESENTATIONS.default,
		allowed: [...INTERVAL_REPRESENTATIONS.allowed]
	},
	requiresNotation: false,
	steps: [
		{
			id: 'intervals-step-1',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_intervals_step_1_text',
					content:
						'An interval is the distance between two notes. Its generic size counts letter names from the first note to the second: C to D is a second, C to E is a third, C to G is a fifth. Click two notes on the representation below to see their interval.'
				},
				{ kind: 'interval', mode: 'identify' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'intervals-q1',
						topicId: 'intervals',
						layer: 'cultural',
						tradition: 'western-common-practice',
						skill: 'identify',
						statement: {
							text: 'How many letter names does a third span, counting both ends?',
							payload: {
								options: [
									{ id: '2', text: '2' },
									{ id: '3', text: '3' },
									{ id: '4', text: '4' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: '3' },
						representations: {
							default: 'keyboard',
							allowed: ['keyboard', 'staff', 'degrees']
						}
					}
				]
			}
		},
		{
			id: 'intervals-step-2',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_intervals_step_2_text',
					content:
						'Quality says how wide that distance is inside its size. On C, a third can be minor (E flat) or major (E natural); a fifth is perfect when it spans seven semitones. Switch the representation to compare the same interval on the staff, the keyboard, the degrees, solfège or the chromatic circle.'
				},
				{
					kind: 'interval',
					mode: 'construct',
					natureId: 'major-third',
					rootNoteId: 'C4'
				}
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'intervals-q2',
						topicId: 'intervals',
						layer: 'cultural',
						tradition: 'western-common-practice',
						skill: 'identify',
						statement: {
							text: 'Which interval is C to E?',
							payload: {
								options: [
									{ id: 'major-third', text: 'Major third' },
									{ id: 'minor-third', text: 'Minor third' },
									{ id: 'perfect-fourth', text: 'Perfect fourth' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'major-third' },
						representations: {
							default: 'keyboard',
							allowed: ['keyboard', 'staff', 'degrees']
						}
					}
				]
			}
		},
		{
			id: 'intervals-step-3',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_intervals_step_3_text',
					content:
						'Spelling matters: the minor third above C is E flat, never D sharp, even though they sound the same on a piano. Build a few intervals from a starting note below and listen to the two notes in order.'
				},
				{
					kind: 'interval',
					mode: 'construct',
					natureId: 'minor-third',
					rootNoteId: 'C4'
				}
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'intervals-q3',
						topicId: 'intervals',
						layer: 'cultural',
						tradition: 'western-common-practice',
						skill: 'identify',
						statement: {
							text: 'A major third inverted becomes which interval?',
							payload: {
								options: [
									{ id: 'minor-sixth', text: 'Minor sixth' },
									{ id: 'major-sixth', text: 'Major sixth' },
									{ id: 'minor-third', text: 'Minor third' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'minor-sixth' },
						representations: {
							default: 'keyboard',
							allowed: ['keyboard', 'staff', 'degrees']
						}
					}
				]
			}
		},
		{
			id: 'intervals-step-4',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_intervals_step_4_text',
					content:
						'You can now read an interval from two notes and rebuild it from its name and a starting note. Keep exploring intervals freely, across every representation.'
				},
				{ kind: 'interval', mode: 'identify' }
			]
		}
	]
};

const INTERVALS_RATIO_TUTORIAL: TutorialActivity = {
	kind: 'tutorial',
	id: 'tutorial-intervals-ratios',
	titleKey: 'activity_tutorial_intervals_ratios',
	descriptionKey: 'tutorial_intervals_ratios_description',
	topicId: 'intervals',
	layer: 'physical',
	level: 2,
	representations: {
		default: 'keyboard',
		allowed: ['keyboard', 'degrees', 'audio', 'waveform']
	},
	requiresNotation: false,
	steps: [
		{
			id: 'intervals-ratio-step-1',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_intervals_ratios_step_1_text',
					content:
						'On the physical layer, an interval is a ratio between two frequencies. An octave is 2:1, a perfect fifth 3:2, a perfect fourth 4:3 and a just major third 5:4. When two strings vibrate in a simple ratio, their waves line up regularly. Listen to the fifth below and notice how stable it sounds.'
				},
				{
					kind: 'interval',
					mode: 'construct',
					natureId: 'perfect-fifth',
					rootNoteId: 'C4'
				}
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'intervals-ratio-q1',
						topicId: 'intervals',
						layer: 'physical',
						skill: 'identify',
						statement: {
							text: 'Which frequency ratio corresponds to an octave?',
							messageKey: 'mini_quiz_intervals_ratio_q1',
							payload: {
								options: [
									{ id: '2:1', text: '2:1', messageKey: 'mini_quiz_intervals_ratio_q1_2_1' },
									{ id: '3:2', text: '3:2', messageKey: 'mini_quiz_intervals_ratio_q1_3_2' },
									{ id: '4:3', text: '4:3', messageKey: 'mini_quiz_intervals_ratio_q1_4_3' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: '2:1' },
						representations: {
							default: 'keyboard',
							allowed: ['keyboard', 'degrees', 'audio']
						}
					}
				]
			}
		},
		{
			id: 'intervals-ratio-step-2',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_intervals_ratios_step_2_text',
					content:
						'In equal temperament, the twelve semitones of an octave are spaced equally. The perfect fifth is close to 3:2, but slightly narrower, and the major third is wider than the just 5:4 ratio. Build a major third below and compare the keyboard and the degrees.'
				},
				{
					kind: 'interval',
					mode: 'construct',
					natureId: 'major-third',
					rootNoteId: 'C4'
				}
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'intervals-ratio-q2',
						topicId: 'intervals',
						layer: 'physical',
						skill: 'identify',
						statement: {
							text: 'Which simple ratio corresponds to a perfect fifth?',
							messageKey: 'mini_quiz_intervals_ratio_q2',
							payload: {
								options: [
									{ id: '3:2', text: '3:2', messageKey: 'mini_quiz_intervals_ratio_q2_3_2' },
									{ id: '5:4', text: '5:4', messageKey: 'mini_quiz_intervals_ratio_q2_5_4' },
									{ id: '2:1', text: '2:1', messageKey: 'mini_quiz_intervals_ratio_q2_2_1' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: '3:2' },
						representations: {
							default: 'keyboard',
							allowed: ['keyboard', 'degrees', 'audio']
						}
					}
				]
			}
		}
	]
};

const INTERVALS_CONSONANCE_TUTORIAL: TutorialActivity = {
	kind: 'tutorial',
	id: 'tutorial-intervals-consonance',
	titleKey: 'activity_tutorial_intervals_consonance',
	descriptionKey: 'tutorial_intervals_consonance_description',
	topicId: 'intervals',
	layer: 'psychoacoustic',
	level: 3,
	representations: {
		default: 'audio',
		allowed: ['audio', 'keyboard', 'degrees', 'chromatic-circle']
	},
	requiresNotation: false,
	steps: [
		{
			id: 'intervals-consonance-step-1',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_intervals_consonance_step_1_text',
					content:
						'On the psychoacoustic layer, consonance describes how smooth or rough an interval sounds. Two frequencies that are very close overlap in the inner ear and produce slow beats and roughness; wider simple ratios feel more stable. Listen to a perfect fifth and notice how little it beats.'
				},
				{
					kind: 'interval',
					mode: 'construct',
					natureId: 'perfect-fifth',
					rootNoteId: 'C4'
				}
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'intervals-consonance-q1',
						topicId: 'intervals',
						layer: 'psychoacoustic',
						skill: 'identify',
						statement: {
							text: 'Two close frequencies played together create slow beats because of what?',
							messageKey: 'mini_quiz_intervals_consonance_q1',
							payload: {
								options: [
									{
										id: 'interference',
										text: 'Wave interference',
										messageKey: 'mini_quiz_intervals_consonance_q1_interference'
									},
									{
										id: 'loudness',
										text: 'Higher loudness',
										messageKey: 'mini_quiz_intervals_consonance_q1_loudness'
									},
									{
										id: 'octave',
										text: 'An octave shift',
										messageKey: 'mini_quiz_intervals_consonance_q1_octave'
									}
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'interference' },
						representations: {
							default: 'audio',
							allowed: ['audio', 'keyboard', 'degrees']
						}
					}
				]
			}
		},
		{
			id: 'intervals-consonance-step-2',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_intervals_consonance_step_2_text',
					content:
						'Consonance is not one fixed ranking across cultures and contexts, but octaves and fifths are widely heard as stable while seconds and tritones sound tenser in isolation. Switch to the chromatic circle to see the interval distance and listen again.'
				},
				{
					kind: 'interval',
					mode: 'construct',
					natureId: 'minor-second',
					rootNoteId: 'C4'
				}
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'intervals-consonance-q2',
						topicId: 'intervals',
						layer: 'psychoacoustic',
						skill: 'identify',
						statement: {
							text: 'Which interval is usually heard as the most stable in isolation?',
							messageKey: 'mini_quiz_intervals_consonance_q2',
							payload: {
								options: [
									{
										id: 'octave',
										text: 'An octave',
										messageKey: 'mini_quiz_intervals_consonance_q2_octave'
									},
									{
										id: 'tritone',
										text: 'A tritone',
										messageKey: 'mini_quiz_intervals_consonance_q2_tritone'
									},
									{
										id: 'minor-second',
										text: 'A minor second',
										messageKey: 'mini_quiz_intervals_consonance_q2_minor_second'
									}
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'octave' },
						representations: {
							default: 'audio',
							allowed: ['audio', 'keyboard', 'chromatic-circle']
						}
					}
				]
			}
		}
	]
};

const INTERVALS_RATIO_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-intervals-ratio-1',
	titleKey: 'activity_quiz_intervals_ratio_1',
	descriptionKey: 'quiz_intervals_ratio_description',
	topicId: 'intervals',
	layer: 'physical',
	skill: 'identify',
	level: 4,
	generator: getQuestionGenerator(INTERVALS_IDENTIFY_LEVEL_FOUR_GENERATOR_KEY),
	representations: {
		default: 'keyboard',
		allowed: ['keyboard', 'degrees', 'audio']
	},
	requiresNotation: false
};

const INTERVALS_CONSONANCE_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-intervals-consonance-1',
	titleKey: 'activity_quiz_intervals_consonance_1',
	descriptionKey: 'quiz_intervals_consonance_description',
	topicId: 'intervals',
	layer: 'psychoacoustic',
	skill: 'compare',
	level: 4,
	generator: getQuestionGenerator(INTERVALS_COMPARE_LEVEL_FOUR_GENERATOR_KEY),
	representations: {
		default: 'audio',
		allowed: ['audio', 'keyboard', 'degrees']
	},
	requiresNotation: false
};

const CHORDS_RATIO_TUTORIAL: TutorialActivity = {
	kind: 'tutorial',
	id: 'tutorial-chords-ratios',
	titleKey: 'activity_tutorial_chords_ratios',
	descriptionKey: 'tutorial_chords_ratios_description',
	topicId: 'chords',
	layer: 'physical',
	level: 2,
	representations: {
		default: 'keyboard',
		allowed: ['keyboard', 'degrees', 'audio', 'waveform']
	},
	requiresNotation: false,
	steps: [
		{
			id: 'chords-ratio-step-1',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_chords_ratios_step_1_text',
					content:
						'A chord is also a physical phenomenon: several frequency ratios sounding together. The harmonic series stacks whole-number multiples of a fundamental (1, 2, 3, 4, 5, 6...), and a major triad approximates the simple ratios 4:5:6. Listen to C major and notice how its notes blend.'
				},
				{ kind: 'chord', symbol: 'C' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'chords-ratio-q1',
						topicId: 'chords',
						layer: 'physical',
						skill: 'identify',
						statement: {
							text: 'In the harmonic series, which interval separates the fundamental from its second partial?',
							messageKey: 'mini_quiz_chords_ratio_q1',
							payload: {
								options: [
									{
										id: 'octave',
										text: 'An octave',
										messageKey: 'mini_quiz_chords_ratio_q1_octave'
									},
									{
										id: 'fifth',
										text: 'A perfect fifth',
										messageKey: 'mini_quiz_chords_ratio_q1_fifth'
									},
									{
										id: 'third',
										text: 'A major third',
										messageKey: 'mini_quiz_chords_ratio_q1_third'
									}
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'octave' },
						representations: {
							default: 'keyboard',
							allowed: ['keyboard', 'degrees', 'audio']
						}
					}
				]
			}
		},
		{
			id: 'chords-ratio-step-2',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_chords_ratios_step_2_text',
					content:
						'Inversions keep the same frequency ratios but change which note is lowest. Listen to the root position and then flip the inversion: the bass moves while the chord keeps its identity.'
				},
				{ kind: 'chord', symbol: 'C/E' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'chords-ratio-q2',
						topicId: 'chords',
						layer: 'physical',
						skill: 'identify',
						statement: {
							text: 'Which ratios approximate a major triad above its root?',
							messageKey: 'mini_quiz_chords_ratio_q2',
							payload: {
								options: [
									{ id: '4:5:6', text: '4 : 5 : 6', messageKey: 'mini_quiz_chords_ratio_q2_4_5_6' },
									{ id: '1:2:3', text: '1 : 2 : 3', messageKey: 'mini_quiz_chords_ratio_q2_1_2_3' },
									{ id: '2:3:4', text: '2 : 3 : 4', messageKey: 'mini_quiz_chords_ratio_q2_2_3_4' }
								]
							}
						},
						expectedAnswer: { type: 'choice', value: '4:5:6' },
						representations: {
							default: 'keyboard',
							allowed: ['keyboard', 'degrees', 'audio']
						}
					}
				]
			}
		}
	]
};

const CHORDS_CONSONANCE_TUTORIAL: TutorialActivity = {
	kind: 'tutorial',
	id: 'tutorial-chords-consonance',
	titleKey: 'activity_tutorial_chords_consonance',
	descriptionKey: 'tutorial_chords_consonance_description',
	topicId: 'chords',
	layer: 'psychoacoustic',
	level: 3,
	representations: {
		default: 'audio',
		allowed: ['audio', 'keyboard', 'degrees']
	},
	requiresNotation: false,
	steps: [
		{
			id: 'chords-consonance-step-1',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_chords_consonance_step_1_text',
					content:
						'Why does a major triad sound consonant? Its notes share many overtones, so their partials reinforce each other and produce less roughness. Compare C major with C diminished: the diminished fifth is rougher and pulls toward resolution. Listen to both.'
				},
				{ kind: 'chord', symbol: 'C' },
				{ kind: 'chord', symbol: 'Cdim' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'chords-consonance-q1',
						topicId: 'chords',
						layer: 'psychoacoustic',
						skill: 'identify',
						statement: {
							text: 'Why does a major triad sound consonant?',
							messageKey: 'mini_quiz_chords_consonance_q1',
							payload: {
								options: [
									{
										id: 'overtones',
										text: 'Its notes share many overtones',
										messageKey: 'mini_quiz_chords_consonance_q1_overtones'
									},
									{
										id: 'loudness',
										text: 'Its notes have equal loudness',
										messageKey: 'mini_quiz_chords_consonance_q1_loudness'
									},
									{
										id: 'duration',
										text: 'Its notes have the same duration',
										messageKey: 'mini_quiz_chords_consonance_q1_duration'
									}
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'overtones' },
						representations: {
							default: 'audio',
							allowed: ['audio', 'keyboard', 'degrees']
						}
					}
				]
			}
		},
		{
			id: 'chords-consonance-step-2',
			blocks: [
				{
					kind: 'text',
					messageKey: 'tutorial_chords_consonance_step_2_text',
					content:
						'Consonance and dissonance also depend on context and culture: a dominant seventh chord sounds tense in a cadence but stable in a blues. Switch representation and listen to how each chord quality changes the colour.'
				},
				{ kind: 'chord', symbol: 'G7' }
			],
			miniQuiz: {
				allowSkip: true,
				questions: [
					{
						id: 'chords-consonance-q2',
						topicId: 'chords',
						layer: 'psychoacoustic',
						skill: 'identify',
						statement: {
							text: 'Which triad contains a clashing tritone between its root and fifth?',
							messageKey: 'mini_quiz_chords_consonance_q2',
							payload: {
								options: [
									{
										id: 'diminished',
										text: 'A diminished triad',
										messageKey: 'mini_quiz_chords_consonance_q2_diminished'
									},
									{
										id: 'major',
										text: 'A major triad',
										messageKey: 'mini_quiz_chords_consonance_q2_major'
									},
									{
										id: 'minor',
										text: 'A minor triad',
										messageKey: 'mini_quiz_chords_consonance_q2_minor'
									}
								]
							}
						},
						expectedAnswer: { type: 'choice', value: 'diminished' },
						representations: {
							default: 'audio',
							allowed: ['audio', 'keyboard', 'degrees']
						}
					}
				]
			}
		}
	]
};

const CHORDS_RATIO_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-chords-ratio-1',
	titleKey: 'activity_quiz_chords_ratio_1',
	descriptionKey: 'quiz_chords_ratio_description',
	topicId: 'chords',
	layer: 'physical',
	skill: 'identify',
	level: 3,
	generator: getQuestionGenerator(CHORDS_IDENTIFY_LEVEL_THREE_GENERATOR_KEY),
	representations: {
		default: 'keyboard',
		allowed: ['keyboard', 'degrees', 'audio']
	},
	requiresNotation: false
};

const CHORDS_CONSONANCE_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-chords-consonance-1',
	titleKey: 'activity_quiz_chords_consonance_1',
	descriptionKey: 'quiz_chords_consonance_description',
	topicId: 'chords',
	layer: 'psychoacoustic',
	skill: 'identify',
	level: 4,
	generator: getQuestionGenerator(CHORDS_IDENTIFY_LEVEL_FOUR_GENERATOR_KEY),
	representations: {
		default: 'audio',
		allowed: ['audio', 'keyboard', 'degrees']
	},
	requiresNotation: false
};

const NOTES_NOTATION_TOPIC_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-notes-notation-recap',
	titleKey: 'activity_quiz_notes_notation_recap',
	descriptionKey: 'quiz_recap_description',
	topicId: 'notes-notation',
	layer: 'cultural',
	tradition: 'western-common-practice',
	recap: true,
	generator: generateNotesNotationRecapQuestions,
	representations: {
		default: 'keyboard',
		allowed: ['keyboard', 'staff', 'degrees', 'grid', 'fretboard']
	},
	requiresNotation: false
};

export const contentCatalog: ContentCatalog = {
	topics: [...ROOT_TOPICS, FREQUENCY_TOPIC, NOTE_NAMES_TOPIC],
	activities: [
		FREQUENCY_EXPLORE,
		NOTE_NAMES_TUTORIAL,
		STAFF_READING_TUTORIAL,
		NOTE_NAMES_EXPLORE,
		NOTE_REPRESENTATIONS_EXPLORE,
		NOTE_NAMES_IDENTIFY_QUIZ,
		NOTE_NAMES_IDENTIFY_STAFF_QUIZ,
		NOTE_NAMES_CONSTRUCT_QUIZ,
		NOTES_NOTATION_TOPIC_QUIZ,
		VIBRATION_TO_PITCH_TUTORIAL,
		SOUND_COLOUR_TUTORIAL,
		SOUND_ACOUSTICS_COMPARE_QUIZ,
		SOUND_ACOUSTICS_IDENTIFY_QUIZ,
		SOUND_ACOUSTICS_TOPIC_QUIZ,
		EXPLORE_INTERFERENCE,
		EXPLORE_TIMBRE,
		CHORDS_TUTORIAL,
		CHORDS_RATIO_TUTORIAL,
		CHORDS_CONSONANCE_TUTORIAL,
		CHORDS_EXPLORE,
		CHORDS_RATIO_QUIZ,
		CHORDS_CONSONANCE_QUIZ,
		...CHORDS_QUIZ_ACTIVITIES,
		CHORDS_TOPIC_QUIZ,
		INTERVALS_TUTORIAL,
		INTERVALS_RATIO_TUTORIAL,
		INTERVALS_CONSONANCE_TUTORIAL,
		INTERVALS_RATIO_QUIZ,
		INTERVALS_CONSONANCE_QUIZ,
		...INTERVALS_QUIZ_ACTIVITIES,
		INTERVALS_TOPIC_QUIZ,
		INTERVAL_IDENTIFICATION_EXPLORE,
		INTERVAL_CONSTRUCTION_EXPLORE
	]
};

export function getTopic(catalog: ContentCatalog, topicId: string): Topic | undefined {
	return catalog.topics.find((topic) => topic.id === topicId);
}

export function getActivity(catalog: ContentCatalog, activityId: string): Activity | undefined {
	return catalog.activities.find((activity) => activity.id === activityId);
}

export function getRootTopics(catalog: ContentCatalog): Topic[] {
	return catalog.topics.filter((topic) => topic.parentId === undefined);
}

export function getChildTopics(catalog: ContentCatalog, parentId: string): Topic[] {
	return catalog.topics.filter((topic) => topic.parentId === parentId);
}

export function getTopicActivities(catalog: ContentCatalog, topicId: string): Activity[] {
	return catalog.activities.filter((activity) => activity.topicId === topicId);
}

export function getTopicPath(catalog: ContentCatalog, topicId: string): Topic[] {
	const path: Topic[] = [];
	const seen = new Set<string>();
	let current = getTopic(catalog, topicId);
	while (current && !seen.has(current.id)) {
		path.unshift(current);
		seen.add(current.id);
		current = current.parentId ? getTopic(catalog, current.parentId) : undefined;
	}
	return path;
}

export function deriveTopicLayers(catalog: ContentCatalog, topicId: string): Layer[] {
	const layers = new Set<Layer>();
	const topic = getTopic(catalog, topicId);
	if (!topic) return [];

	const collect = (id: string, seen: Set<string>) => {
		if (seen.has(id)) return;
		seen.add(id);
		for (const topicActivity of getTopicActivities(catalog, id)) {
			layers.add(topicActivity.layer);
		}
		for (const child of getChildTopics(catalog, id)) {
			collect(child.id, seen);
		}
	};

	collect(topic.id, new Set());
	return LAYERS.filter((layer) => layers.has(layer));
}

export function matchesLayerFilter(layer: Layer, filter: LayerFilter): boolean {
	return filter === 'all' || layer === filter;
}

export function filterActivitiesByLayer(
	catalog: ContentCatalog,
	topicId: string,
	filter: LayerFilter
): Activity[] {
	return getTopicActivities(catalog, topicId).filter((activity) =>
		matchesLayerFilter(activity.layer, filter)
	);
}

export function filterTopicsByLayer(
	catalog: ContentCatalog,
	topics: Topic[],
	filter: LayerFilter
): Topic[] {
	if (filter === 'all') return topics;
	return topics.filter((topic) => deriveTopicLayers(catalog, topic.id).includes(filter));
}

export function getActivitySeries(activity: Activity): Series | undefined {
	if (activity.kind === 'tutorial') {
		return { topicId: activity.topicId, kind: 'tutorial' };
	}
	if (activity.kind === 'quiz') {
		if (activity.recap || !activity.skill) return undefined;
		return { topicId: activity.topicId, kind: 'quiz', skill: activity.skill };
	}
	return undefined;
}

export function seriesKey(activity: Activity): string | undefined {
	const series = getActivitySeries(activity);
	if (!series) return undefined;
	if (series.kind === 'tutorial') return `tutorial:${series.topicId}`;
	return `quiz:${series.topicId}:${series.skill}`;
}

export function getQuizActivity(
	catalog: ContentCatalog,
	activityId: string
): QuizActivity | undefined {
	const activity = getActivity(catalog, activityId);
	return activity?.kind === 'quiz' ? activity : undefined;
}

function validateTutorialSteps(activity: TutorialActivity, issues: ValidationIssue[]): void {
	if (activity.steps.length === 0) {
		issues.push({
			code: 'tutorial-without-steps',
			message: `Tutorial ${activity.id} must have at least one step`,
			path: `activities.${activity.id}.steps`
		});
		return;
	}

	const stepIds = new Set<string>();
	for (const step of activity.steps) {
		if (stepIds.has(step.id)) {
			issues.push({
				code: 'duplicate-step-id',
				message: `Duplicate step id ${step.id} in tutorial ${activity.id}`,
				path: `activities.${activity.id}.steps.${step.id}`
			});
		}
		stepIds.add(step.id);
		validateStepBlocks(activity, step, issues);
	}
}

function validateStepBlocks(
	activity: TutorialActivity,
	step: Step,
	issues: ValidationIssue[]
): void {
	if (step.miniQuiz) {
		if ((step.miniQuiz.allowSkip as boolean) !== true) {
			issues.push({
				code: 'mini-quiz-must-allow-skip',
				message: `Mini-quiz in tutorial ${activity.id} step ${step.id} must allow skipping`,
				path: `activities.${activity.id}.steps.${step.id}.miniQuiz.allowSkip`
			});
		}
		if (step.miniQuiz.questions.length === 0) {
			issues.push({
				code: 'empty-mini-quiz',
				message: `Mini-quiz in tutorial ${activity.id} step ${step.id} must have questions`,
				path: `activities.${activity.id}.steps.${step.id}.miniQuiz.questions`
			});
		}
	}

	for (const block of step.blocks) {
		if (block.kind !== 'oscillator') continue;
		const { frequency, minFrequency, maxFrequency } = block;
		const min = minFrequency ?? 20;
		const max = maxFrequency ?? 20000;
		const invalidRange = min > max || min <= 0;
		const invalidFrequency =
			frequency !== undefined && (frequency < min || frequency > max || frequency <= 0);
		if (invalidRange || invalidFrequency) {
			issues.push({
				code: 'invalid-oscillator-range',
				message: `Oscillator block in tutorial ${activity.id} step ${step.id} has an invalid frequency range`,
				path: `activities.${activity.id}.steps.${step.id}.blocks`
			});
		}
	}
}

export function validateCatalog(catalog: ContentCatalog): ValidationIssue[] {
	const issues: ValidationIssue[] = [];
	const topicIds = new Set<string>();
	const activityIds = new Set<string>();
	const seriesLevels = new Set<string>();

	for (const topic of catalog.topics) {
		if (topic.tradition !== undefined && topic.tradition.trim().length === 0) {
			issues.push({
				code: 'invalid-tradition',
				message: `Topic ${topic.id} has an empty tradition label`,
				path: `topics.${topic.id}.tradition`
			});
		}

		if (topicIds.has(topic.id)) {
			issues.push({
				code: 'duplicate-topic-id',
				message: `Duplicate topic id: ${topic.id}`,
				path: `topics.${topic.id}`
			});
		}
		topicIds.add(topic.id);
	}

	for (const topic of catalog.topics) {
		if (topic.parentId !== undefined && !topicIds.has(topic.parentId)) {
			issues.push({
				code: 'missing-parent-topic',
				message: `Topic ${topic.id} references missing parent ${topic.parentId}`,
				path: `topics.${topic.id}.parentId`
			});
		}
	}

	for (const activity of catalog.activities) {
		if (!isLayer(activity.layer)) {
			issues.push({
				code: 'invalid-layer',
				message: `Activity ${activity.id} has an invalid layer ${String(activity.layer)}`,
				path: `activities.${activity.id}.layer`
			});
		}

		if (activity.tradition !== undefined) {
			if (activity.tradition.trim().length === 0) {
				issues.push({
					code: 'invalid-tradition',
					message: `Activity ${activity.id} has an empty tradition label`,
					path: `activities.${activity.id}.tradition`
				});
			} else if (activity.layer !== 'cultural') {
				issues.push({
					code: 'tradition-requires-cultural-layer',
					message: `Activity ${activity.id} carries a tradition but is not on the cultural layer`,
					path: `activities.${activity.id}.tradition`
				});
			}
		}

		if (activityIds.has(activity.id)) {
			issues.push({
				code: 'duplicate-activity-id',
				message: `Duplicate activity id: ${activity.id}`,
				path: `activities.${activity.id}`
			});
		}
		activityIds.add(activity.id);

		if (!topicIds.has(activity.topicId)) {
			issues.push({
				code: 'unknown-activity-topic',
				message: `Activity ${activity.id} references missing topic ${activity.topicId}`,
				path: `activities.${activity.id}.topicId`
			});
		}

		const { representations } = activity;
		if (!representations || !Array.isArray(representations.allowed)) {
			issues.push({
				code: 'invalid-representation-spec',
				message: `Activity ${activity.id} must declare default and allowed representations`,
				path: `activities.${activity.id}.representations`
			});
		} else {
			if (!representations.allowed.includes(representations.default)) {
				issues.push({
					code: 'invalid-representation-default',
					message: `Activity ${activity.id} default representation must be in allowed representations`,
					path: `activities.${activity.id}.representations`
				});
			}

			for (const representation of [representations.default, ...representations.allowed]) {
				if (!isRepresentation(representation)) {
					issues.push({
						code: 'invalid-representation',
						message: `Activity ${activity.id} uses unknown representation ${String(representation)}`,
						path: `activities.${activity.id}.representations`
					});
				}
			}

			const requiresNotation: unknown = activity.requiresNotation;
			if (typeof requiresNotation !== 'boolean') {
				issues.push({
					code: 'invalid-requires-notation',
					message: `Activity ${activity.id} must declare whether it requires notation`,
					path: `activities.${activity.id}.requiresNotation`
				});
			}

			if (
				activity.requiresNotation === false &&
				!representations.allowed.some(isNonStaffRepresentation)
			) {
				issues.push({
					code: 'missing-non-staff-representation',
					message: `Activity ${activity.id} does not require notation but offers no non-staff representation`,
					path: `activities.${activity.id}.representations.allowed`
				});
			}
		}

		if (activity.kind === 'explore') {
			if ((activity.requiresNotation as boolean) !== false) {
				issues.push({
					code: 'explore-must-not-require-notation',
					message: `Explore activity ${activity.id} must not require notation`,
					path: `activities.${activity.id}.requiresNotation`
				});
			}
			continue;
		}

		if (activity.kind === 'tutorial') {
			if (!Number.isInteger(activity.level) || activity.level < 1) {
				issues.push({
					code: 'invalid-level',
					message: `Tutorial ${activity.id} must have a positive integer level`,
					path: `activities.${activity.id}.level`
				});
				continue;
			}
			const key = `tutorial:${activity.topicId}:${activity.level}`;
			if (seriesLevels.has(key)) {
				issues.push({
					code: 'duplicate-series-level',
					message: `Duplicate tutorial level ${activity.level} in topic ${activity.topicId}`,
					path: `activities.${activity.id}.level`
				});
			}
			seriesLevels.add(key);
			validateTutorialSteps(activity, issues);
			continue;
		}

		if (activity.recap) {
			if (activity.skill !== undefined || activity.level !== undefined) {
				issues.push({
					code: 'invalid-recap-quiz',
					message: `Recap quiz ${activity.id} must not have a skill or level`,
					path: `activities.${activity.id}`
				});
			}
			continue;
		}

		if (activity.skill === undefined || activity.level === undefined) {
			issues.push({
				code: 'invalid-quiz-series',
				message: `Quiz ${activity.id} needs a skill and a level unless it is a recap`,
				path: `activities.${activity.id}`
			});
			continue;
		}

		if (!Number.isInteger(activity.level) || activity.level < 1) {
			issues.push({
				code: 'invalid-level',
				message: `Quiz ${activity.id} must have a positive integer level`,
				path: `activities.${activity.id}.level`
			});
			continue;
		}

		const key = `quiz:${activity.topicId}:${activity.skill}:${activity.level}`;
		if (seriesLevels.has(key)) {
			issues.push({
				code: 'duplicate-series-level',
				message: `Duplicate quiz level ${activity.level} for skill ${activity.skill} in topic ${activity.topicId}`,
				path: `activities.${activity.id}.level`
			});
		}
		seriesLevels.add(key);
	}

	return issues;
}
