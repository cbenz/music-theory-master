import { contentCatalog, getActivity } from './catalog';
import { normalizeRepresentation } from './representations';
import type { Block, ChoiceOption, Layer, Question, QuizActivity, TutorialActivity } from './types';
import type {
	Explore,
	MixedActivity,
	QuestionPool,
	Section,
	SectionQuiz,
	V2Block,
	V2ContentCatalog,
	V2Question,
	V2Step,
	V2Topic
} from './v2';
import { v2PilotCatalog } from './v2-pilot-catalog';
import { SOUND_COLOUR_EXPLORE, SOUND_LAB_EXPLORE, SOUND_TOPICS } from './sound-content-v2';

const NOTE_NAMES_POOL: V2Question[] = [
	{
		id: 'note-names-mini-q1',
		topicId: 'note-names',
		layer: 'cultural',
		tradition: 'western-common-practice',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: {
			messageKey: 'v2_pilot_q1',
			payload: {
				options: [
					{ id: 'D', text: 'D' },
					{ id: 'E', text: 'E' },
					{ id: 'F', text: 'F' }
				]
			}
		},
		expectedAnswer: { type: 'choice', value: 'D' },
		representations: ['keyboard', 'grid'],
		hint: { messageKey: 'v2_pilot_q1_hint' }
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
			messageKey: 'v2_pilot_q2',
			payload: {
				options: [
					{ id: 'A', text: 'A' },
					{ id: 'B', text: 'B' },
					{ id: 'G', text: 'G' }
				]
			}
		},
		expectedAnswer: { type: 'choice', value: 'B' },
		representations: ['keyboard', 'grid'],
		hint: { messageKey: 'v2_pilot_q2_hint' }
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
			messageKey: 'v2_pilot_q3',
			payload: {
				options: [
					{ id: 'F', text: 'F' },
					{ id: 'G', text: 'G' },
					{ id: 'D', text: 'D' }
				]
			}
		},
		expectedAnswer: { type: 'choice', value: 'F' },
		representations: ['keyboard', 'grid'],
		hint: { messageKey: 'v2_pilot_q3_hint' }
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
			messageKey: 'v2_pilot_q4',
			payload: {
				options: [
					{ id: 'A', text: 'A' },
					{ id: 'C', text: 'C' },
					{ id: 'D', text: 'D' }
				]
			}
		},
		expectedAnswer: { type: 'choice', value: 'C' },
		representations: ['keyboard', 'grid'],
		hint: { messageKey: 'v2_pilot_q4_hint' }
	}
];

const NOTE_NAMES_ACTIVITY: MixedActivity = {
	id: 'activity-note-names',
	topicId: 'note-names',
	legacyActivityIds: ['tutorial-note-names'],
	titleKey: 'v2_pilot_activity_title',
	descriptionKey: 'v2_pilot_activity_description',
	layer: 'cultural',
	tradition: 'western-common-practice',
	requiresNotation: false,
	tutorial: {
		steps: [
			{
				id: 'note-names-explore',
				title: { messageKey: 'v2_pilot_step_1_title' },
				body: { messageKey: 'v2_pilot_step_1_body' },
				instruction: { messageKey: 'v2_pilot_step_1_instruction' },
				blocks: [
					{
						kind: 'note-playground',
						octave: 4,
						notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']
					}
				],
				representations: ['keyboard', 'grid'],
				representationLessons: [
					{ representation: 'keyboard', mode: 'read' },
					{ representation: 'grid', mode: 'read' }
				],
				manipulationGate: { requiredNotes: ['C4'], minDistinctNotes: 2 },
				miniQuiz: {
					questionIds: ['note-names-mini-q1', 'note-names-mini-q2'],
					allowSkip: true
				}
			},
			{
				id: 'note-names-play',
				title: { messageKey: 'v2_pilot_step_2_title' },
				body: { messageKey: 'v2_pilot_step_2_body' },
				instruction: { messageKey: 'v2_pilot_step_2_instruction' },
				blocks: [
					{
						kind: 'note-playground',
						octave: 4,
						notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']
					}
				],
				representations: ['keyboard', 'grid'],
				representationLessons: [
					{ representation: 'keyboard', mode: 'manipulate' },
					{ representation: 'grid', mode: 'manipulate' }
				]
			}
		]
	},
	pool: { questions: NOTE_NAMES_POOL }
};

