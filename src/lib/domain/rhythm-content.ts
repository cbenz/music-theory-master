import type { Layer, Layer as LayerType } from './types';
import type { RhythmValueSpec, TimeSignature } from './rhythm';
import type {
	Explore,
	MixedActivity,
	QuestionPool,
	SectionQuiz,
	V2Question,
	V2Step,
	V2Topic
} from './v2';

type Option = { id: string; text: string; messageKey: string };

function choiceQuestion(input: {
	id: string;
	topicId: string;
	statementKey: string;
	options: Option[];
	expected: string;
	layer?: Layer;
	production?: V2Question['production'];
	perception?: V2Question['perception'];
	format?: V2Question['format'];
	hintKey?: string;
}): V2Question {
	return {
		id: input.id,
		topicId: input.topicId,
		layer: input.layer ?? 'cultural',
		perception: input.perception ?? 'read',
		production: input.production ?? 'name',
		format: input.format ?? 'identify',
		statement: { messageKey: input.statementKey },
		expectedAnswer: { type: 'choice', value: input.expected },
		representations: ['grid'],
		...(input.hintKey ? { hint: { messageKey: input.hintKey } } : {}),
		parameters: {
			kind: 'choice',
			options: input.options
		}
	};
}

function numberQuestion(input: {
	id: string;
	topicId: string;
	statementKey: string;
	expected: number;
	unit?: string;
	min?: number;
	max?: number;
	step?: number;
	layer?: Layer;
	hintKey?: string;
}): V2Question {
	return {
		id: input.id,
		topicId: input.topicId,
		layer: input.layer ?? 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { messageKey: input.statementKey },
		expectedAnswer: { type: 'number', value: input.expected },
		representations: ['grid'],
		...(input.hintKey ? { hint: { messageKey: input.hintKey } } : {}),
		parameters: {
			kind: 'number',
			min: input.min ?? 0,
			max: input.max ?? 20,
			step: input.step ?? 0.1,
			...(input.unit ? { unit: input.unit } : {})
		}
	};
}

const OPTION_HALF: Option = {
	id: 'half',
	text: 'Half note',
	messageKey: 'rhythm_option_half_note'
};
const OPTION_QUARTER: Option = {
	id: 'quarter',
	text: 'Quarter note',
	messageKey: 'rhythm_option_quarter_note'
};
const OPTION_EIGHTH: Option = {
	id: 'eighth',
	text: 'Eighth note',
	messageKey: 'rhythm_option_eighth_note'
};

const NOTE_DURATION_POOL: V2Question[] = [
	choiceQuestion({
		id: 'rhythm-duration-q1',
		topicId: 'note-duration',
		statementKey: 'rhythm_q_duration_longer',
		options: [OPTION_HALF, OPTION_QUARTER],
		expected: 'half',
		layer: 'physical',
		hintKey: 'rhythm_q_duration_longer_hint'
	}),
	numberQuestion({
		id: 'rhythm-duration-q2',
		topicId: 'note-duration',
		statementKey: 'rhythm_q_duration_quarter_seconds',
		expected: 1,
		unit: 's',
		layer: 'physical'
	}),
	choiceQuestion({
		id: 'rhythm-duration-q3',
		topicId: 'note-duration',
		statementKey: 'rhythm_q_duration_compare',
		options: [
			{ id: 'first', text: 'The 0.5 s note', messageKey: 'rhythm_option_short_note' },
			{ id: 'second', text: 'The 2 s note', messageKey: 'rhythm_option_long_note' }
		],
		expected: 'second',
		layer: 'physical'
	}),
	numberQuestion({
		id: 'rhythm-duration-q4',
		topicId: 'note-duration',
		statementKey: 'rhythm_q_duration_eighth_seconds',
		expected: 0.5,
		unit: 's',
		layer: 'physical'
	})
];

