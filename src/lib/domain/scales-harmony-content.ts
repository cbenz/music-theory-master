import type { Layer } from './types';
import type { Explore, SectionQuiz, V2Question, V2Step, V2Topic } from './v2';

type Option = { id: string; text: string; messageKey: string };

function choiceQuestion(input: {
	id: string;
	topicId: string;
	statementKey: string;
	options: Option[];
	expected: string;
	layer?: Layer;
	representations?: V2Question['representations'];
	hintKey?: string;
}): V2Question {
	return {
		id: input.id,
		topicId: input.topicId,
		layer: input.layer ?? 'cultural',
		tradition: 'western-common-practice',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { messageKey: input.statementKey },
		expectedAnswer: { type: 'choice', value: input.expected },
		representations: input.representations ?? ['keyboard', 'degrees'],
		...(input.hintKey ? { hint: { messageKey: input.hintKey } } : {}),
		parameters: {
			kind: 'choice',
			options: input.options
		}
	};
}

function step(input: {
	id: string;
	titleKey: string;
	bodyKey: string;
	instructionKey: string;
	notes: string[];
	representations: V2Step['representations'];
	requiredNotes?: string[];
	minDistinctNotes?: number;
	miniQuizIds?: string[];
	chordSymbol?: string;
}): V2Step {
	return {
		id: input.id,
		title: { messageKey: input.titleKey },
		body: { messageKey: input.bodyKey },
		instruction: { messageKey: input.instructionKey },
		blocks: [
			{ kind: 'note-playground', notes: input.notes },
			...(input.chordSymbol ? [{ kind: 'chord' as const, symbol: input.chordSymbol }] : [])
		],
		representations: input.representations,
		...(input.requiredNotes || input.minDistinctNotes
			? {
					manipulationGate: {
						...(input.requiredNotes ? { requiredNotes: input.requiredNotes } : {}),
						...(input.minDistinctNotes ? { minDistinctNotes: input.minDistinctNotes } : {})
					}
				}
			: {}),
		...(input.miniQuizIds
			? { miniQuiz: { questionIds: input.miniQuizIds, allowSkip: true as const } }
			: {})
	};
}

function explore(
	id: string,
	titleKey: string,
	descriptionKey: string,
	toolId: string,
	layer: Layer,
	allowed: Explore['representations']['allowed'] = ['keyboard', 'grid', 'degrees']
): Explore {
	return {
		id,
		titleKey,
		descriptionKey,
		layer,
		...(layer === 'cultural' ? { tradition: 'western-common-practice' } : {}),
		toolId,
		requiresNotation: false,
		representations: { default: allowed[0], allowed }
	};
}

const MAJOR_SCALE_POOL: V2Question[] = [
	choiceQuestion({
		id: 'major-scale-degree-e',
		topicId: 'major-scale',
		statementKey: 'scales_q_major_degree_e',
		expected: '3',
		options: [
			{ id: '2', text: '2', messageKey: 'scales_option_degree_2' },
			{ id: '3', text: '3', messageKey: 'scales_option_degree_3' },
			{ id: '4', text: '4', messageKey: 'scales_option_degree_4' }
		],
		hintKey: 'scales_q_major_degree_e_hint'
	}),
	choiceQuestion({
		id: 'major-scale-note-degree-5',
		topicId: 'major-scale',
		statementKey: 'scales_q_major_note_degree_5',
		expected: 'G',
		options: [
			{ id: 'F', text: 'F', messageKey: 'scales_option_note_f' },
			{ id: 'G', text: 'G', messageKey: 'scales_option_note_g' },
			{ id: 'A', text: 'A', messageKey: 'scales_option_note_a' }
		],
		hintKey: 'scales_q_major_note_degree_5_hint'
	}),
	choiceQuestion({
		id: 'major-scale-step-pattern',
		topicId: 'major-scale',
		statementKey: 'scales_q_major_step_pattern',
		expected: 'ttsttts',
		options: [
			{
				id: 'ttsttts',
				text: 'Tone, tone, semitone, tone, tone, tone, semitone',
				messageKey: 'scales_option_major_pattern'
			},
			{
				id: 'tststst',
				text: 'Tone, semitone, tone, semitone, tone, semitone, tone',
				messageKey: 'scales_option_alternating_pattern'
			},
			{
				id: 'tttttts',
				text: 'Six tones then a semitone',
				messageKey: 'scales_option_six_tones_pattern'
			}
		],
		hintKey: 'scales_q_major_step_pattern_hint'
	}),
	choiceQuestion({
		id: 'major-scale-degree-b',
		topicId: 'major-scale',
		statementKey: 'scales_q_major_note_degree_7',
		expected: 'B',
		options: [
			{ id: 'A', text: 'A', messageKey: 'scales_option_note_a' },
			{ id: 'B', text: 'B', messageKey: 'scales_option_note_b' },
			{ id: 'C', text: 'C', messageKey: 'scales_option_note_c' }
		],
		hintKey: 'scales_q_major_note_degree_7_hint'
	})
];

