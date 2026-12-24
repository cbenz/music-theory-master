import type { ChoiceOption, Layer, RepresentationSpec } from './types';
import type { V2Question, V2Topic } from './v2';

type SoundExplore = NonNullable<V2Topic['explore']>[number];

function options(entries: Array<[id: string, text: string]>): ChoiceOption[] {
	return entries.map(([id, text]) => ({ id, text }));
}

function choiceQuestion(
	id: string,
	topicId: string,
	layer: Layer,
	prompt: string,
	answer: string,
	entries: Array<[id: string, text: string]>,
	hint: string,
	representations: V2Question['representations'] = ['waveform', 'spectrum']
): V2Question {
	return {
		id,
		topicId,
		layer,
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: prompt, payload: { options: options(entries) } },
		expectedAnswer: { type: 'choice', value: answer },
		representations,
		hint: { text: hint },
		parameters: {
			kind: 'choice',
			options: options(entries)
		}
	};
}

function explore(
	id: string,
	titleKey: string,
	descriptionKey: string,
	layer: Layer,
	toolId: string,
	defaultRepresentation: RepresentationSpec['default'] = 'waveform',
	allowed: RepresentationSpec['allowed'] = ['waveform', 'spectrum', 'audio']
): SoundExplore {
	const representations: RepresentationSpec = { default: defaultRepresentation, allowed };
	return {
		id,
		titleKey,
		descriptionKey,
		layer,
		toolId,
		requiresNotation: false,
		representations
	};
}

const SOUND_PROPERTIES_POOL: V2Question[] = [
	choiceQuestion(
		'sound-properties-q1',
		'sound-properties',
		'physical',
		'What changes when you increase the frequency of a sound wave?',
		'higher',
		[
			['higher', 'The pitch sounds higher'],
			['lower', 'The pitch sounds lower'],
			['louder', 'The sound becomes louder']
		],
		'Frequency is the number of vibrations per second; more vibrations mean a higher pitch.'
	),
	choiceQuestion(
		'sound-properties-q2',
		'sound-properties',
		'physical',
		'What changes when you increase the amplitude of a sound wave?',
		'louder',
		[
			['louder', 'The sound becomes louder'],
			['higher', 'The pitch sounds higher'],
			['faster', 'The waveform repeats faster']
		],
		'Amplitude is how far the air moves back and forth; a larger displacement is heard as louder.'
	),
	choiceQuestion(
		'sound-properties-q3',
		'sound-properties',
		'physical',
		'How does a loudspeaker produce sound?',
		'air',
		[
			['air', 'Its cone pushes the air back and forth'],
			['light', 'It emits flashes of light'],
			['heat', 'It heats the room without moving']
		],
		'The moving cone compresses and stretches the air, creating a pressure wave.'
	),
	choiceQuestion(
		'sound-properties-q4',
		'sound-properties',
		'physical',
		'What does the waveform view show?',
		'time',
		[
			['time', 'How the air pressure changes over time'],
			['frequencies', 'The frequencies contained in the sound'],
			['duration', 'Only how long the sound lasts']
		],
		'The waveform plots air pressure against time; the spectrum shows frequencies.'
	)
];

const SOUND_PROPERTIES_TOPIC: V2Topic = {
	id: 'sound-properties',
	parentId: 'sound-acoustics',
	title: 'Properties of sound',
	titleKey: 'v2_sound_properties_title',
	activity: {
		id: 'activity-sound-properties',
		topicId: 'sound-properties',
		titleKey: 'v2_sound_properties_activity_title',
		descriptionKey: 'v2_sound_properties_activity_description',
		layer: 'physical',
		requiresNotation: false,
		tutorial: {
			steps: [
				{
					id: 'sound-properties-speaker',
					title: { messageKey: 'v2_sound_properties_step_1_title' },
					body: { messageKey: 'v2_sound_properties_step_1_body' },
					instruction: { messageKey: 'v2_sound_properties_step_1_instruction' },
					blocks: [
						{
							kind: 'sound-properties',
							frequency: 220,
							amplitude: 0.5,
							waveform: 'sine'
						}
					],
					representations: ['waveform', 'audio'],
					miniQuiz: {
						questionIds: ['sound-properties-q1', 'sound-properties-q2'],
						allowSkip: true
					}
				},
				{
					id: 'sound-properties-speaker-controls',
					title: { messageKey: 'v2_sound_properties_step_2_title' },
					body: { messageKey: 'v2_sound_properties_step_2_body' },
					instruction: { messageKey: 'v2_sound_properties_step_2_instruction' },
					blocks: [
						{
							kind: 'sound-properties',
							frequency: 440,
							amplitude: 0.3,
							waveform: 'sine'
						}
					],
					representations: ['waveform', 'spectrum', 'audio'],
					miniQuiz: {
						questionIds: ['sound-properties-q3', 'sound-properties-q4'],
						allowSkip: true
					}
				}
			]
		},
		pool: { questions: SOUND_PROPERTIES_POOL }
	},
	explore: [
		explore(
			'explore-sound-properties',
			'v2_explore_sound_properties_title',
			'v2_explore_sound_properties_description',
			'physical',
			'sound-properties'
		)
	]
};

