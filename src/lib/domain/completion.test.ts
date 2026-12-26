import { describe, expect, it } from 'vitest';
import {
	completeTutorialStep,
	contentCatalog,
	createDefaultUserData,
	deriveSectionCompletion,
	deriveTopicCompletion,
	deriveTopicStatus,
	getSectionQuizQuestions,
	getTopic,
	isSectionDone,
	isTopicDone,
	recordQuizResult,
	setTopicStatus,
	skipTutorialStep,
	validateCatalog,
	type ContentCatalog,
	type Topic,
	type Question
} from './index';

const T0 = '2026-12-24T10:00:00.000Z';
const T1 = '2026-12-24T10:05:00.000Z';

function pilotTopic(): Topic {
	const topic = getTopic(contentCatalog, 'note-names');
	if (!topic) throw new Error('missing pilot topic');
	return topic;
}

function completeTutorial(topic: Topic) {
	let data = createDefaultUserData('en');
	const [firstStep, secondStep] = topic.activity.tutorial.steps;
	if (!firstStep || !secondStep) throw new Error('expected two steps');
	const miniQuiz = firstStep.miniQuiz;
	if (!miniQuiz) throw new Error('expected mini quiz');
	const answers: Record<string, string> = {};
	const pool = new Map(topic.activity.pool.questions.map((question) => [question.id, question]));
	for (const questionId of miniQuiz.questionIds) {
		const question = pool.get(questionId);
		if (!question) throw new Error(`missing question ${questionId}`);
		answers[questionId] = String(question.expectedAnswer.value);
	}
	data = completeTutorialStep(contentCatalog, data, topic.id, firstStep.id, {
		playedNotes: ['C4', 'D4'],
		answers,
		at: T0
	});
	data = completeTutorialStep(contentCatalog, data, topic.id, secondStep.id, {
		playedNotes: ['E4'],
		at: T1
	});
	return data;
}

function question(topicId = 'note-names'): Question {
	return {
		id: 'completion-q1',
		topicId,
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Name this note.' },
		expectedAnswer: { type: 'choice', value: 'C' },
		representations: ['keyboard'],
		parameters: {
			kind: 'choice',
			options: [{ id: 'C', text: 'C' }]
		}
	};
}

function recordQuiz(data: ReturnType<typeof createDefaultUserData>, topicId = 'note-names') {
	return recordQuizResult(contentCatalog, data, topicId, {
		at: T1,
		questionResults: [{ question: question(topicId), correct: true }]
	});
}