const KEY_SIGNATURES_POOL: V2Question[] = [
	choiceQuestion({
		id: 'key-signatures-g-major-sharps',
		topicId: 'key-signatures',
		statementKey: 'scales_q_key_g_sharps',
		expected: '1',
		options: [
			{ id: '0', text: '0', messageKey: 'scales_option_sharp_0' },
			{ id: '1', text: '1', messageKey: 'scales_option_sharp_1' },
			{ id: '2', text: '2', messageKey: 'scales_option_sharp_2' }
		],
		hintKey: 'scales_q_key_g_sharps_hint'
	}),
	choiceQuestion({
		id: 'key-signatures-f-major-flat',
		topicId: 'key-signatures',
		statementKey: 'scales_q_key_f_flat',
		expected: 'F',
		options: [
			{ id: 'C', text: 'C', messageKey: 'scales_option_key_c' },
			{ id: 'F', text: 'F', messageKey: 'scales_option_key_f' },
			{ id: 'G', text: 'G', messageKey: 'scales_option_key_g' }
		],
		hintKey: 'scales_q_key_f_flat_hint'
	}),
	choiceQuestion({
		id: 'key-signatures-d-major-raised',
		topicId: 'key-signatures',
		statementKey: 'scales_q_key_d_raised',
		expected: 'F#',
		options: [
			{ id: 'C#', text: 'C♯', messageKey: 'scales_option_note_c_sharp' },
			{ id: 'F#', text: 'F♯', messageKey: 'scales_option_note_f_sharp' },
			{ id: 'G#', text: 'G♯', messageKey: 'scales_option_note_g_sharp' }
		],
		hintKey: 'scales_q_key_d_raised_hint'
	}),
	choiceQuestion({
		id: 'key-signatures-f-major-flats',
		topicId: 'key-signatures',
		statementKey: 'scales_q_key_f_flats',
		expected: '1',
		options: [
			{ id: '1', text: '1', messageKey: 'scales_option_flat_1' },
			{ id: '2', text: '2', messageKey: 'scales_option_flat_2' },
			{ id: '3', text: '3', messageKey: 'scales_option_flat_3' }
		],
		hintKey: 'scales_q_key_f_flats_hint'
	})
];

const MAJOR_SCALE_TOPIC: V2Topic = {
	id: 'major-scale',
	parentId: 'scales-keys',
	title: 'Major scale',
	titleKey: 'scales_topic_major_scale',
	activity: {
		id: 'activity-major-scale',
		topicId: 'major-scale',
		titleKey: 'scales_activity_major_scale_title',
		descriptionKey: 'scales_activity_major_scale_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false,
		tutorial: {
			steps: [
				step({
					id: 'major-scale-build',
					titleKey: 'scales_step_major_build_title',
					bodyKey: 'scales_step_major_build_body',
					instructionKey: 'scales_step_major_build_instruction',
					notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
					representations: ['keyboard', 'grid', 'degrees'],
					requiredNotes: ['C4'],
					minDistinctNotes: 3,
					miniQuizIds: ['major-scale-degree-e', 'major-scale-note-degree-5']
				}),
				step({
					id: 'major-scale-degrees',
					titleKey: 'scales_step_major_degrees_title',
					bodyKey: 'scales_step_major_degrees_body',
					instructionKey: 'scales_step_major_degrees_instruction',
					notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
					representations: ['keyboard', 'degrees'],
					requiredNotes: ['G4'],
					minDistinctNotes: 2,
					miniQuizIds: ['major-scale-step-pattern', 'major-scale-degree-b']
				})
			]
		},
		pool: { questions: MAJOR_SCALE_POOL }
	},
	explore: [
		explore(
			'explore-major-scale',
			'scales_explore_major_title',
			'scales_explore_major_description',
			'note-names',
			'cultural'
		)
	]
};

