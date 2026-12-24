import { describe, expect, it } from 'vitest';
import {
	contentCatalogV2,
	createDefaultUserData,
	createV2SectionQuizSession,
	deriveV2SectionCompletion,
	getNextV2SectionTutorial,
	getV2SectionQuizQuestions,
	goToNextV2Question,
	recordV2QuizSession,
	recordV2SectionQuizSession,
	submitV2QuizAnswer,
	type UserData,
	type V2ContentCatalog,
	type V2Question,
	type V2Topic
} from './index';

const AT = '2026-12-24T10:00:00.000Z';

function choiceQuestion(id: string, topicId: string): V2Question {
	return {
		id,
		topicId,
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: `Prompt ${id}` },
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

function topicWith(id: string, parentId: string, questions: V2Question[]): V2Topic {
	return {
		id,
		parentId,
		title: id,
		activity: {
			id: `activity-${id}`,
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
			pool: { questions }
		}
	};
}

function nestedCatalog(): V2ContentCatalog {
	const qA = choiceQuestion('q-a', 'a');
	const qB = choiceQuestion('q-b', 'b');
	const qC = choiceQuestion('q-c', 'c');
	const qSectionOnly = choiceQuestion('q-section-only', 'a');
	return {
		sections: [
			{
				id: 'parent',
				title: 'Parent',
				quiz: {
					id: 'quiz-parent',
					sectionId: 'parent',
					requiresNotation: false,
					questions: [qSectionOnly]
				}
			},
			{ id: 'child', title: 'Child', parentId: 'parent' },
			{
				id: 'sibling',
				title: 'Sibling',
				quiz: {
					id: 'quiz-sibling',
					sectionId: 'sibling',
					requiresNotation: false,
					questions: [qC]
				}
			}
		],
		topics: [
			topicWith('a', 'child', [qA]),
			topicWith('b', 'parent', [qB]),
			topicWith('c', 'sibling', [qC])
		]
	};
}

function markTopicDone<T extends UserData>(data: T, topicId: string): T {
	return {
		...data,
		topicProgress: {
			...data.topicProgress,
			[topicId]: {
				topicId,
				tutorial: { status: 'done', steps: {}, completedAtLeastOnce: true },
				quiz: {
					status: 'done',
					attempts: 1,
					successes: 1,
					recentSessions: [],
					completedAtLeastOnce: true
				}
			}
		}
	};
}

describe('v2 Section quiz scope and sampling', () => {
	it('collects only Questions from descendant Topic pools, never from Section quizzes', () => {
		const catalog = nestedCatalog();
		expect(getV2SectionQuizQuestions(catalog, 'parent').map((question) => question.id)).toEqual([
			'q-a',
			'q-b'
		]);
		expect(getV2SectionQuizQuestions(catalog, 'child').map((question) => question.id)).toEqual([
			'q-a'
		]);
		const realIds = new Set(
			getV2SectionQuizQuestions(contentCatalogV2, 'notes').map((question) => question.topicId)
		);
		expect(realIds.has('note-names')).toBe(true);
		expect(realIds.has('staff-reading')).toBe(true);
	});

	it('samples a Section quiz session from descendant Topics', () => {
		const catalog = nestedCatalog();
		const data = createDefaultUserData('en');
		const session = createV2SectionQuizSession(catalog, 'parent', data, {
			seed: 7,
			count: 1,
			now: AT
		});
		expect(session.scope).toBe('section');
		expect(session.sectionId).toBe('parent');
		expect(session.activityId).toBe('quiz-parent');
		expect(session.questions).toHaveLength(1);
		expect(['a', 'b']).toContain(session.questions[0]?.topicId);
	});

	it('records Section quiz completion and shared SRS without touching Topic quiz stats', () => {
		const catalog = nestedCatalog();
		let data = createDefaultUserData('en');
		let session = createV2SectionQuizSession(catalog, 'parent', data, {
			seed: 1,
			count: 2,
			now: AT
		});
		const first = session.questions[0];
		const second = session.questions[1];
		if (!first || !second) throw new Error('expected two Section quiz questions');
		session = submitV2QuizAnswer(session, 'no', first.id);
		session = submitV2QuizAnswer(session, 'yes', first.id);
		session = goToNextV2Question(session);
		session = submitV2QuizAnswer(session, 'yes', second.id);
		session = goToNextV2Question(session);

		data = recordV2SectionQuizSession(catalog, data, session, AT);
		expect(data.sectionQuizProgress['quiz-parent']).toMatchObject({
			status: 'done',
			attempts: 2,
			successes: 2
		});
		expect(data.sectionQuizProgress['quiz-parent']?.recentSessions).toHaveLength(1);
		expect(data.topicProgress).toEqual({});
		expect(data.questionSrs[first.id]?.lastResult).toBe('fail');
		expect(data.questionSrs[second.id]?.lastResult).toBe('pass');
		expect(data.reviewItems.some((item) => item.question.id === first.id)).toBe(true);

		// recordV2QuizSession dispatches section sessions to the same recorder.
		const viaDispatcher = recordV2QuizSession(catalog, createDefaultUserData('en'), session, AT);
		expect(viaDispatcher.sectionQuizProgress['quiz-parent']?.status).toBe('done');
	});

	it('requires the Section quiz for completion only after all descendant Topics are done', () => {
		const catalog = nestedCatalog();
		let data = createDefaultUserData('en');
		data = markTopicDone(data, 'a');
		data = markTopicDone(data, 'b');
		expect(deriveV2SectionCompletion(catalog, data, 'parent')).toMatchObject({
			allTopicsDone: true,
			sectionQuizDone: false,
			done: false
		});
		const session = createV2SectionQuizSession(catalog, 'parent', data, {
			seed: 1,
			count: 1,
			now: AT
		});
		const question = session.questions[0];
		if (!question) throw new Error('expected a Section quiz question');
		const completed = goToNextV2Question(submitV2QuizAnswer(session, 'yes', question.id));
		const recorded = recordV2SectionQuizSession(catalog, data, completed, AT);
		expect(deriveV2SectionCompletion(catalog, recorded, 'parent')).toMatchObject({
			allTopicsDone: true,
			sectionQuizDone: true,
			done: true,
			status: 'done'
		});
	});
});

describe('v2 Section tutorial target', () => {
	it('recurses through child Sections and skips done Tutorials', () => {
		const catalog = nestedCatalog();
		let data = createDefaultUserData('en');
		expect(getNextV2SectionTutorial(catalog, data, 'parent')?.id).toBe('b');
		data = markTopicDone(data, 'b');
		expect(getNextV2SectionTutorial(catalog, data, 'parent')?.id).toBe('a');
		data = markTopicDone(data, 'a');
		expect(getNextV2SectionTutorial(catalog, data, 'parent')).toBeUndefined();
	});
});