const TEMPO_POOL: V2Question[] = [
	numberQuestion({
		id: 'rhythm-tempo-q1',
		topicId: 'tempo-metronome',
		statementKey: 'rhythm_q_tempo_60_seconds',
		expected: 1,
		unit: 's',
		layer: 'physical'
	}),
	numberQuestion({
		id: 'rhythm-tempo-q2',
		topicId: 'tempo-metronome',
		statementKey: 'rhythm_q_tempo_120_seconds',
		expected: 0.5,
		unit: 's',
		layer: 'physical'
	}),
	choiceQuestion({
		id: 'rhythm-tempo-q3',
		topicId: 'tempo-metronome',
		statementKey: 'rhythm_q_tempo_meaning',
		options: [
			{
				id: 'one-beat-per-second',
				text: 'One beat per second',
				messageKey: 'rhythm_option_one_beat_per_second'
			},
			{
				id: 'two-beats-per-second',
				text: 'Two beats per second',
				messageKey: 'rhythm_option_two_beats_per_second'
			},
			{
				id: 'one-beat-per-minute',
				text: 'One beat per minute',
				messageKey: 'rhythm_option_one_beat_per_minute'
			}
		],
		expected: 'one-beat-per-second',
		layer: 'physical'
	}),
	numberQuestion({
		id: 'rhythm-tempo-q4',
		topicId: 'tempo-metronome',
		statementKey: 'rhythm_q_tempo_90_beats_in_2s',
		expected: 3,
		unit: 'beats',
		layer: 'physical'
	})
];

const MEASURES_POOL: V2Question[] = [
	numberQuestion({
		id: 'rhythm-measure-q1',
		topicId: 'measures',
		statementKey: 'rhythm_q_measure_3_4',
		expected: 3,
		unit: 'beats',
		layer: 'physical'
	}),
	numberQuestion({
		id: 'rhythm-measure-q2',
		topicId: 'measures',
		statementKey: 'rhythm_q_measure_4_4',
		expected: 4,
		unit: 'beats',
		layer: 'physical'
	}),
	choiceQuestion({
		id: 'rhythm-measure-q3',
		topicId: 'measures',
		statementKey: 'rhythm_q_measure_fill_3_4',
		options: [
			{
				id: 'three-quarters',
				text: 'Three quarter notes',
				messageKey: 'rhythm_option_three_quarters'
			},
			{
				id: 'two-quarters',
				text: 'Two quarter notes',
				messageKey: 'rhythm_option_two_quarters'
			},
			{
				id: 'four-quarters',
				text: 'Four quarter notes',
				messageKey: 'rhythm_option_four_quarters'
			}
		],
		expected: 'three-quarters',
		layer: 'physical'
	}),
	choiceQuestion({
		id: 'rhythm-measure-q4',
		topicId: 'measures',
		statementKey: 'rhythm_q_measure_complete_4_4',
		options: [OPTION_HALF, OPTION_QUARTER, OPTION_EIGHTH],
		expected: 'half',
		layer: 'physical'
	})
];

const RHYTHMIC_VALUES_POOL: V2Question[] = [
	numberQuestion({
		id: 'rhythm-values-q1',
		topicId: 'rhythmic-values',
		statementKey: 'rhythm_q_value_half_beats',
		expected: 2,
		unit: 'beats',
		layer: 'physical'
	}),
	numberQuestion({
		id: 'rhythm-values-q2',
		topicId: 'rhythmic-values',
		statementKey: 'rhythm_q_value_eighth_beats',
		expected: 0.5,
		unit: 'beats',
		layer: 'physical'
	}),
	choiceQuestion({
		id: 'rhythm-values-q3',
		topicId: 'rhythmic-values',
		statementKey: 'rhythm_q_value_eighths_in_quarter',
		options: [
			{ id: 'one', text: '1', messageKey: 'rhythm_option_count_1' },
			{ id: 'two', text: '2', messageKey: 'rhythm_option_count_2' },
			{ id: 'three', text: '3', messageKey: 'rhythm_option_count_3' },
			{ id: 'four', text: '4', messageKey: 'rhythm_option_count_4' }
		],
		expected: 'two',
		layer: 'physical'
	}),
	choiceQuestion({
		id: 'rhythm-values-q4',
		topicId: 'rhythmic-values',
		statementKey: 'rhythm_q_value_four_beats',
		options: [
			{
				id: 'four-quarters',
				text: 'Four quarter notes',
				messageKey: 'rhythm_option_four_quarters'
			},
			{
				id: 'three-quarters',
				text: 'Three quarter notes',
				messageKey: 'rhythm_option_three_quarters'
			},
			{
				id: 'two-eighths',
				text: 'Two eighth notes',
				messageKey: 'rhythm_option_two_eighths'
			}
		],
		expected: 'four-quarters',
		layer: 'physical'
	})
];