const NOTE_NAMES_TOPIC: V2Topic = {
	id: 'note-names',
	parentId: 'notes',
	title: 'Note names',
	titleKey: 'topic_note_names',
	activity: NOTE_NAMES_ACTIVITY
};

function normalizeRepresentations(
	representations: readonly string[] | undefined
): V2Question['representations'] {
	const result: V2Question['representations'] = [];
	for (const representation of representations ?? []) {
		const normalized = normalizeRepresentation(
			representation as V2Question['representations'][number]
		);
		if (!result.includes(normalized)) result.push(normalized);
	}
	return result.length > 0 ? result : ['audio'];
}

function choiceText(item: Record<string, unknown>): string {
	if (typeof item.text === 'string') return item.text;
	if (typeof item.spelling === 'string') {
		return typeof item.octave === 'number' ? `${item.spelling}${item.octave}` : item.spelling;
	}
	if (typeof item.name === 'string') {
		return typeof item.octave === 'number' ? `${item.name}${item.octave}` : item.name;
	}
	return typeof item.id === 'string' ? item.id : '';
}

function isChoiceOptionRecord(value: unknown): value is Record<string, unknown> {
	if (typeof value !== 'object' || value === null) return false;
	return typeof (value as Record<string, unknown>).id === 'string';
}

function toChoiceOptions(value: unknown): ChoiceOption[] {
	if (!Array.isArray(value)) return [];
	return value.filter(isChoiceOptionRecord).map((item) => ({
		id: item.id as string,
		text: choiceText(item),
		...(typeof item.messageKey === 'string' ? { messageKey: item.messageKey } : {})
	}));
}

function inferFacets(question: Question, representations: V2Question['representations']) {
	const skill = question.skill;
	const audioOnly = representations.every((representation) => representation === 'audio');
	const perception = audioOnly || skill === 'compare' ? 'hear' : 'read';
	const production =
		skill === 'construct' || skill === 'fix' ? 'play' : skill === 'sing' ? 'sing' : 'name';
	const format =
		skill === 'construct'
			? 'construct'
			: skill === 'fix'
				? 'fix'
				: skill === 'compare'
					? 'compare'
					: 'identify';
	return { perception, production, format } as const;
}

function convertQuestion(question: Question, targetTopicId: string): V2Question {
	const representations = normalizeRepresentations(question.representations.allowed);
	const facets = inferFacets(question, representations);
	const payload =
		question.statement.payload &&
		typeof question.statement.payload === 'object' &&
		!Array.isArray(question.statement.payload)
			? (question.statement.payload as Record<string, unknown>)
			: undefined;
	const options: ChoiceOption[] =
		toChoiceOptions(payload?.options).length > 0
			? toChoiceOptions(payload?.options)
			: toChoiceOptions(payload?.choices);
	const parameters: Record<string, unknown> = {
		...(question.parameters ?? {})
	};
	const expectedType = question.expectedAnswer.type;
	const expectedValue = question.expectedAnswer.value;
	let expectedAnswer: V2Question['expectedAnswer'] = {
		type: expectedType,
		value: expectedValue
	};

	if (expectedType === 'note-name' && typeof expectedValue === 'string') {
		expectedAnswer = { type: 'choice', value: expectedValue };
		parameters.kind = 'choice';
		const note = payload?.note as { id?: string } | undefined;
		if (typeof note?.id === 'string') parameters.promptNotes = [note.id];
	} else if (expectedType === 'note-position') {
		expectedAnswer = { type: 'choice', value: expectedValue };
		parameters.kind = 'choice';
	} else if (expectedType === 'chord-identification') {
		expectedAnswer = { type: 'choice', value: expectedValue };
		parameters.kind = 'choice';
	} else if (expectedType === 'chord-notes') {
		const target = payload?.target as { inversionNotes?: Array<{ id: string }> } | undefined;
		expectedAnswer = {
			type: 'note-set',
			value: Array.isArray(target?.inversionNotes)
				? target.inversionNotes.map((note) => note.id)
				: expectedValue
		};
		parameters.kind = 'note-set';
	} else if (expectedType === 'chord-fix') {
		expectedAnswer = { type: 'choice', value: expectedValue };
		parameters.kind = 'choice';
	} else if (expectedType === 'interval-identification') {
		expectedAnswer = { type: 'interval', value: expectedValue };
		parameters.kind = 'choice';
	} else if (expectedType === 'interval-construction') {
		expectedAnswer = { type: 'choice', value: expectedValue };
		parameters.kind = 'choice';
	} else if (expectedType === 'interval-comparison') {
		expectedAnswer = { type: 'choice', value: expectedValue };
		parameters.kind = 'choice';
	} else if (expectedType === 'pitch-comparison') {
		expectedAnswer = { type: 'pitch-comparison', value: expectedValue };
		parameters.kind = 'choice';
		if (options.length === 0) {
			parameters.options = [
				{ id: 'higher', text: 'Higher' },
				{ id: 'lower', text: 'Lower' },
				{ id: 'equal', text: 'Equal' }
			];
		}
	} else if (expectedType === 'choice' || expectedType === 'note-set') {
		parameters.kind = expectedType === 'note-set' ? 'note-set' : (parameters.kind ?? 'choice');
	}

	if (options.length > 0 && parameters.options === undefined) {
		parameters.options = options;
	}

	return {
		id: question.id,
		topicId: targetTopicId,
		layer: question.layer,
		...(question.tradition !== undefined ? { tradition: question.tradition } : {}),
		perception: facets.perception,
		production: facets.production,
		format: facets.format,
		statement: {
			...(question.statement.text !== undefined ? { text: question.statement.text } : {}),
			...(question.statement.messageKey !== undefined
				? { messageKey: question.statement.messageKey }
				: {}),
			...(question.statement.payload !== undefined ? { payload: question.statement.payload } : {})
		},
		expectedAnswer,
		representations,
		...(Object.keys(parameters).length > 0 ? { parameters } : {})
	};
}

