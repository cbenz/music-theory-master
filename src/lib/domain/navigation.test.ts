import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	createDefaultUserData,
	findExplore,
	getNewQuizTarget,
	getNextTutorialTopic,
	getRepresentationCollection,
	getRepresentationsSection,
	getSectionPath,
	validateCatalog,
	type ContentCatalog,
	type MixedActivity,
	type Question,
	type Topic,
	type UserData
} from './index';

function question(id: string, topicId: string): Question {
	return {
		id,
		topicId,
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: id },
		expectedAnswer: { type: 'choice', value: 'yes' },
		representations: ['keyboard'],
		parameters: {
			kind: 'choice',
			options: [
				{ id: 'yes', text: 'Yes' },
				{ id: 'no', text: 'No' }
			]
		}
	};
}

function topicWith(
	id: string,
	parentId: string,
	options: { title?: string; activityId?: string } = {}
): Topic {
	const activity: MixedActivity = {
		id: options.activityId ?? `activity-${id}`,
		topicId: id,
		layer: 'cultural',
		requiresNotation: false,
		tutorial: {
			steps: [
				{
					id: `${id}-step`,
					blocks: [{ kind: 'text', content: id }],
					representations: ['keyboard']
				}
			]
		},
		pool: { questions: [question(`q-${id}`, id)] }
	};
	return {
		id,
		parentId,
		title: options.title ?? id,
		activity
	};
}

function tutorialDone(data: UserData, topicId: string): UserData {
	return {
		...data,
		topicProgress: {
			...data.topicProgress,
			[topicId]: {
				topicId,
				tutorial: {
					status: 'done',
					steps: {},
					completedAtLeastOnce: true
				},
				quiz: {
					status: 'not-started',
					attempts: 0,
					successes: 0,
					recentSessions: [],
					completedAtLeastOnce: false
				}
			}
		}
	};
}

function quizAttempted(data: UserData, topicId: string): UserData {
	const progress = data.topicProgress[topicId];
	if (!progress) return data;
	return {
		...data,
		topicProgress: {
			...data.topicProgress,
			[topicId]: {
				...progress,
				quiz: {
					...progress.quiz,
					attempts: 1,
					status: 'in-progress'
				}
			}
		}
	};
}

function orderedCatalog(): ContentCatalog {
	return {
		sections: [
			{ id: 'first', title: 'First Section' },
			{ id: 'second', title: 'Second Section' }
		],
		topics: [topicWith('a', 'first'), topicWith('b', 'second'), topicWith('c', 'first')]
	};
}