const NOTATION_OPTIONS: Option[] = [
	{ id: 'quarter', text: '♩ Quarter note', messageKey: 'rhythm_option_symbol_quarter' },
	{ id: 'eighth', text: '♪ Eighth note', messageKey: 'rhythm_option_symbol_eighth' },
	{ id: 'half', text: '𝅗𝅥 Half note', messageKey: 'rhythm_option_symbol_half' }
];

const RHYTHMIC_NOTATION_POOL: V2Question[] = [
	choiceQuestion({
		id: 'rhythm-notation-q1',
		topicId: 'rhythmic-notation',
		statementKey: 'rhythm_q_notation_quarter_symbol',
		options: NOTATION_OPTIONS,
		expected: 'quarter'
	}),
	choiceQuestion({
		id: 'rhythm-notation-q2',
		topicId: 'rhythmic-notation',
		statementKey: 'rhythm_q_notation_eighth_symbol',
		options: NOTATION_OPTIONS,
		expected: 'eighth'
	}),
	choiceQuestion({
		id: 'rhythm-notation-q3',
		topicId: 'rhythmic-notation',
		statementKey: 'rhythm_q_notation_half_symbol',
		options: NOTATION_OPTIONS,
		expected: 'half'
	}),
	numberQuestion({
		id: 'rhythm-notation-q4',
		topicId: 'rhythmic-notation',
		statementKey: 'rhythm_q_notation_whole_beats',
		expected: 4,
		unit: 'beats'
	})
];

const DOTTED_TRIPLETS_POOL: V2Question[] = [
	numberQuestion({
		id: 'rhythm-dotted-q1',
		topicId: 'dotted-triplets',
		statementKey: 'rhythm_q_dotted_half_beats',
		expected: 3,
		unit: 'beats'
	}),
	numberQuestion({
		id: 'rhythm-dotted-q2',
		topicId: 'dotted-triplets',
		statementKey: 'rhythm_q_dotted_quarter_beats',
		expected: 1.5,
		unit: 'beats'
	}),
	choiceQuestion({
		id: 'rhythm-triplet-q3',
		topicId: 'dotted-triplets',
		statementKey: 'rhythm_q_triplet_eighths_per_quarter',
		options: [
			{ id: 'two', text: '2', messageKey: 'rhythm_option_count_2' },
			{ id: 'three', text: '3', messageKey: 'rhythm_option_count_3' },
			{ id: 'four', text: '4', messageKey: 'rhythm_option_count_4' }
		],
		expected: 'three'
	}),
	choiceQuestion({
		id: 'rhythm-dotted-q4',
		topicId: 'dotted-triplets',
		statementKey: 'rhythm_q_dotted_quarter_equals',
		options: [
			{
				id: 'quarter-plus-eighth',
				text: 'One quarter note plus one eighth note',
				messageKey: 'rhythm_option_quarter_plus_eighth'
			},
			{
				id: 'two-quarters',
				text: 'Two quarter notes',
				messageKey: 'rhythm_option_two_quarters'
			},
			{
				id: 'one-eighth',
				text: 'One eighth note',
				messageKey: 'rhythm_option_one_eighth'
			}
		],
		expected: 'quarter-plus-eighth'
	})
];

const QUARTER: RhythmValueSpec = { value: 'quarter' };
const HALF: RhythmValueSpec = { value: 'half' };
const EIGHTH: RhythmValueSpec = { value: 'eighth' };
const SIXTEENTH: RhythmValueSpec = { value: 'sixteenth' };
const DOTTED_QUARTER: RhythmValueSpec = { value: 'quarter', dots: 1 };
const DOTTED_HALF: RhythmValueSpec = { value: 'half', dots: 1 };
const TRIPLET_EIGHTH: RhythmValueSpec = { value: 'eighth', triplet: true };