const VOLUME_POOL: V2Question[] = [
	choiceQuestion(
		'volume-q1',
		'volume',
		'physical',
		'You increase the amplitude of a sound. What do you hear?',
		'louder',
		[
			['louder', 'It sounds louder'],
			['higher', 'It sounds higher'],
			['longer', 'It lasts longer']
		],
		'Amplitude controls loudness, not pitch.',
		['waveform', 'audio']
	),
	choiceQuestion(
		'volume-q2',
		'volume',
		'physical',
		'On a waveform, how do you recognise a louder sound of the same pitch?',
		'taller',
		[
			['taller', 'The wave rises higher and dips lower'],
			['closer', 'The peaks are closer together'],
			['wider', 'The wave fills more time']
		],
		'Larger amplitude means a taller waveform; pitch changes how close the peaks are.'
	),
	choiceQuestion(
		'volume-q3',
		'volume',
		'physical',
		'Which control changes loudness without changing pitch?',
		'amplitude',
		[
			['amplitude', 'Amplitude'],
			['frequency', 'Frequency'],
			['waveform', 'Waveform shape']
		],
		'Frequency sets pitch; amplitude sets volume.'
	),
	choiceQuestion(
		'volume-q4',
		'volume',
		'psychoacoustic',
		'How is sound amplitude perceived?',
		'loudness',
		[
			['loudness', 'As loudness'],
			['pitch', 'As pitch'],
			['timbre', 'As timbre']
		],
		'The ear translates physical amplitude into perceived loudness.'
	)
];

const VOLUME_TOPIC: V2Topic = {
	id: 'volume',
	parentId: 'sound-acoustics',
	title: 'Volume and amplitude',
	titleKey: 'v2_volume_title',
	activity: {
		id: 'activity-volume',
		topicId: 'volume',
		titleKey: 'v2_volume_activity_title',
		descriptionKey: 'v2_volume_activity_description',
		layer: 'physical',
		requiresNotation: false,
		tutorial: {
			steps: [
				{
					id: 'volume-amplitude',
					title: { messageKey: 'v2_volume_step_1_title' },
					body: { messageKey: 'v2_volume_step_1_body' },
					instruction: { messageKey: 'v2_volume_step_1_instruction' },
					blocks: [{ kind: 'sound-properties', frequency: 440, amplitude: 0.5, waveform: 'sine' }],
					representations: ['waveform', 'audio'],
					miniQuiz: {
						questionIds: ['volume-q1', 'volume-q2'],
						allowSkip: true
					}
				},
				{
					id: 'volume-compare',
					title: { messageKey: 'v2_volume_step_2_title' },
					body: { messageKey: 'v2_volume_step_2_body' },
					instruction: { messageKey: 'v2_volume_step_2_instruction' },
					blocks: [
						{
							kind: 'sound-lab',
							mode: 'lab',
							preset: 'single',
							views: ['waveform', 'spectrum'],
							oscillators: [
								{ id: 'a', frequency: 440, amplitude: 0.25, waveform: 'sine', phase: 0 }
							]
						}
					],
					representations: ['waveform', 'spectrum', 'audio'],
					miniQuiz: {
						questionIds: ['volume-q3', 'volume-q4'],
						allowSkip: true
					}
				}
			]
		},
		pool: { questions: VOLUME_POOL }
	},
	explore: [
		explore(
			'explore-volume',
			'v2_explore_volume_title',
			'v2_explore_volume_description',
			'physical',
			'sound-properties',
			'waveform',
			['waveform', 'spectrum', 'audio']
		)
	]
};

const WAVEFORM_POOL: V2Question[] = [
	choiceQuestion(
		'waveform-q1',
		'waveform',
		'physical',
		'What is the difference between a musical note and noise?',
		'periodic',
		[
			['periodic', 'A note repeats a regular wave; noise is irregular'],
			['frequency', 'A note has no frequency and noise has one'],
			['loud', 'A note is always louder than noise']
		],
		'A periodic wave repeats the same shape; noise has no stable repeating pattern.'
	),
	choiceQuestion(
		'waveform-q2',
		'waveform',
		'physical',
		'Which waveform is the simplest periodic wave, with only the fundamental frequency?',
		'sine',
		[
			['sine', 'A sine wave'],
			['square', 'A square wave'],
			['noise', 'White noise']
		],
		'A sine wave has one frequency and no extra harmonics.'
	),
	choiceQuestion(
		'waveform-q3',
		'waveform',
		'physical',
		'Which view shows how a waveform changes over time?',
		'waveform',
		[
			['waveform', 'The waveform'],
			['spectrum', 'The spectrum'],
			['spectrogram', 'The spectrogram']
		],
		'The waveform is amplitude against time.'
	),
	choiceQuestion(
		'waveform-q4',
		'waveform',
		'physical',
		'What does a spectrogram add compared with a single spectrum?',
		'time',
		[
			['time', 'It shows how frequencies change over time'],
			['pitch', 'It names the note'],
			['volume', 'It measures only loudness']
		],
		'A spectrogram stacks spectra over time, with time on the horizontal axis.'
	)
];

