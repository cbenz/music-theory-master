import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	deriveTopicLayers,
	getActivity,
	getActivitySeries,
	getChildTopics,
	getRootTopics,
	getTopic,
	getTopicActivities,
	getTopicPath,
	seriesKey,
	validateCatalog,
	type ContentCatalog,
	type ExploreActivity,
	type QuizActivity,
	type Topic,
	type TutorialActivity
} from './index';

const ROOT_TITLES = [
	'Sound & acoustics',
	'Notes & notation',
	'Rhythm & meter',
	'Intervals',
	'Scales & keys',
	'Chords',
	'Harmony & progressions'
];

describe('content catalog', () => {
	it('lists the seven root topics in the spec order', () => {
		const roots = getRootTopics(contentCatalog);
		expect(roots.map((topic) => topic.title)).toEqual(ROOT_TITLES);
	});

	it('exposes Frequency under Sound & acoustics with its Explore activity', () => {
		const path = getTopicPath(contentCatalog, 'frequency');
		expect(path.map((topic) => topic.id)).toEqual(['sound-acoustics', 'frequency']);
		expect(getChildTopics(contentCatalog, 'sound-acoustics').map((topic) => topic.id)).toEqual([
			'frequency'
		]);

		const activities = getTopicActivities(contentCatalog, 'frequency');
		expect(activities).toHaveLength(1);
		const activity = getActivity(contentCatalog, 'explore-frequency');
		expect(activity).toMatchObject({
			id: 'explore-frequency',
			kind: 'explore',
			topicId: 'frequency',
			toolId: 'frequency',
			requiresNotation: false,
			layer: 'physical'
		});
		if (!activity || activity.kind !== 'explore') throw new Error('expected explore activity');
		expect(activity.representations.allowed.length).toBeGreaterThan(0);
		expect(activity.representations.allowed).toContain(activity.representations.default);
		expect(
			activity.representations.allowed.some((representation) => representation !== 'staff')
		).toBe(true);
	});

	it('returns undefined for unknown topics and activities', () => {
		expect(getTopic(contentCatalog, 'nope')).toBeUndefined();
		expect(getActivity(contentCatalog, 'nope')).toBeUndefined();
		expect(getTopicPath(contentCatalog, 'nope')).toEqual([]);
		expect(getTopicActivities(contentCatalog, 'nope')).toEqual([]);
	});

	it('derives topic layers from its activities and descendants', () => {
		expect(deriveTopicLayers(contentCatalog, 'frequency')).toEqual(['physical']);
		expect(deriveTopicLayers(contentCatalog, 'sound-acoustics')).toEqual([
			'physical',
			'psychoacoustic'
		]);
	});

	it('has a valid shipped catalog', () => {
		expect(validateCatalog(contentCatalog)).toEqual([]);
	});

	it('derives series identity for tutorials and quizzes, but not explore or recap quizzes', () => {
		const tutorial: TutorialActivity = {
			kind: 'tutorial',
			id: 't',
			topicId: 'frequency',
			layer: 'physical',
			level: 1,
			steps: [],
			representations: { default: 'audio', allowed: ['audio'] },
			requiresNotation: false
		};
		const quiz: QuizActivity = {
			kind: 'quiz',
			id: 'q',
			topicId: 'frequency',
			layer: 'physical',
			skill: 'identify',
			level: 1,
			generator: () => [],
			representations: { default: 'audio', allowed: ['audio'] },
			requiresNotation: false
		};
		const recap: QuizActivity = {
			...quiz,
			id: 'recap',
			recap: true,
			skill: undefined,
			level: undefined
		};
		const explore: ExploreActivity = {
			kind: 'explore',
			id: 'e',
			topicId: 'frequency',
			layer: 'physical',
			toolId: 'frequency',
			representations: { default: 'audio', allowed: ['audio'] },
			requiresNotation: false
		};

		expect(getActivitySeries(tutorial)).toEqual({ topicId: 'frequency', kind: 'tutorial' });
		expect(getActivitySeries(quiz)).toEqual({
			topicId: 'frequency',
			kind: 'quiz',
			skill: 'identify'
		});
		expect(seriesKey(tutorial)).toBe('tutorial:frequency');
		expect(seriesKey(quiz)).toBe('quiz:frequency:identify');
		expect(getActivitySeries(recap)).toBeUndefined();
		expect(getActivitySeries(explore)).toBeUndefined();
	});
});