const FOUR_FOUR: TimeSignature = { beats: 4, beatUnit: 4 };
const THREE_FOUR: TimeSignature = { beats: 3, beatUnit: 4 };

function step(input: {
	id: string;
	titleKey: string;
	bodyKey: string;
	instructionKey: string;
	blocks: V2Step['blocks'];
	miniQuizIds?: string[];
	gate?: boolean;
}): V2Step {
	return {
		id: input.id,
		title: { messageKey: input.titleKey },
		body: { messageKey: input.bodyKey },
		instruction: { messageKey: input.instructionKey },
		blocks: input.blocks,
		representations: ['grid'],
		representationLessons: [{ representation: 'grid', mode: 'manipulate' }],
		...(input.gate === false ? {} : { manipulationGate: { minInteractions: 1 } }),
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
	layer: LayerType
): Explore {
	return {
		id,
		titleKey,
		descriptionKey,
		layer,
		toolId,
		requiresNotation: false,
		representations: { default: 'grid', allowed: ['grid'] }
	};
}

function topic(input: {
	id: string;
	titleKey: string;
	descriptionKey: string;
	activityId: string;
	layer: Layer;
	steps: V2Step[];
	pool: V2Question[];
	explore?: Explore[];
}): V2Topic {
	const activity: MixedActivity = {
		id: input.activityId,
		topicId: input.id,
		titleKey: input.titleKey,
		descriptionKey: input.descriptionKey,
		layer: input.layer,
		requiresNotation: false,
		tutorial: { steps: input.steps },
		pool: { questions: input.pool } satisfies QuestionPool
	};
	return {
		id: input.id,
		parentId: 'rhythm-meter',
		title: input.titleKey,
		titleKey: input.titleKey,
		activity,
		...(input.explore ? { explore: input.explore } : {})
	};
}

const NOTE_DURATION_TOPIC = topic({
	id: 'note-duration',
	titleKey: 'rhythm_topic_note_duration',
	descriptionKey: 'rhythm_activity_note_duration_description',
	activityId: 'activity-note-duration',
	layer: 'physical',
	steps: [
		step({
			id: 'note-duration-explore',
			titleKey: 'rhythm_step_duration_title',
			bodyKey: 'rhythm_step_duration_body',
			instructionKey: 'rhythm_step_duration_instruction',
			blocks: [
				{
					kind: 'rhythm-duration',
					values: [SIXTEENTH, EIGHTH, QUARTER, HALF],
					tempo: 60
				}
			]
		}),
		step({
			id: 'note-duration-compare',
			titleKey: 'rhythm_step_duration_compare_title',
			bodyKey: 'rhythm_step_duration_compare_body',
			instructionKey: 'rhythm_step_duration_compare_instruction',
			blocks: [
				{
					kind: 'rhythm-pattern',
					values: [EIGHTH, EIGHTH, QUARTER, HALF],
					tempo: 60,
					showTempo: true
				}
			],
			miniQuizIds: ['rhythm-duration-q1', 'rhythm-duration-q2']
		})
	],
	pool: NOTE_DURATION_POOL,
	explore: [
		explore(
			'explore-rhythm-duration',
			'explore_rhythm_duration_title',
			'explore_rhythm_duration_description',
			'rhythm-duration',
			'physical'
		)
	]
});

const TEMPO_TOPIC = topic({
	id: 'tempo-metronome',
	titleKey: 'rhythm_topic_tempo_metronome',
	descriptionKey: 'rhythm_activity_tempo_metronome_description',
	activityId: 'activity-tempo-metronome',
	layer: 'physical',
	steps: [
		step({
			id: 'tempo-set',
			titleKey: 'rhythm_step_tempo_title',
			bodyKey: 'rhythm_step_tempo_body',
			instructionKey: 'rhythm_step_tempo_instruction',
			blocks: [
				{
					kind: 'rhythm-metronome',
					tempo: 60,
					minTempo: 40,
					maxTempo: 200,
					beats: 4
				}
			]
		}),
		step({
			id: 'tempo-seconds',
			titleKey: 'rhythm_step_tempo_seconds_title',
			bodyKey: 'rhythm_step_tempo_seconds_body',
			instructionKey: 'rhythm_step_tempo_seconds_instruction',
			blocks: [
				{
					kind: 'rhythm-metronome',
					tempo: 120,
					minTempo: 40,
					maxTempo: 200,
					beats: 4
				}
			],
			miniQuizIds: ['rhythm-tempo-q1', 'rhythm-tempo-q2']
		})
	],
	pool: TEMPO_POOL,
	explore: [
		explore(
			'explore-rhythm-tempo',
			'explore_rhythm_tempo_title',
			'explore_rhythm_tempo_description',
			'rhythm-tempo',
			'physical'
		)
	]
});

const MEASURES_TOPIC = topic({
	id: 'measures',
	titleKey: 'rhythm_topic_measures',
	descriptionKey: 'rhythm_activity_measures_description',
	activityId: 'activity-measures',
	layer: 'physical',
	steps: [
		step({
			id: 'measure-4-4',
			titleKey: 'rhythm_step_measure_4_4_title',
			bodyKey: 'rhythm_step_measure_4_4_body',
			instructionKey: 'rhythm_step_measure_4_4_instruction',
			blocks: [
				{
					kind: 'rhythm-measure',
					timeSignature: FOUR_FOUR,
					tempo: 80,
					values: [HALF, HALF],
					allowedValues: [HALF, QUARTER, EIGHTH, DOTTED_QUARTER]
				}
			]
		}),
		step({
			id: 'measure-3-4',
			titleKey: 'rhythm_step_measure_3_4_title',
			bodyKey: 'rhythm_step_measure_3_4_body',
			instructionKey: 'rhythm_step_measure_3_4_instruction',
			blocks: [
				{
					kind: 'rhythm-measure',
					timeSignature: THREE_FOUR,
					tempo: 80,
					values: [QUARTER, QUARTER, QUARTER],
					allowedValues: [HALF, QUARTER, EIGHTH, DOTTED_QUARTER]
				}
			],
			miniQuizIds: ['rhythm-measure-q1', 'rhythm-measure-q3']
		})
	],
	pool: MEASURES_POOL,
	explore: [
		explore(
			'explore-rhythm-measure',
			'explore_rhythm_measure_title',
			'explore_rhythm_measure_description',
			'rhythm-measure',
			'physical'
		)
	]
});

const RHYTHMIC_VALUES_TOPIC = topic({
	id: 'rhythmic-values',
	titleKey: 'rhythm_topic_rhythmic_values',
	descriptionKey: 'rhythm_activity_rhythmic_values_description',
	activityId: 'activity-rhythmic-values',
	layer: 'physical',
	steps: [
		step({
			id: 'values-play',
			titleKey: 'rhythm_step_values_play_title',
			bodyKey: 'rhythm_step_values_play_body',
			instructionKey: 'rhythm_step_values_play_instruction',
			blocks: [
				{
					kind: 'rhythm-pattern',
					values: [HALF, QUARTER, EIGHTH, EIGHTH],
					tempo: 60,
					showTempo: true
				}
			]
		}),
		step({
			id: 'values-build',
			titleKey: 'rhythm_step_values_build_title',
			bodyKey: 'rhythm_step_values_build_body',
			instructionKey: 'rhythm_step_values_build_instruction',
			blocks: [
				{
					kind: 'rhythm-pattern',
					values: [QUARTER, QUARTER, QUARTER, QUARTER],
					tempo: 90,
					editable: true,
					palette: [HALF, QUARTER, EIGHTH, SIXTEENTH],
					showTempo: true
				}
			],
			miniQuizIds: ['rhythm-values-q1', 'rhythm-values-q2']
		})
	],
	pool: RHYTHMIC_VALUES_POOL,
	explore: [
		explore(
			'explore-rhythm-values',
			'explore_rhythm_values_title',
			'explore_rhythm_values_description',
			'rhythm-values',
			'physical'
		)
	]
});

const RHYTHMIC_NOTATION_TOPIC = topic({
	id: 'rhythmic-notation',
	titleKey: 'rhythm_topic_rhythmic_notation',
	descriptionKey: 'rhythm_activity_rhythmic_notation_description',
	activityId: 'activity-rhythmic-notation',
	layer: 'cultural',
	steps: [
		step({
			id: 'notation-symbols',
			titleKey: 'rhythm_step_notation_title',
			bodyKey: 'rhythm_step_notation_body',
			instructionKey: 'rhythm_step_notation_instruction',
			blocks: [
				{
					kind: 'rhythm-pattern',
					values: [HALF, QUARTER, EIGHTH, EIGHTH],
					tempo: 60,
					notation: true,
					showTempo: true
				}
			]
		}),
		step({
			id: 'notation-match',
			titleKey: 'rhythm_step_notation_match_title',
			bodyKey: 'rhythm_step_notation_match_body',
			instructionKey: 'rhythm_step_notation_match_instruction',
			blocks: [
				{
					kind: 'rhythm-pattern',
					values: [QUARTER, EIGHTH, EIGHTH, HALF],
					tempo: 80,
					notation: true
				}
			],
			miniQuizIds: ['rhythm-notation-q1', 'rhythm-notation-q2']
		})
	],
	pool: RHYTHMIC_NOTATION_POOL
});

const DOTTED_TRIPLETS_TOPIC = topic({
	id: 'dotted-triplets',
	titleKey: 'rhythm_topic_dotted_triplets',
	descriptionKey: 'rhythm_activity_dotted_triplets_description',
	activityId: 'activity-dotted-triplets',
	layer: 'cultural',
	steps: [
		step({
			id: 'dotted-values',
			titleKey: 'rhythm_step_dotted_title',
			bodyKey: 'rhythm_step_dotted_body',
			instructionKey: 'rhythm_step_dotted_instruction',
			blocks: [
				{
					kind: 'rhythm-pattern',
					values: [DOTTED_HALF, QUARTER],
					tempo: 60,
					notation: true
				}
			]
		}),
		step({
			id: 'triplet-values',
			titleKey: 'rhythm_step_triplet_title',
			bodyKey: 'rhythm_step_triplet_body',
			instructionKey: 'rhythm_step_triplet_instruction',
			blocks: [
				{
					kind: 'rhythm-pattern',
					values: [TRIPLET_EIGHTH, TRIPLET_EIGHTH, TRIPLET_EIGHTH, QUARTER, QUARTER],
					tempo: 80,
					notation: true
				}
			],
			miniQuizIds: ['rhythm-triplet-q3', 'rhythm-dotted-q1']
		})
	],
	pool: DOTTED_TRIPLETS_POOL
});

const TAPPING_ACCURACY_POOL: V2Question[] = [
	numberQuestion({
		id: 'rhythm-tapping-q1',
		topicId: 'tapping-accuracy',
		statementKey: 'rhythm_q_tapping_tolerance_ms',
		expected: 250,
		unit: 'ms',
		min: 0,
		max: 1000,
		step: 1,
		layer: 'physical'
	}),
	choiceQuestion({
		id: 'rhythm-tapping-q2',
		topicId: 'tapping-accuracy',
		statementKey: 'rhythm_q_tapping_outside_window',
		options: [
			{
				id: 'out-of-window',
				text: 'Out of the tolerance window',
				messageKey: 'rhythm_option_tapping_out'
			},
			{
				id: 'early-hit',
				text: 'An early hit',
				messageKey: 'rhythm_option_tapping_early_hit'
			},
			{
				id: 'on-time',
				text: 'On time',
				messageKey: 'rhythm_option_tapping_on_time'
			}
		],
		expected: 'out-of-window',
		layer: 'physical'
	}),
	choiceQuestion({
		id: 'rhythm-tapping-q3',
		topicId: 'tapping-accuracy',
		statementKey: 'rhythm_q_tapping_gaussian_peak',
		options: [
			{
				id: 'closest',
				text: 'Taps closest to the target',
				messageKey: 'rhythm_option_tapping_closest'
			},
			{
				id: 'edge',
				text: 'Taps at the edge of the tolerance',
				messageKey: 'rhythm_option_tapping_edge'
			},
			{
				id: 'missed',
				text: 'Missed targets',
				messageKey: 'rhythm_option_tapping_missed'
			}
		],
		expected: 'closest',
		layer: 'physical'
	}),
	choiceQuestion({
		id: 'rhythm-tapping-q4',
		topicId: 'tapping-accuracy',
		statementKey: 'rhythm_q_tapping_early_tap',
		options: [
			{ id: 'minus-80', text: '−80 ms', messageKey: 'rhythm_option_tapping_minus_80' },
			{ id: 'zero', text: '0 ms', messageKey: 'rhythm_option_tapping_zero' },
			{ id: 'plus-80', text: '+80 ms', messageKey: 'rhythm_option_tapping_plus_80' }
		],
		expected: 'minus-80',
		layer: 'physical'
	})
];

const TAPPING_ACCURACY_TOPIC = topic({
	id: 'tapping-accuracy',
	titleKey: 'rhythm_topic_tapping_accuracy',
	descriptionKey: 'rhythm_activity_tapping_accuracy_description',
	activityId: 'activity-tapping-accuracy',
	layer: 'physical',
	steps: [
		step({
			id: 'tapping-start',
			titleKey: 'rhythm_step_tapping_start_title',
			bodyKey: 'rhythm_step_tapping_start_body',
			instructionKey: 'rhythm_step_tapping_start_instruction',
			blocks: [
				{
					kind: 'rhythm-tapping',
					tempo: 96,
					tolerance: 'large',
					attempts: 1,
					metronome: true
				}
			]
		}),
		step({
			id: 'tapping-read',
			titleKey: 'rhythm_step_tapping_read_title',
			bodyKey: 'rhythm_step_tapping_read_body',
			instructionKey: 'rhythm_step_tapping_read_instruction',
			blocks: [
				{
					kind: 'rhythm-tapping',
					tempo: 80,
					tolerance: 'normal',
					attempts: 2,
					metronome: true
				}
			],
			miniQuizIds: ['rhythm-tapping-q1', 'rhythm-tapping-q2']
		})
	],
	pool: TAPPING_ACCURACY_POOL
});

export const RHYTHM_TOPICS: V2Topic[] = [
	NOTE_DURATION_TOPIC,
	TEMPO_TOPIC,
	MEASURES_TOPIC,
	RHYTHMIC_VALUES_TOPIC,
	RHYTHMIC_NOTATION_TOPIC,
	DOTTED_TRIPLETS_TOPIC,
	TAPPING_ACCURACY_TOPIC
];

export const RHYTHM_SECTION_EXPLORERS: Explore[] = [
	explore(
		'explore-rhythm-lab',
		'explore_rhythm_lab_title',
		'explore_rhythm_lab_description',
		'rhythm-lab',
		'physical'
	),
	explore(
		'explore-rhythm-tracks',
		'explore_rhythm_tracks_title',
		'explore_rhythm_tracks_description',
		'rhythm-tracks',
		'physical'
	)
];

export const RHYTHM_SECTION_QUIZ: SectionQuiz = {
	id: 'quiz-rhythm-meter-recap',
	sectionId: 'rhythm-meter',
	titleKey: 'rhythm_section_quiz_title',
	descriptionKey: 'rhythm_section_quiz_description',
	requiresNotation: false,
	questions: [
		NOTE_DURATION_POOL[0],
		NOTE_DURATION_POOL[1],
		TEMPO_POOL[0],
		TEMPO_POOL[1],
		MEASURES_POOL[2],
		RHYTHMIC_VALUES_POOL[3],
		RHYTHMIC_NOTATION_POOL[1],
		DOTTED_TRIPLETS_POOL[3]
	]
};