const WAVEFORM_TOPIC: V2Topic = {
	id: 'waveform',
	parentId: 'sound-acoustics',
	title: 'Waveform and noise',
	titleKey: 'v2_waveform_title',
	activity: {
		id: 'activity-waveform',
		topicId: 'waveform',
		titleKey: 'v2_waveform_activity_title',
		descriptionKey: 'v2_waveform_activity_description',
		layer: 'physical',
		requiresNotation: false,
		tutorial: {
			steps: [
				{
					id: 'waveform-notes',
					title: { messageKey: 'v2_waveform_step_1_title' },
					body: { messageKey: 'v2_waveform_step_1_body' },
					instruction: { messageKey: 'v2_waveform_step_1_instruction' },
					blocks: [
						{
							kind: 'sound-lab',
							mode: 'waveform',
							preset: 'harmonics',
							views: ['waveform', 'spectrum', 'spectrogram'],
							oscillators: [
								{ id: 'a', frequency: 220, amplitude: 0.5, waveform: 'sawtooth', phase: 0 }
							]
						},
						{ kind: 'envelope', preset: 'piano', frequency: 330 }
					],
					representations: ['waveform', 'spectrum', 'audio'],
					miniQuiz: {
						questionIds: ['waveform-q1', 'waveform-q2'],
						allowSkip: true
					}
				},
				{
					id: 'waveform-noise',
					title: { messageKey: 'v2_waveform_step_2_title' },
					body: { messageKey: 'v2_waveform_step_2_body' },
					instruction: { messageKey: 'v2_waveform_step_2_instruction' },
					blocks: [
						{
							kind: 'sound-lab',
							mode: 'noise',
							preset: 'noise',
							views: ['waveform', 'spectrum', 'spectrogram'],
							oscillators: [
								{ id: 'a', frequency: 440, amplitude: 0.4, waveform: 'noise', phase: 0 },
								{ id: 'b', frequency: 440, amplitude: 0.4, waveform: 'sine', phase: 0 }
							]
						}
					],
					representations: ['waveform', 'spectrum', 'audio'],
					miniQuiz: {
						questionIds: ['waveform-q3', 'waveform-q4'],
						allowSkip: true
					}
				}
			]
		},
		pool: { questions: WAVEFORM_POOL }
	},
	explore: [
		explore(
			'explore-waveform',
			'v2_explore_waveform_title',
			'v2_explore_waveform_description',
			'physical',
			'sound-lab',
			'waveform',
			['waveform', 'spectrum', 'audio']
		)
	]
};

const HEARING_RANGE_POOL: V2Question[] = [
	choiceQuestion(
		'hearing-range-q1',
		'hearing-range',
		'psychoacoustic',
		'Which range is usually considered the human hearing range?',
		'20-20k',
		[
			['20-20k', 'About 20 Hz to 20 kHz'],
			['2-200', 'About 2 Hz to 200 Hz'],
			['200-2k', 'About 200 Hz to 2 kHz']
		],
		'Healthy young ears hear from about 20 Hz up to 20 kHz, though this narrows with age.',
		['audio', 'waveform']
	),
	choiceQuestion(
		'hearing-range-q2',
		'hearing-range',
		'psychoacoustic',
		'What is a sound below 20 Hz called?',
		'infrasound',
		[
			['infrasound', 'Infrasound'],
			['ultrasound', 'Ultrasound'],
			['midrange', 'Midrange']
		],
		'Below 20 Hz is infrasound; above 20 kHz is ultrasound.',
		['audio', 'waveform']
	),
	choiceQuestion(
		'hearing-range-q3',
		'hearing-range',
		'psychoacoustic',
		'What is a sound above 20 kHz called?',
		'ultrasound',
		[
			['ultrasound', 'Ultrasound'],
			['infrasound', 'Infrasound'],
			['overtone', 'An overtone']
		],
		'Frequencies above 20 kHz are ultrasound and are not heard by humans.',
		['audio', 'waveform']
	),
	choiceQuestion(
		'hearing-range-q4',
		'hearing-range',
		'psychoacoustic',
		'Why should the app not play a 10 Hz tone as a deep sound?',
		'clicks',
		[
			['clicks', 'Below 20 Hz the ear hears separate clicks, not a low pitch'],
			['damage', 'Because 10 Hz is too loud to play'],
			['digital', 'Because speakers cannot move slowly']
		],
		'A 10 Hz sine would be perceived as separate pulses or clicks, not a continuous deep tone.',
		['audio', 'waveform']
	)
];

const HEARING_RANGE_TOPIC: V2Topic = {
	id: 'hearing-range',
	parentId: 'sound-acoustics',
	title: 'Hearing range',
	titleKey: 'v2_hearing_range_title',
	activity: {
		id: 'activity-hearing-range',
		topicId: 'hearing-range',
		titleKey: 'v2_hearing_range_activity_title',
		descriptionKey: 'v2_hearing_range_activity_description',
		layer: 'psychoacoustic',
		requiresNotation: false,
		tutorial: {
			steps: [
				{
					id: 'hearing-range-boundaries',
					title: { messageKey: 'v2_hearing_range_step_1_title' },
					body: { messageKey: 'v2_hearing_range_step_1_body' },
					instruction: { messageKey: 'v2_hearing_range_step_1_instruction' },
					blocks: [{ kind: 'hearing-range', frequency: 440 }],
					representations: ['waveform', 'audio'],
					miniQuiz: {
						questionIds: ['hearing-range-q1', 'hearing-range-q2'],
						allowSkip: true
					}
				},
				{
					id: 'hearing-range-limits',
					title: { messageKey: 'v2_hearing_range_step_2_title' },
					body: { messageKey: 'v2_hearing_range_step_2_body' },
					instruction: { messageKey: 'v2_hearing_range_step_2_instruction' },
					blocks: [{ kind: 'hearing-range', frequency: 12000 }],
					representations: ['waveform', 'audio'],
					miniQuiz: {
						questionIds: ['hearing-range-q3', 'hearing-range-q4'],
						allowSkip: true
					}
				}
			]
		},
		pool: { questions: HEARING_RANGE_POOL }
	},
	explore: [
		explore(
			'explore-hearing-range',
			'v2_explore_hearing_range_title',
			'v2_explore_hearing_range_description',
			'psychoacoustic',
			'hearing-range',
			'waveform',
			['waveform', 'audio']
		)
	]
};

