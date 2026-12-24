import { describe, expect, it } from 'vitest';
import {
	completeV2TutorialStep,
	contentCatalogV2,
	createDefaultUserData,
	deriveV2SectionCompletion,
	deriveV2TopicCompletion,
	deriveV2TopicStatus,
	getV2Topic,
	isV2SectionDone,
	isV2TopicDone,
	recordV2QuizResult,
	setTopicStatus,
	skipV2TutorialStep,
	type V2ContentCatalog,
	type V2Topic,
	type V2Question
} from './index';

const T0 = '2026-12-24T10:00:00.000Z';
const T1 = '2026-12-24T10:05:00.000Z';

function pilotTopic(): V2Topic {
	const topic = getV2Topic(contentCatalogV2, 'note-names');
	if (!topic) throw new Error('missing pilot topic');
	return topic;
}

function completeTutorial(topic: V2Topic) {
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
	data = completeV2TutorialStep(contentCatalogV2, data, topic.id, firstStep.id, {
		playedNotes: ['C4', 'D4'],
		answers,
		at: T0
	});
	data = completeV2TutorialStep(contentCatalogV2, data, topic.id, secondStep.id, {
		playedNotes: ['E4'],
		at: T1
	});
	return data;
}

function question(topicId = 'note-names'): V2Question {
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
	return recordV2QuizResult(contentCatalogV2, data, topicId, {
		at: T1,
		questionResults: [{ question: question(topicId), correct: true }]
	});
}