describe('catalog validation', () => {
	const topic: Topic = { id: 't', title: 'Topic', layers: [] };
	const baseCatalog = (
		activities: ContentCatalog['activities'],
		topics: Topic[] = [topic]
	): ContentCatalog => ({
		topics: [...topics],
		activities
	});

	it('rejects a non-notation activity without a non-staff representation', () => {
		const catalog = baseCatalog([
			{
				kind: 'explore',
				id: 'bad-explore',
				topicId: 't',
				layer: 'physical',
				toolId: 'thing',
				representations: { default: 'staff', allowed: ['staff'] },
				requiresNotation: false
			}
		]);
		expect(validateCatalog(catalog).map((issue) => issue.code)).toContain(
			'missing-non-staff-representation'
		);
	});

	it('rejects a default representation that is not allowed', () => {
		const catalog = baseCatalog([
			{
				kind: 'explore',
				id: 'bad-default',
				topicId: 't',
				layer: 'physical',
				toolId: 'thing',
				representations: { default: 'staff', allowed: ['audio'] },
				requiresNotation: false
			}
		]);
		expect(validateCatalog(catalog).map((issue) => issue.code)).toContain(
			'invalid-representation-default'
		);
	});

	it('rejects duplicate levels in a series, and accepts parallel skills at the same level', () => {
		const quiz = (overrides: Partial<QuizActivity>): QuizActivity => ({
			kind: 'quiz',
			id: 'quiz',
			topicId: 't',
			layer: 'physical',
			skill: 'identify',
			level: 1,
			generator: () => [],
			representations: { default: 'audio', allowed: ['audio'] },
			requiresNotation: false,
			...overrides
		});

		const duplicate = baseCatalog([quiz({ id: 'q1' }), quiz({ id: 'q2' })]);
		expect(validateCatalog(duplicate).map((issue) => issue.code)).toContain(
			'duplicate-series-level'
		);

		const parallel = baseCatalog([
			quiz({ id: 'q1', skill: 'identify' }),
			quiz({ id: 'q2', skill: 'construct' })
		]);
		expect(validateCatalog(parallel)).toEqual([]);

		const tutorials = baseCatalog([
			{
				kind: 'tutorial',
				id: 'tu1',
				topicId: 't',
				layer: 'physical',
				level: 1,
				steps: [],
				representations: { default: 'audio', allowed: ['audio'] },
				requiresNotation: false
			},
			{
				kind: 'tutorial',
				id: 'tu2',
				topicId: 't',
				layer: 'physical',
				level: 1,
				steps: [],
				representations: { default: 'audio', allowed: ['audio'] },
				requiresNotation: false
			}
		]);
		expect(validateCatalog(tutorials).map((issue) => issue.code)).toContain(
			'duplicate-series-level'
		);
	});

	it('rejects malformed recap and regular quizzes', () => {
		const quiz = (overrides: Partial<QuizActivity>): QuizActivity => ({
			kind: 'quiz',
			id: 'quiz',
			topicId: 't',
			layer: 'physical',
			skill: 'identify',
			level: 1,
			generator: () => [],
			representations: { default: 'audio', allowed: ['audio'] },
			requiresNotation: false,
			...overrides
		});
		const malformed = baseCatalog([
			quiz({ id: 'recap-with-level', recap: true }),
			quiz({ id: 'regular-without-skill', skill: undefined }),
			quiz({ id: 'regular-without-level', level: undefined })
		]);
		const codes = validateCatalog(malformed).map((issue) => issue.code);
		expect(codes).toContain('invalid-recap-quiz');
		expect(codes).toContain('invalid-quiz-series');
	});

	it('rejects duplicate ids, unknown topic references and missing parents', () => {
		const catalog = baseCatalog(
			[
				{
					kind: 'explore',
					id: 'dup',
					topicId: 't',
					layer: 'physical',
					toolId: 'thing',
					representations: { default: 'audio', allowed: ['audio'] },
					requiresNotation: false
				},
				{
					kind: 'explore',
					id: 'dup',
					topicId: 't',
					layer: 'physical',
					toolId: 'thing',
					representations: { default: 'audio', allowed: ['audio'] },
					requiresNotation: false
				},
				{
					kind: 'explore',
					id: 'orphan',
					topicId: 'missing',
					layer: 'physical',
					toolId: 'thing',
					representations: { default: 'audio', allowed: ['audio'] },
					requiresNotation: false
				}
			],
			[topic, topic, { id: 'child', title: 'Child', parentId: 'missing', layers: [] }]
		);
		const codes = validateCatalog(catalog).map((issue) => issue.code);
		expect(codes).toContain('duplicate-activity-id');
		expect(codes).toContain('unknown-activity-topic');
		expect(codes).toContain('duplicate-topic-id');
		expect(codes).toContain('missing-parent-topic');
	});

	it('rejects explore activities that require notation', () => {
		const catalog = baseCatalog([
			{
				kind: 'explore',
				id: 'bad-explore',
				topicId: 't',
				layer: 'physical',
				toolId: 'thing',
				representations: { default: 'staff', allowed: ['staff'] },
				requiresNotation: true as never
			}
		]);
		expect(validateCatalog(catalog).map((issue) => issue.code)).toContain(
			'explore-must-not-require-notation'
		);
	});
});

