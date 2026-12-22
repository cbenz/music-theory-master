import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	createDefaultUserData,
	deriveActivityStatus,
	deriveTopicProgress,
	deriveTopicStatus,
	getActivity,
	isTopicDone,
	recordExploreVisit,
	recordQuizSession,
	recordTutorialStep,
	skipMiniQuiz,
	type ContentCatalog,
	type QuizActivity,
	type Topic,
	type TutorialActivity
} from './index';

function getTutorial(id: string): TutorialActivity {
	const activity = getActivity(contentCatalog, id);
	if (!activity || activity.kind !== 'tutorial') throw new Error(`expected tutorial ${id}`);
	return activity;
}

function completeVibrationTutorial(data = createDefaultUserData()) {
	const tutorial = getTutorial('tutorial-vibration-to-pitch');
	let next = recordTutorialStep(contentCatalog, data, tutorial.id, tutorial.steps[0].id);
	next = skipMiniQuiz(contentCatalog, next, tutorial.id, tutorial.steps[0].id);
	for (const step of tutorial.steps.slice(1)) {
		next = recordTutorialStep(contentCatalog, next, tutorial.id, step.id);
	}
	return next;
}

describe('derived Activity status', () => {
	it('derives not-started, in-progress and done for Tutorials and Quizzes', () => {
		const tutorial = getTutorial('tutorial-vibration-to-pitch');
		const quiz = getActivity(contentCatalog, 'quiz-sound-acoustics-compare-1');
		if (!quiz || quiz.kind !== 'quiz') throw new Error('expected compare quiz');

		const empty = createDefaultUserData();
		expect(deriveActivityStatus(tutorial, empty)).toBe('not-started');
		expect(deriveActivityStatus(quiz, empty)).toBe('not-started');

		const startedTutorial = recordTutorialStep(
			contentCatalog,
			empty,
			tutorial.id,
			tutorial.steps[0].id
		);
		expect(deriveActivityStatus(tutorial, startedTutorial)).toBe('in-progress');

		const doneTutorial = completeVibrationTutorial();
		expect(deriveActivityStatus(tutorial, doneTutorial)).toBe('done');

		const doneQuiz = recordQuizSession(contentCatalog, empty, quiz.id, { score: 2, total: 4 });
		expect(deriveActivityStatus(quiz, doneQuiz)).toBe('done');
	});

	it('derives only not-started or visited for Explore activities', () => {
		const explore = getActivity(contentCatalog, 'explore-frequency');
		if (!explore || explore.kind !== 'explore') throw new Error('expected explore activity');

		const empty = createDefaultUserData();
		expect(deriveActivityStatus(explore, empty)).toBe('not-started');

		const visited = recordExploreVisit(contentCatalog, empty, explore.id);
		expect(deriveActivityStatus(explore, visited)).toBe('visited');
		expect(deriveActivityStatus(explore, visited)).not.toBe('done');
	});
});