describe('v2 completion derivation', () => {
	it('derives Topic completion from both tutorial and quiz completion history', () => {
		const topic = pilotTopic();
		const initial = createDefaultUserData('en');
		expect(deriveV2TopicStatus(initial, topic.id)).toBe('not-started');
		expect(deriveV2TopicCompletion(initial, topic.id)).toMatchObject({
			status: 'not-started',
			tutorialDone: false,
			quizDone: false,
			done: false,
			canMarkDone: false
		});
		expect(isV2TopicDone(initial, topic.id)).toBe(false);

		const tutorialDone = completeTutorial(topic);
		expect(deriveV2TopicCompletion(tutorialDone, topic.id)).toMatchObject({
			status: 'in-progress',
			tutorialDone: true,
			quizDone: false,
			done: false,
			canMarkDone: true
		});
		expect(deriveV2TopicStatus(tutorialDone, topic.id)).toBe('in-progress');
		expect(isV2TopicDone(tutorialDone, topic.id)).toBe(false);

		const bothDone = recordQuiz(tutorialDone);
		expect(deriveV2TopicCompletion(bothDone, topic.id)).toMatchObject({
			status: 'done',
			tutorialDone: true,
			quizDone: true,
			done: true,
			canMarkDone: true,
			bestScore: 100
		});
		expect(isV2TopicDone(bothDone, topic.id)).toBe(true);
	});

	it('allows marking done only after the Tutorial was completed at least once and keeps history', () => {
		const topic = pilotTopic();
		const initial = createDefaultUserData('en');
		expect(() => setTopicStatus(initial, topic.id, 'done')).toThrow(/tutorial/i);
		expect(() => setTopicStatus(initial, topic.id, 'in-progress')).not.toThrow();

		const tutorialDone = completeTutorial(topic);
		const done = setTopicStatus(tutorialDone, topic.id, 'done');
		expect(deriveV2TopicStatus(done, topic.id)).toBe('done');

		const reopened = setTopicStatus(done, topic.id, 'in-progress');
		expect(deriveV2TopicStatus(reopened, topic.id)).toBe('in-progress');
		expect(deriveV2TopicCompletion(reopened, topic.id).tutorialDone).toBe(true);
		expect(deriveV2TopicCompletion(reopened, topic.id).canMarkDone).toBe(true);
		// History survives even when the current status is reset to to-do.
		const todo = setTopicStatus(reopened, topic.id, 'not-started');
		expect(deriveV2TopicStatus(todo, topic.id)).toBe('not-started');
		expect(deriveV2TopicCompletion(todo, topic.id).tutorialDone).toBe(true);
	});

	it('derives Section completion from all descendant Topics and optional Section quiz', () => {
		const custom: V2ContentCatalog = {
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
		expect(deriveV2SectionCompletion(custom, onlyA, 'child').done).toBe(true);
		expect(deriveV2SectionCompletion(custom, onlyA, 'parent').done).toBe(true);
		expect(isV2SectionDone(custom, onlyA, 'parent')).toBe(true);

		const incomplete = { ...base };
		expect(deriveV2SectionCompletion(custom, incomplete, 'parent').done).toBe(false);

		const onlyB = doneTopic(base, 'b');
		expect(deriveV2SectionCompletion(custom, onlyB, 'with-quiz')).toMatchObject({
			done: false,
			sectionQuizDone: false,
			allTopicsDone: true
		});
		const quizRecorded = {
			...onlyB,
			progress: {
				'section-quiz': {
					activityId: 'section-quiz',
					status: 'done' as const,
					attempts: 1,
					successes: 1,
					recentSessions: []
				}
			}
		};
		expect(deriveV2SectionCompletion(custom, quizRecorded, 'with-quiz')).toMatchObject({
			done: true,
			sectionQuizDone: true,
			allTopicsDone: true
		});
	});

	it('still completes a tutorial through skipping both steps without quiz stats', () => {
		const topic = pilotTopic();
		let data = createDefaultUserData('en');
		const [firstStep, secondStep] = topic.activity.tutorial.steps;
		data = skipV2TutorialStep(contentCatalogV2, data, topic.id, firstStep.id, T0);
		data = skipV2TutorialStep(contentCatalogV2, data, topic.id, secondStep.id, T1);
		expect(deriveV2TopicCompletion(data, topic.id)).toMatchObject({
			tutorialDone: true,
			quizDone: false,
			canMarkDone: true
		});
	});
});

describe('v2 migrated content catalogue', () => {
	it('migrates v1 Sections, Topics, mixed Activities, Questions and Explore tools', async () => {
		const { contentCatalog, generateQuizQuestions } = await import('./index');
		const { validateCatalogV2, getV2Section } = await import('./index');
		expect(validateCatalogV2(contentCatalogV2)).toEqual([]);

		const sectionTitles = contentCatalogV2.sections.map((section) => section.title);
		for (const title of [
			'Sound & acoustics',
			'Notes',
			'Rhythm & meter',
			'Intervals',
			'Scales & keys',
			'Chords',
			'Harmony & progressions'
		]) {
			expect(sectionTitles).toContain(title);
		}

		const v2ExploreIds = new Set([
			...contentCatalogV2.sections.flatMap((section) => (section.explore ?? []).map((e) => e.id)),
			...contentCatalogV2.topics.flatMap((topic) => (topic.explore ?? []).map((e) => e.id))
		]);
		const v1ExploreIds = contentCatalog.activities
			.filter((activity) => activity.kind === 'explore')
			.map((activity) => activity.id);
		expect(v1ExploreIds.length).toBeGreaterThan(0);
		for (const id of v1ExploreIds) expect(v2ExploreIds.has(id)).toBe(true);

		const v2ActivityIds = new Set(
			contentCatalogV2.topics.flatMap((topic) => [
				topic.activity.id,
				...(topic.activity.legacyActivityIds ?? [])
			])
		);
		const v1TutorialIds = contentCatalog.activities
			.filter((activity) => activity.kind === 'tutorial')
			.map((activity) => activity.id);
		for (const id of v1TutorialIds) expect(v2ActivityIds.has(id)).toBe(true);

		const allQuestionIds = new Set([
			...contentCatalogV2.topics.flatMap((topic) =>
				topic.activity.pool.questions.map((question) => question.id)
			),
			...contentCatalogV2.sections.flatMap((section) =>
				(section.quiz?.questions ?? []).map((question) => question.id)
			)
		]);
		for (const activity of contentCatalog.activities) {
			if (activity.kind === 'tutorial') {
				for (const step of activity.steps) {
					for (const miniQuestion of step.miniQuiz?.questions ?? []) {
						expect(allQuestionIds.has(miniQuestion.id)).toBe(true);
					}
				}
			} else if (activity.kind === 'quiz' && !activity.recap) {
				for (const generated of generateQuizQuestions(activity, { seed: 1, count: 4 })) {
					expect(allQuestionIds.has(generated.id)).toBe(true);
				}
			}
		}

		// Old topic recap quizzes become Section quizzes.
		const notesSection = getV2Section(contentCatalogV2, 'notes');
		expect(notesSection?.quiz?.id).toBe('quiz-notes-notation-recap');
		expect(getV2Section(contentCatalogV2, 'intervals-section')?.quiz?.id).toBe(
			'quiz-intervals-recap'
		);
	});
});