describe('completion derivation', () => {
	it('derives Topic completion from both tutorial and quiz completion history', () => {
		const topic = pilotTopic();
		const initial = createDefaultUserData('en');
		expect(deriveTopicStatus(initial, topic.id)).toBe('not-started');
		expect(deriveTopicCompletion(initial, topic.id)).toMatchObject({
			status: 'not-started',
			tutorialDone: false,
			quizDone: false,
			done: false,
			canMarkDone: false
		});
		expect(isTopicDone(initial, topic.id)).toBe(false);

		const tutorialDone = completeTutorial(topic);
		expect(deriveTopicCompletion(tutorialDone, topic.id)).toMatchObject({
			status: 'in-progress',
			tutorialDone: true,
			quizDone: false,
			done: false,
			canMarkDone: true
		});
		expect(deriveTopicStatus(tutorialDone, topic.id)).toBe('in-progress');
		expect(isTopicDone(tutorialDone, topic.id)).toBe(false);

		const bothDone = recordQuiz(tutorialDone);
		expect(deriveTopicCompletion(bothDone, topic.id)).toMatchObject({
			status: 'done',
			tutorialDone: true,
			quizDone: true,
			done: true,
			canMarkDone: true,
			bestScore: 100
		});
		expect(isTopicDone(bothDone, topic.id)).toBe(true);
	});

	it('derives the best score on a 10-point scale and leaves it undefined before any quiz', () => {
		const topicId = 'note-names';
		const initial = createDefaultUserData('en');
		expect(deriveTopicCompletion(initial, topicId).bestScoreOn10).toBeUndefined();
		const questionOne = { ...question(topicId), id: 'score-q1' };
		const questionTwo = { ...question(topicId), id: 'score-q2' };
		const questionThree = { ...question(topicId), id: 'score-q3' };
		const scored = recordQuizResult(contentCatalog, initial, topicId, {
			at: T1,
			questionResults: [
				{ question: questionOne, correct: true },
				{ question: questionTwo, correct: true },
				{ question: questionThree, correct: false }
			]
		});
		expect(deriveTopicCompletion(scored, topicId)).toMatchObject({
			bestScore: 67,
			bestScoreOn10: 6.7
		});
	});

	it('allows marking done only after the Tutorial was completed at least once and keeps history', () => {
		const topic = pilotTopic();
		const initial = createDefaultUserData('en');
		expect(() => setTopicStatus(initial, topic.id, 'done')).toThrow(/tutorial/i);
		expect(() => setTopicStatus(initial, topic.id, 'in-progress')).not.toThrow();

		const tutorialDone = completeTutorial(topic);
		const done = setTopicStatus(tutorialDone, topic.id, 'done');
		expect(deriveTopicStatus(done, topic.id)).toBe('done');

		const reopened = setTopicStatus(done, topic.id, 'in-progress');
		expect(deriveTopicStatus(reopened, topic.id)).toBe('in-progress');
		expect(deriveTopicCompletion(reopened, topic.id).tutorialDone).toBe(true);
		expect(deriveTopicCompletion(reopened, topic.id).canMarkDone).toBe(true);
		// History survives even when the current status is reset to to-do.
		const todo = setTopicStatus(reopened, topic.id, 'not-started');
		expect(deriveTopicStatus(todo, topic.id)).toBe('not-started');
		expect(deriveTopicCompletion(todo, topic.id).tutorialDone).toBe(true);
	});

	it('derives Section completion from all descendant Topics and optional Section quiz', () => {
		const custom: ContentCatalog = {
			sections: [
				{ id: 'parent', title: 'Parent' },
				{ id: 'child', title: 'Child', parentId: 'parent' },
				{
					id: 'with-quiz',
					title: 'With quiz',
					quiz: {
						id: 'section-quiz',
						sectionId: 'with-quiz',
						requiresNotation: false,
						questions: [question('a')]
					}
				}
			],
			topics: [
				{
					id: 'a',
					parentId: 'child',
					title: 'A',
					activity: {
						id: 'activity-a',
						topicId: 'a',
						layer: 'cultural',
						requiresNotation: false,
						tutorial: {
							steps: [
								{
									id: 's1',
									blocks: [{ kind: 'text', content: 'A' }],
									representations: ['keyboard']
								}
							]
						},
						pool: { questions: [] }
					}
				},
				{
					id: 'b',
					parentId: 'with-quiz',
					title: 'B',
					activity: {
						id: 'activity-b',
						topicId: 'b',
						layer: 'cultural',
						requiresNotation: false,
						tutorial: {
							steps: [
								{
									id: 's1',
									blocks: [{ kind: 'text', content: 'B' }],
									representations: ['keyboard']
								}
							]
						},
						pool: { questions: [] }
					}
				}
			]
		};
		const base = createDefaultUserData('en');
		const doneTopic = (data: ReturnType<typeof createDefaultUserData>, topicId: string) => ({
			...data,
			topicProgress: {
				...data.topicProgress,
				[topicId]: {
					topicId,
					tutorial: {
						status: 'done' as const,
						steps: {},
						completedAtLeastOnce: true
					},
					quiz: {
						status: 'done' as const,
						attempts: 1,
						successes: 1,
						recentSessions: [],
						completedAtLeastOnce: true
					}
				}
			}
		});
		const onlyA = doneTopic(base, 'a');
		expect(deriveSectionCompletion(custom, onlyA, 'child').done).toBe(true);
		expect(deriveSectionCompletion(custom, onlyA, 'parent').done).toBe(true);
		expect(isSectionDone(custom, onlyA, 'parent')).toBe(true);

		const incomplete = { ...base };
		expect(deriveSectionCompletion(custom, incomplete, 'parent').done).toBe(false);

		const onlyB = doneTopic(base, 'b');
		expect(deriveSectionCompletion(custom, onlyB, 'with-quiz')).toMatchObject({
			done: false,
			sectionQuizDone: false,
			allTopicsDone: true
		});
		const quizRecorded = {
			...onlyB,
			sectionQuizProgress: {
				'section-quiz': {
					status: 'done' as const,
					attempts: 1,
					successes: 1,
					recentSessions: [],
					completedAtLeastOnce: true
				}
			}
		};
		expect(deriveSectionCompletion(custom, quizRecorded, 'with-quiz')).toMatchObject({
			done: true,
			sectionQuizDone: true,
			allTopicsDone: true
		});
	});

	it('still completes a tutorial through skipping both steps without quiz stats', () => {
		const topic = pilotTopic();
		let data = createDefaultUserData('en');
		const [firstStep, secondStep] = topic.activity.tutorial.steps;
		data = skipTutorialStep(contentCatalog, data, topic.id, firstStep.id, T0);
		data = skipTutorialStep(contentCatalog, data, topic.id, secondStep.id, T1);
		expect(deriveTopicCompletion(data, topic.id)).toMatchObject({
			tutorialDone: true,
			quizDone: false,
			canMarkDone: true
		});
	});
});