describe('derived Topic status and completion', () => {
	it('completes Sound & acoustics only once all its Tutorials, Quizzes and Topic quiz are done, ignoring its Explore subtopic', () => {
		const empty = createDefaultUserData();
		expect(deriveActivityStatus(getActivity(contentCatalog, 'explore-frequency')!, empty)).toBe(
			'not-started'
		);
		expect(deriveTopicStatus(contentCatalog, empty, 'sound-acoustics')).toBe('not-started');
		expect(deriveTopicProgress(contentCatalog, empty, 'sound-acoustics')).toEqual({
			status: 'not-started',
			completed: 0,
			total: 5
		});

		const tutorialDone = completeVibrationTutorial();
		// Complete the second sound tutorial as well.
		let withTutorials = tutorialDone;
		const soundColour = getActivity(contentCatalog, 'tutorial-sound-colour');
		if (!soundColour || soundColour.kind !== 'tutorial') throw new Error('expected tutorial');
		for (const step of soundColour.steps) {
			withTutorials = recordTutorialStep(contentCatalog, withTutorials, soundColour.id, step.id);
			if (step.miniQuiz) {
				withTutorials = skipMiniQuiz(contentCatalog, withTutorials, soundColour.id, step.id);
			}
		}
		expect(deriveTopicProgress(contentCatalog, tutorialDone, 'sound-acoustics')).toMatchObject({
			status: 'in-progress',
			completed: 1,
			total: 5
		});
		expect(deriveTopicProgress(contentCatalog, withTutorials, 'sound-acoustics')).toEqual({
			status: 'in-progress',
			completed: 2,
			total: 5
		});

		const quizDone = recordQuizSession(
			contentCatalog,
			withTutorials,
			'quiz-sound-acoustics-compare-1',
			{ score: 3, total: 4 }
		);
		expect(deriveTopicStatus(contentCatalog, quizDone, 'sound-acoustics')).toBe('in-progress');
		expect(isTopicDone(contentCatalog, quizDone, 'sound-acoustics')).toBe(false);
		expect(deriveTopicProgress(contentCatalog, quizDone, 'sound-acoustics')).toEqual({
			status: 'in-progress',
			completed: 3,
			total: 5
		});

		const identifyDone = recordQuizSession(
			contentCatalog,
			quizDone,
			'quiz-sound-acoustics-identify-1',
			{ score: 3, total: 4 }
		);
		const recapDone = recordQuizSession(
			contentCatalog,
			identifyDone,
			'quiz-sound-acoustics-recap',
			{ score: 3, total: 4 }
		);
		expect(deriveTopicStatus(contentCatalog, recapDone, 'sound-acoustics')).toBe('done');
		expect(isTopicDone(contentCatalog, recapDone, 'sound-acoustics')).toBe(true);
		expect(deriveTopicProgress(contentCatalog, recapDone, 'sound-acoustics')).toEqual({
			status: 'done',
			completed: 5,
			total: 5
		});
	});

	it('treats a Topic with only Explore activities as done with no scoring obligations', () => {
		const empty = createDefaultUserData();
		expect(deriveTopicStatus(contentCatalog, empty, 'frequency')).toBe('done');
		expect(isTopicDone(contentCatalog, empty, 'frequency')).toBe(true);
		expect(deriveTopicProgress(contentCatalog, empty, 'frequency')).toEqual({
			status: 'done',
			completed: 0,
			total: 0
		});

		const visited = recordExploreVisit(contentCatalog, empty, 'explore-frequency');
		expect(deriveTopicStatus(contentCatalog, visited, 'frequency')).toBe('done');
		expect(deriveTopicProgress(contentCatalog, visited, 'frequency')).toEqual({
			status: 'done',
			completed: 0,
			total: 0
		});
	});

	it('requires every Tutorial, Quiz and recap Quiz in the subtree, while Explore never blocks', () => {
		const topics: Topic[] = [
			{ id: 'root', title: 'Root', layers: [] },
			{ id: 'child', parentId: 'root', title: 'Child', layers: [] },
			{ id: 'explore-child', parentId: 'root', title: 'Explore child', layers: [] }
		];
		const quiz = (overrides: Partial<QuizActivity>): QuizActivity => ({
			kind: 'quiz',
			id: 'quiz',
			topicId: 'root',
			layer: 'physical',
			skill: 'identify',
			level: 1,
			generator: () => [],
			representations: { default: 'audio', allowed: ['audio'] },
			requiresNotation: false,
			...overrides
		});
		const catalog: ContentCatalog = {
			topics,
			activities: [
				{
					kind: 'tutorial',
					id: 'tut',
					topicId: 'root',
					layer: 'physical',
					level: 1,
					steps: [],
					representations: { default: 'audio', allowed: ['audio'] },
					requiresNotation: false
				},
				quiz({ id: 'q1' }),
				quiz({ id: 'recap', recap: true, skill: undefined, level: undefined }),
				quiz({ id: 'child-q', topicId: 'child', layer: 'cultural' }),
				{
					kind: 'explore',
					id: 'child-explore',
					topicId: 'explore-child',
					layer: 'physical',
					toolId: 'tool',
					representations: { default: 'audio', allowed: ['audio'] },
					requiresNotation: false
				}
			]
		};

		const empty = createDefaultUserData();
		expect(deriveTopicProgress(catalog, empty, 'root')).toEqual({
			status: 'not-started',
			completed: 0,
			total: 4
		});
		expect(deriveTopicStatus(catalog, empty, 'explore-child')).toBe('done');

		let data = recordQuizSession(catalog, empty, 'q1', { score: 1, total: 1 });
		expect(deriveTopicStatus(catalog, data, 'root')).toBe('in-progress');
		data = recordQuizSession(catalog, data, 'child-q', { score: 1, total: 1 });
		expect(deriveTopicProgress(catalog, data, 'root')).toEqual({
			status: 'in-progress',
			completed: 2,
			total: 4
		});
		data = recordQuizSession(catalog, data, 'recap', { score: 1, total: 1 });
		expect(deriveTopicProgress(catalog, data, 'root')).toEqual({
			status: 'in-progress',
			completed: 3,
			total: 4
		});
		// Tutorial completion is recorded through the tutorial API; give it a step to complete.
		const withSteps: ContentCatalog = {
			...catalog,
			activities: catalog.activities.map((activity) =>
				activity.kind === 'tutorial'
					? { ...activity, steps: [{ id: 'only-step', blocks: [] }] }
					: activity
			)
		};
		const tutorialDone = recordTutorialStep(
			withSteps,
			data,
			'tut',
			'only-step',
			'2026-12-21T10:00:00.000Z'
		);
		expect(deriveTopicStatus(withSteps, tutorialDone, 'root')).toBe('done');
		expect(deriveTopicProgress(withSteps, tutorialDone, 'root')).toEqual({
			status: 'done',
			completed: 4,
			total: 4
		});
	});
});