function pushUnique(pool: V2Question[], questions: V2Question[]): void {
	const ids = new Set(pool.map((question) => question.id));
	for (const question of questions) {
		if (ids.has(question.id)) continue;
		ids.add(question.id);
		pool.push(question);
	}
}

function convertStepBlocks(blocks: Block[]): { body: V2Step['body']; blocks: V2Block[] } {
	const firstTextIndex = blocks.findIndex((block) => block.kind === 'text');
	if (firstTextIndex === -1) {
		return { body: undefined, blocks: blocks.map((block) => ({ ...block })) };
	}
	const firstText = blocks[firstTextIndex];
	if (firstText.kind !== 'text') {
		return { body: undefined, blocks: blocks.map((block) => ({ ...block })) };
	}
	const body = {
		text: firstText.content,
		...(firstText.messageKey !== undefined ? { messageKey: firstText.messageKey } : {})
	};
	const remaining = blocks
		.filter((_, index) => index !== firstTextIndex)
		.map((block) => ({ ...block })) as V2Block[];
	return { body, blocks: remaining };
}

function convertTutorial(tutorial: TutorialActivity): V2Step[] {
	const representations = normalizeRepresentations(tutorial.representations.allowed);
	return tutorial.steps.map((step) => {
		const converted = convertStepBlocks(step.blocks);
		const miniQuiz = step.miniQuiz
			? {
					questionIds: step.miniQuiz.questions.map((question) => question.id),
					allowSkip: true as const
				}
			: undefined;
		return {
			id: step.id,
			...(converted.body ? { body: converted.body } : {}),
			blocks: converted.blocks,
			representations,
			...(miniQuiz ? { miniQuiz } : {})
		};
	});
}

function tutorialMiniQuestions(
	tutorial: TutorialActivity | undefined,
	targetTopicId: string
): V2Question[] {
	if (!tutorial) return [];
	return tutorial.steps.flatMap((step) =>
		(step.miniQuiz?.questions ?? []).map((question) => convertQuestion(question, targetTopicId))
	);
}

function generatedQuestions(activityId: string, targetTopicId: string): V2Question[] {
	const activity = getActivity(contentCatalog, activityId);
	if (!activity || activity.kind !== 'quiz') return [];
	const quiz: QuizActivity = activity;
	const generated = quiz.generator({
		topicId: quiz.topicId,
		skill: quiz.skill,
		level: quiz.level,
		seed: 1,
		count: 4
	});
	return generated.map((question) => convertQuestion(question, targetTopicId));
}