const FREQUENCY_PERCEPTION_POOL: V2Question[] = [
	choiceQuestion(
		'frequency-perception-q1',
		'frequency-perception',
		'psychoacoustic',
		'How does the brain perceive frequency?',
		'pitch',
		[
			['pitch', 'As pitch'],
			['loudness', 'As loudness'],
			['timbre', 'As timbre']
		],
		'Frequency is heard as pitch; a higher frequency sounds higher.',
		['audio', 'waveform']
	),
	choiceQuestion(
		'frequency-perception-q2',
		'frequency-perception',
		'psychoacoustic',
		'Doubling a frequency raises the pitch by how much?',
		'octave',
		[
			['octave', 'One octave'],
			['fifth', 'A perfect fifth'],
			['semitone', 'One semitone']
		],
		'A 2:1 frequency ratio is an octave: 220 Hz to 440 Hz, for example.',
		['audio', 'waveform']
	),
	choiceQuestion(
		'frequency-perception-q3',
		'frequency-perception',
		'psychoacoustic',
		'Which two frequencies are one octave apart?',
		'220-440',
		[
			['220-440', '220 Hz and 440 Hz'],
			['220-330', '220 Hz and 330 Hz'],
			['220-660', '220 Hz and 660 Hz']
		],
		'An octave doubles the frequency.',
		['audio', 'waveform']
	),
	choiceQuestion(
		'frequency-perception-q4',
		'frequency-perception',
		'psychoacoustic',
		'Does the ear hear every frequency inside 20 Hz–20 kHz equally well?',
		'sensitivity',
		[
			['sensitivity', 'No, the ear is most sensitive around 2–5 kHz'],
			['equally', 'Yes, all frequencies sound equally loud'],
			['none', 'No, only frequencies below 100 Hz are audible']
		],
		'Hearing sensitivity varies with frequency, peaking around 2–5 kHz.',
		['audio', 'waveform']
	)
];

const FREQUENCY_PERCEPTION_TOPIC: V2Topic = {
	id: 'frequency-perception',
	parentId: 'sound-acoustics',
	title: 'Frequency perception',
	titleKey: 'v2_frequency_perception_title',
	activity: {
		id: 'activity-frequency-perception',
		topicId: 'frequency-perception',
		titleKey: 'v2_frequency_perception_activity_title',
		descriptionKey: 'v2_frequency_perception_activity_description',
		layer: 'psychoacoustic',
		requiresNotation: false,
		tutorial: {
			steps: [
				{
					id: 'frequency-perception-pitch',
					title: { messageKey: 'v2_frequency_perception_step_1_title' },
					body: { messageKey: 'v2_frequency_perception_step_1_body' },
					instruction: { messageKey: 'v2_frequency_perception_step_1_instruction' },
					blocks: [
						{ kind: 'hearing-range', frequency: 440 },
						{ kind: 'sound-properties', frequency: 220, amplitude: 0.4, waveform: 'sine' }
					],
					representations: ['waveform', 'audio'],
					miniQuiz: {
						questionIds: ['frequency-perception-q1', 'frequency-perception-q2'],
						allowSkip: true
					}
				},
				{
					id: 'frequency-perception-octaves',
					title: { messageKey: 'v2_frequency_perception_step_2_title' },
					body: { messageKey: 'v2_frequency_perception_step_2_body' },
					instruction: { messageKey: 'v2_frequency_perception_step_2_instruction' },
					blocks: [
						{
							kind: 'sound-properties',
							frequency: 880,
							amplitude: 0.4,
							waveform: 'sine'
						}
					],
					representations: ['waveform', 'audio'],
					miniQuiz: {
						questionIds: ['frequency-perception-q3', 'frequency-perception-q4'],
						allowSkip: true
					}
				}
			]
		},
		pool: { questions: FREQUENCY_PERCEPTION_POOL }
	},
	explore: [
		explore(
			'explore-frequency-perception',
			'v2_explore_frequency_perception_title',
			'v2_explore_frequency_perception_description',
			'psychoacoustic',
			'hearing-range',
			'waveform',
			['waveform', 'audio']
		)
	]
};