describe('tutorial catalog content and validation', () => {
	const baseCatalog = (
		activities: ContentCatalog['activities'],
		topics: Topic[] = [{ id: 't', title: 'Topic', layers: [] }]
	): ContentCatalog => ({
		topics: [...topics],
		activities
	});

	it('ships the From vibration to pitch tutorial under Sound & acoustics', () => {
		const activity = getActivity(contentCatalog, 'tutorial-vibration-to-pitch');
		expect(activity).toMatchObject({
			kind: 'tutorial',
			id: 'tutorial-vibration-to-pitch',
			topicId: 'sound-acoustics',
			layer: 'physical',
			level: 1
		});
		if (!activity || activity.kind !== 'tutorial') throw new Error('expected tutorial activity');
		expect(getTopicActivities(contentCatalog, 'sound-acoustics')).toContain(activity);
		expect(activity.steps.length).toBeGreaterThanOrEqual(2);
		expect(new Set(activity.steps.map((step) => step.id)).size).toBe(activity.steps.length);
		expect(
			activity.steps.flatMap((step) => step.blocks).some((block) => block.kind === 'text')
		).toBe(true);
		expect(
			activity.steps.flatMap((step) => step.blocks).some((block) => block.kind === 'oscillator')
		).toBe(true);
	});

	it('rejects tutorials without steps or with duplicate step ids', () => {
		const tutorial = (id: string, steps: TutorialActivity['steps']): TutorialActivity => ({
			kind: 'tutorial',
			id,
			topicId: 't',
			layer: 'physical',
			level: 1,
			steps,
			representations: { default: 'audio', allowed: ['audio'] },
			requiresNotation: false
		});
		const catalog = baseCatalog([
			tutorial('empty', []),
			tutorial('duplicate-steps', [
				{ id: 'same', blocks: [{ kind: 'text', content: 'One' }] },
				{ id: 'same', blocks: [{ kind: 'text', content: 'Two' }] }
			])
		]);
		const codes = validateCatalog(catalog).map((issue) => issue.code);
		expect(codes).toContain('tutorial-without-steps');
		expect(codes).toContain('duplicate-step-id');
	});

	it('rejects oscillator blocks with an impossible frequency range', () => {
		const catalog = baseCatalog([
			{
				kind: 'tutorial',
				id: 'bad-oscillator',
				topicId: 't',
				layer: 'physical',
				level: 1,
				representations: { default: 'audio', allowed: ['audio'] },
				requiresNotation: false,
				steps: [
					{
						id: 'step',
						blocks: [
							{
								kind: 'oscillator',
								frequency: 2000,
								minFrequency: 100,
								maxFrequency: 1000
							}
						]
					}
				]
			}
		]);
		expect(validateCatalog(catalog).map((issue) => issue.code)).toContain(
			'invalid-oscillator-range'
		);
	});
});