describe('home navigation targets', () => {
	it('targets the first unfinished Tutorial in catalogue display order', () => {
		const catalog = orderedCatalog();
		const initial = createDefaultUserData('en');
		expect(getNextTutorialTopic(catalog, initial)?.id).toBe('a');

		const afterA = tutorialDone(initial, 'a');
		expect(getNextTutorialTopic(catalog, afterA)?.id).toBe('c');

		const afterC = tutorialDone(afterA, 'c');
		expect(getNextTutorialTopic(catalog, afterC)?.id).toBe('b');

		const afterAll = tutorialDone(afterC, 'b');
		expect(getNextTutorialTopic(catalog, afterAll)).toBeUndefined();
	});

	it('follows Section and Topic array order rather than a curated order', () => {
		const initial = createDefaultUserData('en');
		const reversedSections: ContentCatalog = {
			...orderedCatalog(),
			sections: [...orderedCatalog().sections].reverse()
		};
		expect(getNextTutorialTopic(reversedSections, initial)?.id).toBe('b');

		const reversedTopics: ContentCatalog = {
			...orderedCatalog(),
			topics: [...orderedCatalog().topics].reverse()
		};
		expect(getNextTutorialTopic(reversedTopics, initial)?.id).toBe('c');
	});

	it('targets the first Topic with a completed Tutorial and an unattempted Quiz', () => {
		const catalog = orderedCatalog();
		let data = createDefaultUserData('en');
		expect(getNewQuizTarget(catalog, data)).toEqual({ kind: 'review' });

		data = tutorialDone(data, 'b');
		let target = getNewQuizTarget(catalog, data);
		expect(target.kind).toBe('topic');
		if (target.kind === 'topic') expect(target.topic.id).toBe('b');

		// An earlier Topic whose Tutorial is not done is skipped.
		data = tutorialDone(data, 'a');
		target = getNewQuizTarget(catalog, data);
		expect(target.kind).toBe('topic');
		if (target.kind === 'topic') expect(target.topic.id).toBe('a');

		data = quizAttempted(data, 'a');
		target = getNewQuizTarget(catalog, data);
		expect(target.kind).toBe('topic');
		if (target.kind === 'topic') expect(target.topic.id).toBe('b');
	});

	it('falls back to Review when every eligible Quiz has been attempted', () => {
		const catalog = orderedCatalog();
		let data = tutorialDone(createDefaultUserData('en'), 'a');
		data = quizAttempted(data, 'a');
		data = tutorialDone(data, 'b');
		data = quizAttempted(data, 'b');
		expect(getNewQuizTarget(catalog, data)).toEqual({ kind: 'review' });
	});

	it('follows display order for every Topic in the catalog including virtual Representation Topics', () => {
		const virtualTopic: Topic = topicWith('virtual-keyboard', 'representations');
		const catalog: ContentCatalog = {
			sections: [{ id: 'representations', title: 'Representations' }, ...orderedCatalog().sections],
			topics: [virtualTopic, ...orderedCatalog().topics]
		};
		const data = createDefaultUserData('en');
		expect(getNextTutorialTopic(catalog, data)?.id).toBe('virtual-keyboard');
		expect(getNewQuizTarget(catalog, tutorialDone(data, 'virtual-keyboard'))).toEqual({
			kind: 'topic',
			topic: virtualTopic
		});
	});
});

describe('Section navigation and Explore ownership', () => {
	it('builds a Section path through nested parents', () => {
		const catalog: ContentCatalog = {
			sections: [
				{ id: 'root', title: 'Root' },
				{ id: 'child', title: 'Child', parentId: 'root' },
				{ id: 'grandchild', title: 'Grandchild', parentId: 'child' }
			],
			topics: []
		};
		expect(getSectionPath(catalog, 'grandchild').map((section) => section.id)).toEqual([
			'root',
			'child',
			'grandchild'
		]);
		expect(getSectionPath(catalog, 'missing')).toEqual([]);
	});

	it('moves real content Explore activities to their owning Sections', () => {
		for (const topic of contentCatalog.topics) {
			expect('explore' in topic, `${topic.id} still owns Explore`).toBe(false);
		}
		const notes = contentCatalog.sections.find((section) => section.id === 'notes');
		expect(notes?.explore?.map((explore) => explore.id)).toEqual([
			'explore-note-representations',
			'explore-note-names'
		]);
		expect(findExplore(contentCatalog, 'explore-note-names')?.section.id).toBe('notes');
		expect(findExplore(contentCatalog, 'explore-chords')?.section.id).toBe('chords-section');
		expect(findExplore(contentCatalog, 'explore-chords-in-key')?.section.id).toBe(
			'harmony-progressions'
		);
	});

	it('rejects Explore activities attached to Topics', () => {
		const invalid = {
			sections: [{ id: 'notes', title: 'Notes' }],
			topics: [
				{
					...topicWith('note-names', 'notes'),
					explore: [
						{
							id: 'explore-topic-owned',
							layer: 'physical',
							toolId: 'frequency',
							requiresNotation: false,
							representations: { default: 'keyboard', allowed: ['keyboard'] }
						}
					]
				}
			]
		} as unknown as ContentCatalog;
		const codes = validateCatalog(invalid).map((issue) => issue.code);
		expect(codes).toContain('topic-explore-not-allowed');
	});

	it('exposes a real Representations Section holding virtual Topics', () => {
		const section = getRepresentationsSection(contentCatalog);
		expect(section).toMatchObject({ id: 'representations', titleKey: 'section_representations' });
		const collection = getRepresentationCollection(contentCatalog, 'virtual-keyboard');
		expect(collection?.topicId).toBe('virtual-keyboard');
		expect(collection?.titleKey).toBe('collection_piano_keyboard');
	});
});