function convertExplore(activityId: string): Explore {
	const activity = getActivity(contentCatalog, activityId);
	if (!activity || activity.kind !== 'explore') {
		throw new Error(`Unknown v1 Explore activity: ${activityId}`);
	}
	return {
		id: activity.id,
		...(activity.titleKey !== undefined ? { titleKey: activity.titleKey } : {}),
		...(activity.descriptionKey !== undefined ? { descriptionKey: activity.descriptionKey } : {}),
		layer: activity.layer,
		...(activity.tradition !== undefined ? { tradition: activity.tradition } : {}),
		toolId: activity.toolId,
		requiresNotation: false,
		representations: activity.representations
	};
}

function tutorialActivity(activityId: string): TutorialActivity {
	const activity = getActivity(contentCatalog, activityId);
	if (!activity || activity.kind !== 'tutorial') {
		throw new Error(`Unknown v1 Tutorial activity: ${activityId}`);
	}
	return activity;
}

function pilotPoolFor(topicId: string): V2Question[] {
	const pilotTopic = v2PilotCatalog.topics.find((topic) => topic.id === topicId);
	return pilotTopic ? pilotTopic.activity.pool.questions : [];
}

type MigratedTopicConfig = {
	topicId: string;
	activityId: string;
	parentId: string;
	title?: string;
	titleKey?: string;
	layer?: Layer;
	requiresNotation?: boolean;
	v1TutorialId?: string;
	legacyActivityIds?: string[];
	quizActivityIds?: string[];
	extraQuestions?: Question[];
	pilotQuestions?: boolean;
	exploreIds?: string[];
};

function buildMigratedTopic(config: MigratedTopicConfig): V2Topic {
	const tutorial = config.v1TutorialId ? tutorialActivity(config.v1TutorialId) : undefined;
	const pool: V2Question[] = [];
	if (config.pilotQuestions) pushUnique(pool, pilotPoolFor(config.topicId));
	if (tutorial) pushUnique(pool, tutorialMiniQuestions(tutorial, config.topicId));
	for (const activityId of config.quizActivityIds ?? []) {
		pushUnique(pool, generatedQuestions(activityId, config.topicId));
	}
	for (const extra of config.extraQuestions ?? []) {
		pushUnique(pool, [convertQuestion(extra, config.topicId)]);
	}
	const activity: MixedActivity = {
		id: config.activityId,
		topicId: config.topicId,
		...(config.legacyActivityIds ? { legacyActivityIds: config.legacyActivityIds } : {}),
		...(tutorial?.titleKey !== undefined ? { titleKey: tutorial.titleKey } : {}),
		...(tutorial?.descriptionKey !== undefined ? { descriptionKey: tutorial.descriptionKey } : {}),
		layer: config.layer ?? tutorial?.layer ?? 'cultural',
		...(tutorial?.tradition !== undefined ? { tradition: tutorial.tradition } : {}),
		requiresNotation: config.requiresNotation ?? tutorial?.requiresNotation ?? false,
		tutorial: {
			steps: tutorial
				? convertTutorial(tutorial)
				: [
						{
							id: `${config.topicId}-overview`,
							blocks: [{ kind: 'text', content: 'Explore the concept before naming it.' }],
							representations: ['keyboard']
						}
					]
		},
		pool: { questions: pool }
	};
	return {
		id: config.topicId,
		parentId: config.parentId,
		title: config.title ?? tutorial?.titleKey ?? config.topicId,
		...(config.titleKey !== undefined ? { titleKey: config.titleKey } : {}),
		activity,
		...(config.exploreIds && config.exploreIds.length > 0
			? { explore: config.exploreIds.map(convertExplore) }
			: {})
	};
}

function oldTopicToNewTopic(oldTopicId: string): string {
	switch (oldTopicId) {
		case 'sound-acoustics':
		case 'frequency':
			return 'frequency';
		case 'notes-notation':
		case 'note-names':
			return 'note-names';
		case 'intervals':
			return 'intervals';
		case 'chords':
			return 'chords';
		default:
			return oldTopicId;
	}
}