describe('shipped content coverage', () => {
	it('is valid and makes every content category reachable as Tutorial, Quiz, Section quiz and Explore', () => {
		expect(validateCatalog(contentCatalog)).toEqual([]);
		const sectionIds = [
			'sound-acoustics',
			'notes',
			'rhythm-meter',
			'intervals-section',
			'scales-keys',
			'chords-section',
			'harmony-progressions'
		];
		for (const sectionId of sectionIds) {
			const section = contentCatalog.sections.find((candidate) => candidate.id === sectionId);
			expect(section, sectionId).toBeDefined();
			const topics = contentCatalog.topics.filter((topic) => topic.parentId === sectionId);
			expect(topics.length, `${sectionId} topics`).toBeGreaterThan(0);
			for (const topic of topics) {
				expect(topic.activity.tutorial.steps.length, `${topic.id} tutorial`).toBeGreaterThan(0);
				expect(topic.activity.pool.questions.length, `${topic.id} pool`).toBeGreaterThan(0);
			}
			expect(section?.quiz, `${sectionId} quiz`).toBeDefined();
			expect(
				getSectionQuizQuestions(contentCatalog, sectionId).length,
				`${sectionId} quiz questions`
			).toBeGreaterThan(0);
			const explores = [...(section?.explore ?? [])];
			expect(explores.length, `${sectionId} explore`).toBeGreaterThan(0);
		}
	});

	it('keeps the Scales & keys and Harmony & progressions content interactive with mixed pools', () => {
		for (const topicId of ['major-scale', 'key-signatures', 'chords-in-a-key', 'cadences']) {
			const topic = getTopic(contentCatalog, topicId);
			expect(topic, topicId).toBeDefined();
			expect(topic?.activity.tutorial.steps.length, `${topicId} steps`).toBeGreaterThan(0);
			expect(topic?.activity.pool.questions.length, `${topicId} questions`).toBeGreaterThan(0);
			for (const step of topic?.activity.tutorial.steps ?? []) {
				expect(
					step.blocks.some(
						(block) =>
							block.kind === 'note-playground' ||
							block.kind === 'interval' ||
							block.kind === 'chord'
					),
					`${topicId}/${step.id} manipulable`
				).toBe(true);
			}
			for (const question of topic?.activity.pool.questions ?? []) {
				expect(question.statement.messageKey ?? question.statement.text).toBeTruthy();
				expect(question.expectedAnswer.type).toBe('choice');
			}
		}
	});
});