const KEY_SIGNATURES_TOPIC: V2Topic = {
	id: 'key-signatures',
	parentId: 'scales-keys',
	title: 'Key signatures',
	titleKey: 'scales_topic_key_signatures',
	activity: {
		id: 'activity-key-signatures',
		topicId: 'key-signatures',
		titleKey: 'scales_activity_key_signatures_title',
		descriptionKey: 'scales_activity_key_signatures_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false,
		tutorial: {
			steps: [
				step({
					id: 'key-signatures-sharps',
					titleKey: 'scales_step_keys_sharps_title',
					bodyKey: 'scales_step_keys_sharps_body',
					instructionKey: 'scales_step_keys_sharps_instruction',
					notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
					representations: ['keyboard', 'grid', 'degrees'],
					requiredNotes: ['F4'],
					minDistinctNotes: 2,
					miniQuizIds: ['key-signatures-g-major-sharps', 'key-signatures-f-major-flat']
				}),
				step({
					id: 'key-signatures-flats',
					titleKey: 'scales_step_keys_flats_title',
					bodyKey: 'scales_step_keys_flats_body',
					instructionKey: 'scales_step_keys_flats_instruction',
					notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
					representations: ['keyboard', 'degrees'],
					requiredNotes: ['B4'],
					minDistinctNotes: 2,
					miniQuizIds: ['key-signatures-d-major-raised', 'key-signatures-f-major-flats']
				})
			]
		},
		pool: { questions: KEY_SIGNATURES_POOL }
	}
};

const CHORDS_IN_KEY_POOL: V2Question[] = [
	choiceQuestion({
		id: 'chords-in-key-degree-one',
		topicId: 'chords-in-a-key',
		statementKey: 'harmony_q_chord_degree_one',
		expected: 'c-major',
		options: [
			{ id: 'c-major', text: 'C major', messageKey: 'harmony_option_c_major' },
			{ id: 'd-minor', text: 'D minor', messageKey: 'harmony_option_d_minor' },
			{ id: 'g-major', text: 'G major', messageKey: 'harmony_option_g_major' }
		],
		hintKey: 'harmony_q_chord_degree_one_hint'
	}),
	choiceQuestion({
		id: 'chords-in-key-degree-five',
		topicId: 'chords-in-a-key',
		statementKey: 'harmony_q_chord_degree_five',
		expected: 'g-major',
		options: [
			{ id: 'f-major', text: 'F major', messageKey: 'harmony_option_f_major' },
			{ id: 'g-major', text: 'G major', messageKey: 'harmony_option_g_major' },
			{ id: 'a-minor', text: 'A minor', messageKey: 'harmony_option_a_minor' }
		],
		hintKey: 'harmony_q_chord_degree_five_hint'
	}),
	choiceQuestion({
		id: 'chords-in-key-degree-six',
		topicId: 'chords-in-a-key',
		statementKey: 'harmony_q_chord_degree_six',
		expected: 'a-minor',
		options: [
			{ id: 'e-minor', text: 'E minor', messageKey: 'harmony_option_e_minor' },
			{ id: 'a-minor', text: 'A minor', messageKey: 'harmony_option_a_minor' },
			{ id: 'b-diminished', text: 'B diminished', messageKey: 'harmony_option_b_diminished' }
		],
		hintKey: 'harmony_q_chord_degree_six_hint'
	}),
	choiceQuestion({
		id: 'chords-in-key-degree-four',
		topicId: 'chords-in-a-key',
		statementKey: 'harmony_q_chord_degree_four',
		expected: 'f-major',
		options: [
			{ id: 'f-major', text: 'F major', messageKey: 'harmony_option_f_major' },
			{ id: 'g-major', text: 'G major', messageKey: 'harmony_option_g_major' },
			{ id: 'c-major', text: 'C major', messageKey: 'harmony_option_c_major' }
		],
		hintKey: 'harmony_q_chord_degree_four_hint'
	})
];