const SIMULTANEOUS_FREQUENCIES_POOL: V2Question[] = [
	choiceQuestion(
		'simultaneous-frequencies-q1',
		'simultaneous-frequencies',
		'psychoacoustic',
		'Two different frequencies play at the same time. What does the spectrum show?',
		'two',
		[
			['two', 'Two separate peaks, one for each frequency'],
			['one', 'Only one peak at the average frequency'],
			['none', 'No peaks because the frequencies cancel']
		],
		'The spectrum separates simultaneous tones into distinct frequency peaks.'
	),
	choiceQuestion(
		'simultaneous-frequencies-q2',
		'simultaneous-frequencies',
		'psychoacoustic',
		'What does the combined waveform of two frequencies look like?',
		'sum',
		[
			['sum', 'The sum of both waves, with a more complex shape'],
			['pure', 'Always a simple sine wave'],
			['silence', 'Always silence']
		],
		'The air pressure at each instant is the sum of the two waves.'
	),
	choiceQuestion(
		'simultaneous-frequencies-q3',
		'simultaneous-frequencies',
		'psychoacoustic',
		'Can the ear usually separate two well-spaced simultaneous frequencies?',
		'yes',
		[
			['yes', 'Yes, it hears them as distinct pitches'],
			['no', 'No, it always hears only one pitch'],
			['only', 'Only if they have the same amplitude']
		],
		'The inner ear resolves frequencies that are sufficiently far apart.'
	),
	choiceQuestion(
		'simultaneous-frequencies-q4',
		'simultaneous-frequencies',
		'psychoacoustic',
		'Three simultaneous frequencies at 261, 330 and 392 Hz form which familiar sound?',
		'chord',
		[
			['chord', 'A major triad'],
			['noise', 'White noise'],
			['click', 'A single click']
		],
		'Those are roughly C4, E4 and G4: the notes of a C major triad.'
	)
];

const SIMULTANEOUS_FREQUENCIES_TOPIC: V2Topic = {
	id: 'simultaneous-frequencies',
	parentId: 'sound-acoustics',
	title: 'Simultaneous frequencies',
	titleKey: 'v2_simultaneous_frequencies_title',
	activity: {
		id: 'activity-simultaneous-frequencies',
		topicId: 'simultaneous-frequencies',
		titleKey: 'v2_simultaneous_frequencies_activity_title',
		descriptionKey: 'v2_simultaneous_frequencies_activity_description',
		layer: 'psychoacoustic',
		requiresNotation: false,
		tutorial: {
			steps: [
				{
					id: 'simultaneous-frequencies-mix',
					title: { messageKey: 'v2_simultaneous_frequencies_step_1_title' },
					body: { messageKey: 'v2_simultaneous_frequencies_step_1_body' },
					instruction: { messageKey: 'v2_simultaneous_frequencies_step_1_instruction' },
					blocks: [
						{
							kind: 'sound-lab',
							mode: 'lab',
							preset: 'chord',
							views: ['waveform', 'spectrum', 'spectrogram'],
							oscillators: [
								{ id: 'a', frequency: 261.63, amplitude: 0.3, waveform: 'triangle', phase: 0 },
								{ id: 'b', frequency: 329.63, amplitude: 0.3, waveform: 'triangle', phase: 0 },
								{ id: 'c', frequency: 392, amplitude: 0.3, waveform: 'triangle', phase: 0 }
							]
						}
					],
					representations: ['waveform', 'spectrum', 'audio'],
					miniQuiz: {
						questionIds: ['simultaneous-frequencies-q1', 'simultaneous-frequencies-q2'],
						allowSkip: true
					}
				},
				{
					id: 'simultaneous-frequencies-ear',
					title: { messageKey: 'v2_simultaneous_frequencies_step_2_title' },
					body: { messageKey: 'v2_simultaneous_frequencies_step_2_body' },
					instruction: { messageKey: 'v2_simultaneous_frequencies_step_2_instruction' },
					blocks: [
						{
							kind: 'sound-lab',
							mode: 'lab',
							preset: 'chord',
							views: ['waveform', 'spectrum'],
							oscillators: [
								{ id: 'a', frequency: 440, amplitude: 0.25, waveform: 'sine', phase: 0 },
								{ id: 'b', frequency: 660, amplitude: 0.25, waveform: 'sine', phase: 0 }
							]
						}
					],
					representations: ['waveform', 'spectrum', 'audio'],
					miniQuiz: {
						questionIds: ['simultaneous-frequencies-q3', 'simultaneous-frequencies-q4'],
						allowSkip: true
					}
				}
			]
		},
		pool: { questions: SIMULTANEOUS_FREQUENCIES_POOL }
	},
	explore: [
		explore(
			'explore-simultaneous-frequencies',
			'v2_explore_simultaneous_frequencies_title',
			'v2_explore_simultaneous_frequencies_description',
			'psychoacoustic',
			'sound-lab',
			'waveform',
			['waveform', 'spectrum', 'audio']
		)
	]
};

