import {
	COMPARE_PITCH_GENERATOR_KEY,
	createTopicRecapQuestionGenerator,
	getQuestionGenerator,
	registerQuestionGenerator,
	quizGeneratorKey
} from './question-generators';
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
	{ id: 'sound-acoustics', title: 'Sound & acoustics', layers: [] },
	{ id: 'notes-notation', title: 'Notes & notation', layers: [] },
	{ id: 'rhythm-meter', title: 'Rhythm & meter', layers: [] },
	{ id: 'intervals', title: 'Intervals', layers: [] },
	{ id: 'scales-keys', title: 'Scales & keys', layers: [] },
	{ id: 'chords', title: 'Chords', layers: [] },
	{ id: 'harmony-progressions', title: 'Harmony & progressions', layers: [] }
];

const FREQUENCY_TOPIC: Topic = {
	id: 'frequency',
	parentId: 'sound-acoustics',
	title: 'Frequency',
	layers: []
};

const NOTE_NAMES_TOPIC: Topic = {
	id: 'note-names',
	parentId: 'notes-notation',
	title: 'Note names',
	layers: [],
	tradition: 'western-common-practice'
};

const FREQUENCY_EXPLORE: ExploreActivity = {
	kind: 'explore',
	id: 'explore-frequency',
	topicId: 'frequency',
	layer: 'physical',
	toolId: 'frequency',
	representations: {
		default: 'waveform',
		allowed: ['waveform', 'spectrum', 'audio', 'staff']
	},
	requiresNotation: false
};

const NOTE_NAMES_TUTORIAL: TutorialActivity = {
	kind: 'tutorial',
	id: 'tutorial-note-names',
	topicId: 'note-names',
	layer: 'cultural',
	tradition: 'western-common-practice',
	level: 1,
	steps: [
		{
			id: 'note-names-step-1',
			blocks: [
				{
					kind: 'text',
					content:
						'In Western common-practice music, the seven note names repeat across octaves. Other traditions use different names and tuning systems.'
				}
			]
		}
	]
};

const VIBRATION_TO_PITCH_TUTORIAL: TutorialActivity = {
	kind: 'tutorial',
	id: 'tutorial-vibration-to-pitch',
	topicId: 'sound-acoustics',
	layer: 'physical',
	level: 1,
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

const SOUND_ACOUSTICS_COMPARE_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-sound-acoustics-compare-1',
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

const SOUND_ACOUSTICS_TOPIC_QUIZ: QuizActivity = {
	kind: 'quiz',
	id: 'quiz-sound-acoustics-recap',
	topicId: 'sound-acoustics',
	layer: 'psychoacoustic',
	recap: true,
	generator: generateSoundAcousticsRecapQuestions,
	representations: {
		default: 'audio',
		allowed: ['audio']
	},
	requiresNotation: false
};

export const contentCatalog: ContentCatalog = {
	topics: [...ROOT_TOPICS, FREQUENCY_TOPIC, NOTE_NAMES_TOPIC],
	activities: [
		FREQUENCY_EXPLORE,
		NOTE_NAMES_TUTORIAL,
		VIBRATION_TO_PITCH_TUTORIAL,
		SOUND_ACOUSTICS_COMPARE_QUIZ,
		SOUND_ACOUSTICS_TOPIC_QUIZ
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

function isNonStaffRepresentation(representation: string): boolean {
	return representation !== 'staff';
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

		if (activity.kind !== 'tutorial') {
			const { representations } = activity;
			if (!representations.allowed.includes(representations.default)) {
				issues.push({
					code: 'invalid-representation-default',
					message: `Activity ${activity.id} default representation must be in allowed representations`,
					path: `activities.${activity.id}.representations`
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