function sectionQuizFromRecap(activityId: string, sectionId: string): SectionQuiz {
	const activity = getActivity(contentCatalog, activityId);
	if (!activity || activity.kind !== 'quiz') {
		throw new Error(`Unknown v1 recap quiz: ${activityId}`);
	}
	const generated = activity.generator({
		topicId: activity.topicId,
		skill: activity.skill,
		level: activity.level,
		seed: 1,
		count: 8
	});
	const requiresNotation = activity.requiresNotation ?? false;
	const mapped = generated
		.map((question) => convertQuestion(question, oldTopicToNewTopic(question.topicId)))
		.filter(
			(question) =>
				requiresNotation ||
				question.representations.some((representation) => representation !== 'staff')
		);
	return {
		id: activity.id,
		sectionId,
		...(activity.titleKey !== undefined ? { titleKey: activity.titleKey } : {}),
		...(activity.descriptionKey !== undefined ? { descriptionKey: activity.descriptionKey } : {}),
		...(activity.layer !== undefined ? { layer: activity.layer } : {}),
		...(activity.tradition !== undefined ? { tradition: activity.tradition } : {}),
		requiresNotation,
		questions: mapped
	};
}

// The pilot note-names pool keeps its mini-quiz questions and also carries the
// migrated v1 note-name questions and quizzes.
const PILOT_ACTIVITY = NOTE_NAMES_ACTIVITY;

NOTE_NAMES_TOPIC.explore = [convertExplore('explore-note-names')];

const V2_TOPICS: V2Topic[] = [
	NOTE_NAMES_TOPIC,
	buildMigratedTopic({
		topicId: 'staff-reading',
		activityId: 'tutorial-staff-reading',
		parentId: 'notes',
		title: 'Clefs, accidentals and note values',
		titleKey: 'activity_tutorial_staff_reading',
		requiresNotation: true,
		v1TutorialId: 'tutorial-staff-reading',
		quizActivityIds: ['quiz-note-names-identify-2']
	}),
	buildMigratedTopic({
		topicId: 'frequency',
		activityId: 'tutorial-vibration-to-pitch',
		parentId: 'sound-acoustics',
		title: 'Frequency',
		titleKey: 'topic_frequency',
		v1TutorialId: 'tutorial-vibration-to-pitch',
		quizActivityIds: ['quiz-sound-acoustics-compare-1'],
		exploreIds: ['explore-frequency']
	}),
	{
		...buildMigratedTopic({
			topicId: 'sound-colour',
			activityId: 'tutorial-sound-colour',
			parentId: 'sound-acoustics',
			title: 'Amplitude, timbre and interference',
			titleKey: 'activity_tutorial_sound_colour',
			v1TutorialId: 'tutorial-sound-colour',
			quizActivityIds: ['quiz-sound-acoustics-identify-1']
		}),
		explore: [SOUND_COLOUR_EXPLORE]
	},
	...SOUND_TOPICS,
	buildMigratedTopic({
		topicId: 'intervals',
		activityId: 'tutorial-intervals',
		parentId: 'intervals-section',
		title: 'Intervals',
		titleKey: 'activity_tutorial_intervals',
		v1TutorialId: 'tutorial-intervals',
		pilotQuestions: true,
		quizActivityIds: [
			'quiz-intervals-identify-1',
			'quiz-intervals-identify-2',
			'quiz-intervals-identify-3',
			'quiz-intervals-construct-1',
			'quiz-intervals-construct-2',
			'quiz-intervals-construct-3',
			'quiz-intervals-compare-1',
			'quiz-intervals-compare-2',
			'quiz-intervals-compare-3'
		],
		exploreIds: ['explore-interval-identification', 'explore-interval-construction']
	}),
	buildMigratedTopic({
		topicId: 'intervals-ratios',
		activityId: 'tutorial-intervals-ratios',
		parentId: 'intervals-section',
		title: 'Interval ratios and temperament',
		titleKey: 'activity_tutorial_intervals_ratios',
		v1TutorialId: 'tutorial-intervals-ratios',
		quizActivityIds: ['quiz-intervals-ratio-1']
	}),
	buildMigratedTopic({
		topicId: 'intervals-consonance',
		activityId: 'tutorial-intervals-consonance',
		parentId: 'intervals-section',
		title: 'Consonance and beating',
		titleKey: 'activity_tutorial_intervals_consonance',
		v1TutorialId: 'tutorial-intervals-consonance',
		quizActivityIds: ['quiz-intervals-consonance-1']
	}),
	buildMigratedTopic({
		topicId: 'chords',
		activityId: 'tutorial-chords',
		parentId: 'chords-section',
		title: 'Chords',
		titleKey: 'activity_tutorial_chords',
		v1TutorialId: 'tutorial-chords',
		pilotQuestions: true,
		quizActivityIds: [
			'quiz-chords-identify-1',
			'quiz-chords-identify-2',
			'quiz-chords-construct-1',
			'quiz-chords-construct-2',
			'quiz-chords-fix-1',
			'quiz-chords-fix-2'
		],
		exploreIds: ['explore-chords']
	}),
	buildMigratedTopic({
		topicId: 'chords-ratios',
		activityId: 'tutorial-chords-ratios',
		parentId: 'chords-section',
		title: 'Chord ratios and the harmonic series',
		titleKey: 'activity_tutorial_chords_ratios',
		v1TutorialId: 'tutorial-chords-ratios',
		quizActivityIds: ['quiz-chords-ratio-1']
	}),
	buildMigratedTopic({
		topicId: 'chords-consonance',
		activityId: 'tutorial-chords-consonance',
		parentId: 'chords-section',
		title: 'Chord consonance and colour',
		titleKey: 'activity_tutorial_chords_consonance',
		v1TutorialId: 'tutorial-chords-consonance',
		quizActivityIds: ['quiz-chords-consonance-1']
	})
];