const HARMONICS_POOL: V2Question[] = [
	choiceQuestion(
		'harmonics-q1',
		'harmonics',
		'physical',
		'What are the harmonics of a periodic sound?',
		'multiples',
		[
			['multiples', 'Whole-number multiples of the fundamental frequency'],
			['random', 'Random frequencies unrelated to the fundamental'],
			['below', 'Frequencies below the fundamental']
		],
		'Harmonics sit at 2×, 3×, 4× the fundamental frequency.'
	),
	choiceQuestion(
		'harmonics-q2',
		'harmonics',
		'physical',
		'Which harmonic is one octave above the fundamental?',
		'second',
		[
			['second', 'The second harmonic (2×)'],
			['third', 'The third harmonic (3×)'],
			['fourth', 'The fourth harmonic (4×)']
		],
		'Doubling the frequency is the second harmonic, an octave higher.'
	),
	choiceQuestion(
		'harmonics-q3',
		'harmonics',
		'physical',
		'Which waveform shows only the fundamental in the spectrum?',
		'sine',
		[
			['sine', 'A sine wave'],
			['sawtooth', 'A sawtooth wave'],
			['square', 'A square wave']
		],
		'A sine wave has no overtones; other shapes add harmonic peaks.'
	),
	choiceQuestion(
		'harmonics-q4',
		'harmonics',
		'physical',
		'What does the balance of harmonics shape?',
		'timbre',
		[
			['timbre', 'The timbre of the sound'],
			['pitch', 'Only the pitch'],
			['duration', 'Only the duration']
		],
		'Same pitch, different harmonic balance gives a different timbre.'
	)
];

const HARMONICS_TOPIC: V2Topic = {
	id: 'harmonics',
	parentId: 'sound-acoustics',
	title: 'Harmonics inside a sound',
	titleKey: 'v2_harmonics_title',
	activity: {
		id: 'activity-harmonics',
		topicId: 'harmonics',
		titleKey: 'v2_harmonics_activity_title',
		descriptionKey: 'v2_harmonics_activity_description',
		layer: 'physical',
		requiresNotation: false,
		tutorial: {
			steps: [
				{
					id: 'harmonics-series',
					title: { messageKey: 'v2_harmonics_step_1_title' },
					body: { messageKey: 'v2_harmonics_step_1_body' },
					instruction: { messageKey: 'v2_harmonics_step_1_instruction' },
					blocks: [
						{
							kind: 'sound-lab',
							mode: 'harmonics',
							preset: 'harmonics',
							views: ['waveform', 'spectrum'],
							oscillators: [
								{ id: 'a', frequency: 220, amplitude: 0.4, waveform: 'sawtooth', phase: 0 }
							]
						}
					],
					representations: ['waveform', 'spectrum', 'audio'],
					miniQuiz: {
						questionIds: ['harmonics-q1', 'harmonics-q2'],
						allowSkip: true
					}
				},
				{
					id: 'harmonics-timbre',
					title: { messageKey: 'v2_harmonics_step_2_title' },
					body: { messageKey: 'v2_harmonics_step_2_body' },
					instruction: { messageKey: 'v2_harmonics_step_2_instruction' },
					blocks: [
						{
							kind: 'sound-lab',
							mode: 'harmonics',
							preset: 'harmonics',
							views: ['waveform', 'spectrum', 'spectrogram'],
							oscillators: [
								{ id: 'a', frequency: 220, amplitude: 0.4, waveform: 'sawtooth', phase: 0 },
								{ id: 'b', frequency: 440, amplitude: 0.25, waveform: 'sine', phase: 0 }
							]
						}
					],
					representations: ['waveform', 'spectrum', 'audio'],
					miniQuiz: {
						questionIds: ['harmonics-q3', 'harmonics-q4'],
						allowSkip: true
					}
				}
			]
		},
		pool: { questions: HARMONICS_POOL }
	},
	explore: [
		explore(
			'explore-harmonics',
			'v2_explore_harmonics_title',
			'v2_explore_harmonics_description',
			'physical',
			'sound-lab',
			'spectrum',
			['waveform', 'spectrum', 'audio']
		)
	]
};

const STRINGS_POOL: V2Question[] = [
	choiceQuestion(
		'strings-q1',
		'strings',
		'physical',
		'What happens to a string pitch when you stop it exactly at its middle?',
		'octave',
		[
			['octave', 'It rises by one octave'],
			['fifth', 'It rises by a perfect fifth'],
			['lower', 'It drops by one octave']
		],
		'Halving the vibrating length doubles the frequency, an octave higher.'
	),
	choiceQuestion(
		'strings-q2',
		'strings',
		'physical',
		'Stopping a string at one third of its length multiplies the frequency by what ratio?',
		'three',
		[
			['three', '3×'],
			['two', '2×'],
			['four', '4×']
		],
		'Frequency is inversely proportional to the vibrating length: 1/(1/3) = 3.'
	),
	choiceQuestion(
		'strings-q3',
		'strings',
		'physical',
		'An open string vibrates at 220 Hz. What is the frequency when stopped at half its length?',
		'440',
		[
			['440', '440 Hz'],
			['110', '110 Hz'],
			['660', '660 Hz']
		],
		'Halving the length doubles the frequency.'
	),
	choiceQuestion(
		'strings-q4',
		'strings',
		'physical',
		'Which string experiment produces an octave above the open string?',
		'half',
		[
			['half', 'Stopping it at 1/2 of its length'],
			['third', 'Stopping it at 1/3 of its length'],
			['quarter', 'Stopping it at 1/4 of its length']
		],
		'Half the length gives twice the frequency: an octave.'
	)
];