describe('replaying a done Activity', () => {
	it('keeps the Quiz done and updates its stats and recent sessions on replay', () => {
		const quizId = 'quiz-sound-acoustics-compare-1';
		const first = recordQuizSession(contentCatalog, createDefaultUserData(), quizId, {
			score: 3,
			total: 4,
			at: '2026-12-21T10:00:00.000Z'
		});
		const replay = recordQuizSession(contentCatalog, first, quizId, {
			score: 2,
			total: 4,
			at: '2026-12-22T10:00:00.000Z'
		});

		expect(deriveActivityStatus(getActivity(contentCatalog, quizId)!, replay)).toBe('done');
		expect(replay.progress[quizId]).toEqual({
			activityId: quizId,
			status: 'done',
			attempts: 8,
			successes: 5,
			lastPracticedAt: '2026-12-22T10:00:00.000Z',
			recentSessions: [
				{ at: '2026-12-21T10:00:00.000Z', score: 3, total: 4 },
				{ at: '2026-12-22T10:00:00.000Z', score: 2, total: 4 }
			]
		});
		expect(first.progress[quizId].attempts).toBe(4);
	});

	it('keeps a done Tutorial done and keeps its step progress on replay', () => {
		const tutorial = getTutorial('tutorial-vibration-to-pitch');
		const done = completeVibrationTutorial();
		const doneRecord = done.progress[tutorial.id];
		expect(doneRecord.status).toBe('done');

		const replay = recordTutorialStep(
			contentCatalog,
			done,
			tutorial.id,
			tutorial.steps[0].id,
			'2026-12-22T10:00:00.000Z'
		);
		const replayRecord = replay.progress[tutorial.id];
		expect(replayRecord.status).toBe('done');
		expect(replayRecord.lastPracticedAt).toBe('2026-12-22T10:00:00.000Z');
		expect(replayRecord.tutorialSteps).toEqual(doneRecord.tutorialSteps);
		expect(replayRecord.attempts).toBe(doneRecord.attempts);
		expect(replayRecord.successes).toBe(doneRecord.successes);
	});
});