const CADENCES_POOL: V2Question[] = [
	choiceQuestion({
		id: 'cadences-i-iv-v-i',
		topicId: 'cadences',
		statementKey: 'harmony_q_cadence_i_iv_v_i',
		expected: 'c-f-g-c',
		options: [
			{ id: 'c-f-g-c', text: 'C – F – G – C', messageKey: 'harmony_option_c_f_g_c' },
			{ id: 'c-g-a-f', text: 'C – G – Am – F', messageKey: 'harmony_option_c_g_am_f' },
			{ id: 'c-d-g-c', text: 'C – Dm – G – C', messageKey: 'harmony_option_c_dm_g_c' }
		],
		hintKey: 'harmony_q_cadence_i_iv_v_i_hint'
	}),
	choiceQuestion({
		id: 'cadences-perfect-resolution',
		topicId: 'cadences',
		statementKey: 'harmony_q_cadence_perfect',
		expected: 'one',
		options: [
			{ id: 'one', text: 'I', messageKey: 'harmony_option_degree_one' },
			{ id: 'six', text: 'vi', messageKey: 'harmony_option_degree_six' },
			{ id: 'four', text: 'IV', messageKey: 'harmony_option_degree_four' }
		],
		hintKey: 'harmony_q_cadence_perfect_hint'
	}),
	choiceQuestion({
		id: 'cadences-deceptive-name',
		topicId: 'cadences',
		statementKey: 'harmony_q_cadence_deceptive_name',
		expected: 'deceptive',
		options: [
			{ id: 'perfect', text: 'Perfect cadence', messageKey: 'harmony_option_cadence_perfect' },
			{
				id: 'deceptive',
				text: 'Deceptive cadence',
				messageKey: 'harmony_option_cadence_deceptive'
			},
			{ id: 'half', text: 'Half cadence', messageKey: 'harmony_option_cadence_half' }
		],
		hintKey: 'harmony_q_cadence_deceptive_name_hint'
	}),
	choiceQuestion({
		id: 'cadences-return-home',
		topicId: 'cadences',
		statementKey: 'harmony_q_cadence_return_home',
		expected: 'c-major',
		options: [
			{ id: 'c-major', text: 'C major', messageKey: 'harmony_option_c_major' },
			{ id: 'f-major', text: 'F major', messageKey: 'harmony_option_f_major' },
			{ id: 'g-major', text: 'G major', messageKey: 'harmony_option_g_major' }
		],
		hintKey: 'harmony_q_cadence_return_home_hint'
	})
];

const CHORDS_IN_KEY_TOPIC: V2Topic = {
	id: 'chords-in-a-key',
	parentId: 'harmony-progressions',
	title: 'Chords in a key',
	titleKey: 'harmony_topic_chords_in_a_key',
	activity: {
		id: 'activity-chords-in-a-key',
		topicId: 'chords-in-a-key',
		titleKey: 'harmony_activity_chords_in_a_key_title',
		descriptionKey: 'harmony_activity_chords_in_a_key_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false,
		tutorial: {
			steps: [
				step({
					id: 'chords-in-key-triad',
					titleKey: 'harmony_step_triad_title',
					bodyKey: 'harmony_step_triad_body',
					instructionKey: 'harmony_step_triad_instruction',
					notes: ['C4', 'E4', 'G4', 'A4', 'B4'],
					representations: ['keyboard', 'grid', 'degrees'],
					requiredNotes: ['C4'],
					minDistinctNotes: 3,
					chordSymbol: 'C',
					miniQuizIds: ['chords-in-key-degree-one', 'chords-in-key-degree-five']
				}),
				step({
					id: 'chords-in-key-progression',
					titleKey: 'harmony_step_progression_title',
					bodyKey: 'harmony_step_progression_body',
					instructionKey: 'harmony_step_progression_instruction',
					notes: ['C4', 'E4', 'G4', 'F4', 'A4'],
					representations: ['keyboard', 'degrees'],
					requiredNotes: ['G4'],
					minDistinctNotes: 2,
					chordSymbol: 'G',
					miniQuizIds: ['chords-in-key-degree-six', 'chords-in-key-degree-four']
				})
			]
		},
		pool: { questions: CHORDS_IN_KEY_POOL }
	},
	explore: [
		explore(
			'explore-chords-in-key',
			'harmony_explore_chords_title',
			'harmony_explore_chords_description',
			'chords',
			'cultural',
			['keyboard', 'staff', 'degrees', 'audio']
		)
	]
};