const STRINGS_TOPIC: V2Topic = {
	id: 'strings',
	parentId: 'sound-acoustics',
	title: 'Strings and ratios',
	titleKey: 'v2_strings_title',
	activity: {
		id: 'activity-strings',
		topicId: 'strings',
		titleKey: 'v2_strings_activity_title',
		descriptionKey: 'v2_strings_activity_description',
		layer: 'physical',
		requiresNotation: false,
		tutorial: {
			steps: [
				{
					id: 'strings-open-stopped',
					title: { messageKey: 'v2_strings_step_1_title' },
					body: { messageKey: 'v2_strings_step_1_body' },
					instruction: { messageKey: 'v2_strings_step_1_instruction' },
					blocks: [{ kind: 'string-experiment', fundamental: 220, stoppedFraction: 1 }],
					representations: ['waveform', 'audio'],
					miniQuiz: {
						questionIds: ['strings-q1', 'strings-q2'],
						allowSkip: true
					}
				},
				{
					id: 'strings-fractions',
					title: { messageKey: 'v2_strings_step_2_title' },
					body: { messageKey: 'v2_strings_step_2_body' },
					instruction: { messageKey: 'v2_strings_step_2_instruction' },
					blocks: [{ kind: 'string-experiment', fundamental: 220, stoppedFraction: 0.5 }],
					representations: ['waveform', 'audio'],
					miniQuiz: {
						questionIds: ['strings-q3', 'strings-q4'],
						allowSkip: true
					}
				}
			]
		},
		pool: { questions: STRINGS_POOL }
	},
	explore: [
		explore(
			'explore-strings',
			'v2_explore_strings_title',
			'v2_explore_strings_description',
			'physical',
			'string-experiment',
			'waveform',
			['waveform', 'audio']
		)
	]
};

const INTERFERENCE_POOL: V2Question[] = [
	choiceQuestion(
		'interference-beating-q1',
		'interference-beating',
		'physical',
		'Two sine waves at 440 Hz and 444 Hz play together. What beat frequency do you hear?',
		'four',
		[
			['four', '4 Hz'],
			['two', '2 Hz'],
			['eight', '8 Hz']
		],
		'The beat frequency is the difference between the two frequencies: 444 − 440 = 4 Hz.'
	),
	choiceQuestion(
		'interference-beating-q2',
		'interference-beating',
		'physical',
		'How is the beat frequency of two close tones calculated?',
		'difference',
		[
			['difference', 'The absolute difference between their frequencies'],
			['sum', 'The sum of their frequencies'],
			['average', 'Their average frequency']
		],
		'Beats occur at |f1 − f2|.'
	),
	choiceQuestion(
		'interference-beating-q3',
		'interference-beating',
		'physical',
		'Two identical sine waves are 180° out of phase. What happens when they combine?',
		'cancel',
		[
			['cancel', 'They cancel each other'],
			['double', 'They double in amplitude'],
			['beat', 'They produce beats']
		],
		'Equal waves opposite in phase interfere destructively and cancel.'
	),
	choiceQuestion(
		'interference-beating-q4',
		'interference-beating',
		'physical',
		'What causes the slow rise and fall in volume when two close frequencies mix?',
		'interference',
		[
			['interference', 'Constructive and destructive interference'],
			['pitch', 'A slow change of pitch'],
			['amplitude', 'A change of the room volume']
		],
		'The waves drift in and out of phase, reinforcing then cancelling.'
	)
];

const INTERFERENCE_TOPIC: V2Topic = {
	id: 'interference-beating',
	parentId: 'sound-acoustics',
	title: 'Interference and beating',
	titleKey: 'v2_interference_beating_title',
	activity: {
		id: 'activity-interference-beating',
		topicId: 'interference-beating',
		titleKey: 'v2_interference_beating_activity_title',
		descriptionKey: 'v2_interference_beating_activity_description',
		layer: 'physical',
		requiresNotation: false,
		tutorial: {
			steps: [
				{
					id: 'interference-beating-beats',
					title: { messageKey: 'v2_interference_beating_step_1_title' },
					body: { messageKey: 'v2_interference_beating_step_1_body' },
					instruction: { messageKey: 'v2_interference_beating_step_1_instruction' },
					blocks: [
						{
							kind: 'sound-lab',
							mode: 'interference',
							preset: 'interference',
							views: ['waveform', 'spectrum'],
							oscillators: [
								{ id: 'a', frequency: 440, amplitude: 0.5, waveform: 'sine', phase: 0 },
								{ id: 'b', frequency: 444, amplitude: 0.5, waveform: 'sine', phase: 0 }
							]
						}
					],
					representations: ['waveform', 'spectrum', 'audio'],
					miniQuiz: {
						questionIds: ['interference-beating-q1', 'interference-beating-q2'],
						allowSkip: true
					}
				},
				{
					id: 'interference-beating-phase',
					title: { messageKey: 'v2_interference_beating_step_2_title' },
					body: { messageKey: 'v2_interference_beating_step_2_body' },
					instruction: { messageKey: 'v2_interference_beating_step_2_instruction' },
					blocks: [
						{
							kind: 'sound-lab',
							mode: 'interference',
							preset: 'interference',
							views: ['waveform', 'spectrum', 'spectrogram'],
							oscillators: [
								{ id: 'a', frequency: 440, amplitude: 0.5, waveform: 'sine', phase: 0 },
								{
									id: 'b',
									frequency: 440,
									amplitude: 0.5,
									waveform: 'sine',
									phase: Math.PI
								}
							]
						}
					],
					representations: ['waveform', 'spectrum', 'audio'],
					miniQuiz: {
						questionIds: ['interference-beating-q3', 'interference-beating-q4'],
						allowSkip: true
					}
				}
			]
		},
		pool: { questions: INTERFERENCE_POOL }
	},
	explore: [
		explore(
			'explore-interference-beating',
			'v2_explore_interference_beating_title',
			'v2_explore_interference_beating_description',
			'physical',
			'sound-lab',
			'waveform',
			['waveform', 'spectrum', 'audio']
		)
	]
};

