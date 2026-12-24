import type { V2ContentCatalog, V2Question, V2Topic } from './v2';

// Minimal pilot content for the v2 Quiz mode (#25). The full v2 curriculum
// migration (#26) replaces this pilot catalog as the production source.

const NOTE_REPRESENTATIONS = ['staff', 'keyboard', 'grid', 'solfege'] as const;
const INTERVAL_REPRESENTATIONS = ['keyboard', 'staff', 'degrees'] as const;
const CHORD_REPRESENTATIONS = ['keyboard', 'staff', 'degrees'] as const;

const NOTE_QUESTIONS: V2Question[] = [
	{
		id: 'v2-note-e4',
		topicId: 'note-names',
		layer: 'cultural',
		tradition: 'western-common-practice',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Name this note.' },
		expectedAnswer: { type: 'note', value: { name: 'E', accidental: 0 } },
		representations: [...NOTE_REPRESENTATIONS],
		hint: { text: 'On the treble staff, the bottom line is E.' },
		parameters: {
			kind: 'note',
			allowAccidentals: false,
			promptNotes: ['E4']
		}
	},
	{
		id: 'v2-note-fsharp4',
		topicId: 'note-names',
		layer: 'cultural',
		tradition: 'western-common-practice',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Name this altered note.' },
		expectedAnswer: { type: 'note', value: { name: 'F', accidental: 1 } },
		representations: [...NOTE_REPRESENTATIONS],
		hint: { text: 'The sharp sign raises F by one semitone.' },
		parameters: {
			kind: 'note',
			allowAccidentals: true,
			allowNatural: true,
			accidentalDisplay: 'full',
			promptNotes: ['F#4']
		}
	},
	{
		id: 'v2-note-bflat4',
		topicId: 'note-names',
		layer: 'cultural',
		tradition: 'western-common-practice',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Name this altered note.' },
		expectedAnswer: { type: 'note', value: { name: 'B', accidental: -1 } },
		representations: [...NOTE_REPRESENTATIONS],
		hint: { text: 'The flat sign lowers B by one semitone.' },
		parameters: {
			kind: 'note',
			allowAccidentals: true,
			allowNatural: true,
			accidentalDisplay: 'symbols',
			promptNotes: ['Bb4']
		}
	}
];

const INTERVAL_QUESTIONS: V2Question[] = [
	{
		id: 'v2-interval-fifth',
		topicId: 'intervals',
		layer: 'cultural',
		tradition: 'western-common-practice',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Which interval separates these two notes?' },
		expectedAnswer: { type: 'interval', value: 'perfect-fifth' },
		representations: [...INTERVAL_REPRESENTATIONS],
		hint: { text: 'Count the letter names from the first note to the second, both included.' },
		parameters: {
			kind: 'choice',
			promptNotes: ['C4', 'G4'],
			options: [
				{
					id: 'perfect-fifth',
					text: 'Perfect fifth',
					messageKey: 'interval_label_perfect_fifth'
				},
				{ id: 'major-third', text: 'Major third', messageKey: 'interval_label_major_third' },
				{
					id: 'perfect-fourth',
					text: 'Perfect fourth',
					messageKey: 'interval_label_perfect_fourth'
				}
			]
		}
	},
	{
		id: 'v2-interval-semitones',
		topicId: 'intervals',
		layer: 'cultural',
		tradition: 'western-common-practice',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'How many semitones are in this interval?' },
		expectedAnswer: { type: 'number', value: 7 },
		representations: [...INTERVAL_REPRESENTATIONS],
		hint: { text: 'A perfect fifth spans seven semitones.' },
		parameters: {
			kind: 'number',
			promptNotes: ['C4', 'G4'],
			min: 0,
			max: 12
		}
	}
];

const CHORD_QUESTIONS: V2Question[] = [
	{
		id: 'v2-chord-c-major',
		topicId: 'chords',
		layer: 'cultural',
		tradition: 'western-common-practice',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Identify this chord.' },
		expectedAnswer: { type: 'chord', value: { root: 'C', quality: 'major' } },
		representations: [...CHORD_REPRESENTATIONS],
		hint: { text: 'The notes are spaced in major then minor thirds.' },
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
		id: 'v2-chord-bb-major',
		topicId: 'chords',
		layer: 'cultural',
		tradition: 'western-common-practice',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Identify this chord.' },
		expectedAnswer: { type: 'chord', value: { root: 'Bb', quality: 'major' } },
		representations: [...CHORD_REPRESENTATIONS],
		hint: { text: 'The lowest note is a lowered B.' },
		parameters: {
			kind: 'chord',
			allowAccidentals: true,
			allowNatural: true,
			accidentalDisplay: 'symbols',
			promptNotes: ['Bb4', 'D5', 'F5'],
			qualities: ['major', 'minor', 'diminished', 'augmented']
		}
	}
];

function pilotStep(id: string, representations: string[]) {
	return {
		id,
		blocks: [{ kind: 'text' as const, content: 'Explore the notion before naming it.' }],
		representations: representations as never
	};
}

const NOTE_NAMES_TOPIC: V2Topic = {
	id: 'note-names',
	parentId: 'notes',
	title: 'Note names',
	activity: {
		id: 'activity-note-names',
		topicId: 'note-names',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false,
		tutorial: { steps: [pilotStep('note-names-step-1', [...NOTE_REPRESENTATIONS])] },
		pool: { questions: NOTE_QUESTIONS }
	}
};

const INTERVALS_TOPIC: V2Topic = {
	id: 'intervals',
	parentId: 'intervals-section',
	title: 'Intervals',
	activity: {
		id: 'activity-intervals',
		topicId: 'intervals',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false,
		tutorial: { steps: [pilotStep('intervals-step-1', [...INTERVAL_REPRESENTATIONS])] },
		pool: { questions: INTERVAL_QUESTIONS }
	}
};

const CHORDS_TOPIC: V2Topic = {
	id: 'chords',
	parentId: 'chords-section',
	title: 'Chords',
	activity: {
		id: 'activity-chords',
		topicId: 'chords',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false,
		tutorial: { steps: [pilotStep('chords-step-1', [...CHORD_REPRESENTATIONS])] },
		pool: { questions: CHORD_QUESTIONS }
	}
};

export const v2PilotCatalog: V2ContentCatalog = {
	sections: [
		{ id: 'notes', title: 'Notes' },
		{ id: 'intervals-section', title: 'Intervals' },
		{ id: 'chords-section', title: 'Chords' }
	],
	topics: [NOTE_NAMES_TOPIC, INTERVALS_TOPIC, CHORDS_TOPIC]
};