const CADENCES_TOPIC: V2Topic = {
	id: 'cadences',
	parentId: 'harmony-progressions',
	title: 'Cadences',
	titleKey: 'harmony_topic_cadences',
	activity: {
		id: 'activity-cadences',
		topicId: 'cadences',
		titleKey: 'harmony_activity_cadences_title',
		descriptionKey: 'harmony_activity_cadences_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false,
		tutorial: {
			steps: [
				step({
					id: 'cadences-perfect',
					titleKey: 'harmony_step_perfect_title',
					bodyKey: 'harmony_step_perfect_body',
					instructionKey: 'harmony_step_perfect_instruction',
					notes: ['C4', 'E4', 'G4', 'B4', 'D4'],
					representations: ['keyboard', 'grid', 'degrees'],
					requiredNotes: ['G4'],
					minDistinctNotes: 2,
					chordSymbol: 'G7',
					miniQuizIds: ['cadences-i-iv-v-i', 'cadences-perfect-resolution']
				}),
				step({
					id: 'cadences-deceptive',
					titleKey: 'harmony_step_deceptive_title',
					bodyKey: 'harmony_step_deceptive_body',
					instructionKey: 'harmony_step_deceptive_instruction',
					notes: ['C4', 'E4', 'G4', 'A4', 'C5'],
					representations: ['keyboard', 'degrees'],
					requiredNotes: ['C4'],
					minDistinctNotes: 2,
					chordSymbol: 'Am',
					miniQuizIds: ['cadences-deceptive-name', 'cadences-return-home']
				})
			]
		},
		pool: { questions: CADENCES_POOL }
	}
};

export const SCALES_TOPICS: V2Topic[] = [MAJOR_SCALE_TOPIC, KEY_SIGNATURES_TOPIC];
export const HARMONY_TOPICS: V2Topic[] = [CHORDS_IN_KEY_TOPIC, CADENCES_TOPIC];

export const SCALES_SECTION_EXPLORERS: Explore[] = [
	explore(
		'explore-scales',
		'scales_explore_section_title',
		'scales_explore_section_description',
		'note-names',
		'cultural'
	)
];

export const HARMONY_SECTION_EXPLORERS: Explore[] = [
	explore(
		'explore-harmony',
		'harmony_explore_section_title',
		'harmony_explore_section_description',
		'chords',
		'cultural',
		['keyboard', 'staff', 'degrees', 'audio']
	)
];

export const SCALES_SECTION_QUIZ: SectionQuiz = {
	id: 'quiz-scales-keys-recap',
	sectionId: 'scales-keys',
	titleKey: 'scales_section_quiz_title',
	descriptionKey: 'scales_section_quiz_description',
	requiresNotation: false,
	questions: [
		MAJOR_SCALE_POOL[0],
		MAJOR_SCALE_POOL[1],
		MAJOR_SCALE_POOL[2],
		MAJOR_SCALE_POOL[3],
		KEY_SIGNATURES_POOL[0],
		KEY_SIGNATURES_POOL[1],
		KEY_SIGNATURES_POOL[2],
		KEY_SIGNATURES_POOL[3]
	]
};

export const HARMONY_SECTION_QUIZ: SectionQuiz = {
	id: 'quiz-harmony-progressions-recap',
	sectionId: 'harmony-progressions',
	titleKey: 'harmony_section_quiz_title',
	descriptionKey: 'harmony_section_quiz_description',
	requiresNotation: false,
	questions: [
		CHORDS_IN_KEY_POOL[0],
		CHORDS_IN_KEY_POOL[1],
		CHORDS_IN_KEY_POOL[2],
		CHORDS_IN_KEY_POOL[3],
		CADENCES_POOL[0],
		CADENCES_POOL[1],
		CADENCES_POOL[2],
		CADENCES_POOL[3]
	]
};