const ADSR_ENVELOPE_POOL: V2Question[] = [
	choiceQuestion(
		'adsr-envelope-q1',
		'adsr-envelope',
		'physical',
		'Which ADSR stage sets how long the sound takes to rise to its peak level?',
		'attack',
		[
			['attack', 'Attack (A)'],
			['decay', 'Decay (D)'],
			['release', 'Release (R)']
		],
		'Attack controls the rise time along the horizontal time axis.',
		['waveform', 'audio']
	),
	choiceQuestion(
		'adsr-envelope-q2',
		'adsr-envelope',
		'physical',
		'On an envelope curve, what does the sustain (S) parameter control?',
		'vertical',
		[
			['vertical', 'The vertical level held after decay'],
			['horizontal', 'The horizontal duration of the hold'],
			['rise', 'The rise speed of the attack']
		],
		'Sustain sets a level (height on the vertical axis), not a duration; the hold duration is fixed.',
		['waveform', 'audio']
	),
	choiceQuestion(
		'adsr-envelope-q3',
		'adsr-envelope',
		'physical',
		'Which stage controls how long the sound fades away after the hold?',
		'release',
		[
			['release', 'Release (R)'],
			['decay', 'Decay (D)'],
			['attack', 'Attack (A)']
		],
		'Release is the fade-out time after the sustain stage.',
		['waveform', 'audio']
	),
	choiceQuestion(
		'adsr-envelope-q4',
		'adsr-envelope',
		'physical',
		'What happens when decay is set to zero?',
		'instant',
		[
			['instant', 'The level drops straight to the sustain level, safely'],
			['crash', 'The envelope crashes because it divides by zero'],
			['silent', 'The sound is always silent']
		],
		'A zero decay is valid: the envelope goes from the peak to the sustain level immediately, with no division by zero.',
		['waveform', 'audio']
	)
];

const ADSR_ENVELOPE_TOPIC: V2Topic = {
	id: 'adsr-envelope',
	parentId: 'sound-acoustics',
	title: 'ADSR envelope',
	titleKey: 'v2_adsr_envelope_title',
	activity: {
		id: 'activity-adsr-envelope',
		topicId: 'adsr-envelope',
		titleKey: 'v2_adsr_envelope_activity_title',
		descriptionKey: 'v2_adsr_envelope_activity_description',
		layer: 'physical',
		requiresNotation: false,
		tutorial: {
			steps: [
				{
					id: 'adsr-envelope-shape',
					title: { messageKey: 'v2_adsr_envelope_step_1_title' },
					body: { messageKey: 'v2_adsr_envelope_step_1_body' },
					instruction: { messageKey: 'v2_adsr_envelope_step_1_instruction' },
					blocks: [{ kind: 'envelope', preset: 'piano', frequency: 330 }],
					representations: ['waveform', 'audio'],
					miniQuiz: {
						questionIds: ['adsr-envelope-q1', 'adsr-envelope-q2'],
						allowSkip: true
					}
				},
				{
					id: 'adsr-envelope-loop',
					title: { messageKey: 'v2_adsr_envelope_step_2_title' },
					body: { messageKey: 'v2_adsr_envelope_step_2_body' },
					instruction: { messageKey: 'v2_adsr_envelope_step_2_instruction' },
					blocks: [{ kind: 'envelope', preset: 'organ', frequency: 440 }],
					representations: ['waveform', 'audio'],
					miniQuiz: {
						questionIds: ['adsr-envelope-q3', 'adsr-envelope-q4'],
						allowSkip: true
					}
				}
			]
		},
		pool: { questions: ADSR_ENVELOPE_POOL }
	},
	explore: [
		explore(
			'explore-adsr-envelope',
			'v2_explore_adsr_envelope_title',
			'v2_explore_adsr_envelope_description',
			'physical',
			'envelope',
			'waveform',
			['waveform', 'audio']
		)
	]
};

export const SOUND_TOPICS: V2Topic[] = [
	SOUND_PROPERTIES_TOPIC,
	VOLUME_TOPIC,
	WAVEFORM_TOPIC,
	HEARING_RANGE_TOPIC,
	FREQUENCY_PERCEPTION_TOPIC,
	SIMULTANEOUS_FREQUENCIES_TOPIC,
	HARMONICS_TOPIC,
	STRINGS_TOPIC,
	INTERFERENCE_TOPIC,
	ADSR_ENVELOPE_TOPIC
];

export const SOUND_LAB_EXPLORE = explore(
	'explore-sound-lab',
	'v2_explore_sound_lab_title',
	'v2_explore_sound_lab_description',
	'physical',
	'sound-lab',
	'waveform',
	['waveform', 'spectrum', 'audio']
);

export const SOUND_COLOUR_EXPLORE = explore(
	'explore-sound-colour',
	'v2_explore_sound_colour_title',
	'v2_explore_sound_colour_description',
	'physical',
	'sound-lab',
	'waveform',
	['waveform', 'spectrum', 'audio']
);