// Sheet music lessons alternate reading and writing across the notation topic.
const staffReadingTopic = V2_TOPICS.find((topic) => topic.id === 'staff-reading');
if (staffReadingTopic) {
	const staffSteps = staffReadingTopic.activity.tutorial.steps;
	const staffModes = ['read', 'write', 'read'] as const;
	staffSteps.forEach((step, index) => {
		step.representationLessons = [
			{ representation: 'staff', mode: staffModes[index % staffModes.length] }
		];
	});
}

// Preserve the v1 tutorial mini-quiz questions and generated quizzes for the
// pilot note-names Activity as well, so nothing from the v1 catalogue is lost.
const noteNamesV1Tutorial = tutorialActivity('tutorial-note-names');
const noteNamesPool = NOTE_NAMES_ACTIVITY.pool.questions;
pushUnique(noteNamesPool, tutorialMiniQuestions(noteNamesV1Tutorial, 'note-names'));
for (const activityId of ['quiz-note-names-identify-1', 'quiz-note-names-construct-1']) {
	pushUnique(noteNamesPool, generatedQuestions(activityId, 'note-names'));
}
pushUnique(noteNamesPool, pilotPoolFor('note-names'));
void PILOT_ACTIVITY;

const V2_SECTIONS: Section[] = [
	{ id: 'sound-acoustics', title: 'Sound & acoustics', titleKey: 'topic_sound_acoustics' },
	{ id: 'notes', title: 'Notes', titleKey: 'v2_section_notes' },
	{ id: 'rhythm-meter', title: 'Rhythm & meter', titleKey: 'topic_rhythm_meter' },
	{ id: 'intervals-section', title: 'Intervals', titleKey: 'topic_intervals' },
	{ id: 'scales-keys', title: 'Scales & keys', titleKey: 'topic_scales_keys' },
	{ id: 'chords-section', title: 'Chords', titleKey: 'topic_chords' },
	{
		id: 'harmony-progressions',
		title: 'Harmony & progressions',
		titleKey: 'topic_harmony_progressions'
	}
];

// Attach Section-level Explore tools migrated from v1 Sections.
V2_SECTIONS[0].explore = [
	...['explore-interference', 'explore-timbre'].map(convertExplore),
	SOUND_LAB_EXPLORE
];
V2_SECTIONS[0].quiz = sectionQuizFromRecap('quiz-sound-acoustics-recap', 'sound-acoustics');
if (V2_SECTIONS[0].quiz?.questions) {
	const existing = new Set(V2_SECTIONS[0].quiz.questions.map((question) => question.id));
	for (const topic of SOUND_TOPICS) {
		for (const question of topic.activity.pool.questions) {
			if (existing.has(question.id)) continue;
			existing.add(question.id);
			V2_SECTIONS[0].quiz.questions.push(question);
		}
	}
}
V2_SECTIONS[1].quiz = sectionQuizFromRecap('quiz-notes-notation-recap', 'notes');
V2_SECTIONS[3].quiz = sectionQuizFromRecap('quiz-intervals-recap', 'intervals-section');
V2_SECTIONS[5].quiz = sectionQuizFromRecap('quiz-chords-recap', 'chords-section');

export const contentCatalogV2: V2ContentCatalog = {
	sections: V2_SECTIONS,
	topics: V2_TOPICS
};

export type { QuestionPool };
