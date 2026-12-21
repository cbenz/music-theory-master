import { describe, expect, it } from 'vitest';
import {
	answerCurrentQuestion,
	contentCatalog,
	createDefaultUserData,
	createInMemoryAdapter,
	createQuizSession,
	failReviewItem,
	getDueReviewItems,
	getMissedQuizQuestions,
	loadUserData,
	passReviewItem,
	recordQuizSession,
	recordTutorialStep,
	REVIEW_INTERVALS_DAYS,
	saveUserData,
	submitMiniQuizAnswers,
	type Question,
	type QuizActivity,
	type ReviewItem
} from './index';
import { getActivity } from './index';

const QUIZ_ID = 'quiz-sound-acoustics-compare-1';

function getCompareQuiz(): QuizActivity {
	const activity = getActivity(contentCatalog, QUIZ_ID);
	if (!activity || activity.kind !== 'quiz') throw new Error('expected compare quiz');
	return activity;
}

function missedQuestionForQuiz(): Question {
	const quiz = getCompareQuiz();
	const session = createQuizSession(quiz, { seed: 42, count: 4 });
	let current = session;
	for (const question of session.questions) {
		const answer = question.expectedAnswer.value === 'higher' ? 'lower' : 'higher';
		current = answerCurrentQuestion(current, answer);
	}
	const missed = getMissedQuizQuestions(current);
	if (missed.length === 0) throw new Error('expected missed questions');
	return missed[0];
}

describe('review item creation from missed quiz answers', () => {
	it('creates a frozen Review item scheduled at the first fixed interval', () => {
		const missedQuestion = missedQuestionForQuiz();
		const now = '2026-12-21T10:00:00.000Z';
		const data = recordQuizSession(contentCatalog, createDefaultUserData(), QUIZ_ID, {
			score: 0,
			total: 1,
			at: now,
			missedQuestions: [missedQuestion]
		});

		expect(data.reviewItems).toHaveLength(1);
		const item = data.reviewItems[0];
		expect(item).toMatchObject({
			intervalIndex: 0,
			dueAt: '2026-12-22T10:00:00.000Z',
			lastResult: 'fail'
		});
		expect(item?.question).toEqual(missedQuestion);
		expect(REVIEW_INTERVALS_DAYS[0]).toBe(1);
	});

	it('creates no Review item when every quiz answer is correct', () => {
		const data = recordQuizSession(contentCatalog, createDefaultUserData(), QUIZ_ID, {
			score: 1,
			total: 1,
			at: '2026-12-21T10:00:00.000Z',
			missedQuestions: []
		});
		expect(data.reviewItems).toEqual([]);
	});

	it('updates the existing Review item and resets its schedule when missed again', () => {
		const missedQuestion = missedQuestionForQuiz();
		const first = recordQuizSession(contentCatalog, createDefaultUserData(), QUIZ_ID, {
			score: 0,
			total: 1,
			at: '2026-12-21T10:00:00.000Z',
			missedQuestions: [missedQuestion]
		});
		const firstItem = first.reviewItems[0];
		const advanced: ReviewItem = {
			...firstItem,
			intervalIndex: 2,
			dueAt: '2027-01-01T10:00:00.000Z',
			lastResult: 'pass'
		};
		const second = recordQuizSession(
			contentCatalog,
			{ ...first, reviewItems: [advanced] },
			QUIZ_ID,
			{
				score: 0,
				total: 1,
				at: '2027-01-05T08:30:00.000Z',
				missedQuestions: [missedQuestion]
			}
		);
		expect(second.reviewItems).toHaveLength(1);
		expect(second.reviewItems[0]).toMatchObject({
			id: firstItem.id,
			intervalIndex: 0,
			dueAt: '2027-01-06T08:30:00.000Z',
			lastResult: 'fail'
		});
	});
});

describe('review scheduling transitions', () => {
	const missedQuestion = missedQuestionForQuiz();
	const base = recordQuizSession(contentCatalog, createDefaultUserData(), QUIZ_ID, {
		score: 0,
		total: 1,
		at: '2026-12-21T10:00:00.000Z',
		missedQuestions: [missedQuestion]
	});
	const itemId = base.reviewItems[0]?.id ?? '';

	it('only queues items due at or before the supplied clock', () => {
		expect(getDueReviewItems(base, '2026-12-21T10:00:00.000Z')).toEqual([]);
		expect(getDueReviewItems(base, '2026-12-22T09:59:59.999Z')).toEqual([]);
		expect(getDueReviewItems(base, '2026-12-22T10:00:00.000Z')).toEqual(base.reviewItems);
	});

	it('advances the interval index when passed and computes the next due date', () => {
		const dueAt = '2026-12-22T10:00:00.000Z';
		const passed = passReviewItem(base, itemId, dueAt);
		expect(passed.reviewItems[0]).toMatchObject({
			intervalIndex: 1,
			dueAt: '2026-12-25T10:00:00.000Z',
			lastResult: 'pass'
		});
		expect(passReviewItem(base, itemId, dueAt).reviewItems[0]?.question).toEqual(missedQuestion);
	});

	it('clamps the interval index at the last fixed interval', () => {
		let data = base;
		let now = '2026-12-22T10:00:00.000Z';
		for (let step = 0; step < REVIEW_INTERVALS_DAYS.length + 2; step += 1) {
			data = passReviewItem(data, itemId, now);
			now = data.reviewItems[0]?.dueAt ?? now;
		}
		const lastIndex = REVIEW_INTERVALS_DAYS.length - 1;
		expect(data.reviewItems[0]?.intervalIndex).toBe(lastIndex);
		const lastDue = data.reviewItems[0]?.dueAt ?? '';
		const again = passReviewItem(data, itemId, now);
		expect(again.reviewItems[0]?.intervalIndex).toBe(lastIndex);
		expect(Date.parse(again.reviewItems[0]?.dueAt ?? '')).toBeGreaterThan(Date.parse(lastDue));
	});

	it('resets the interval index to the first interval when failed', () => {
		const now = '2026-12-22T10:00:00.000Z';
		const passedOnce = passReviewItem(base, itemId, now);
		const failed = failReviewItem(passedOnce, itemId, '2026-12-25T10:00:00.000Z');
		expect(failed.reviewItems[0]).toMatchObject({
			intervalIndex: 0,
			dueAt: '2026-12-26T10:00:00.000Z',
			lastResult: 'fail'
		});
		expect(failed.reviewItems[0]?.question).toEqual(missedQuestion);
	});

	it('rejects unknown review item ids', () => {
		expect(() => passReviewItem(base, 'missing', '2026-12-22T10:00:00.000Z')).toThrow(
			/unknown review item/i
		);
		expect(() => failReviewItem(base, 'missing', '2026-12-22T10:00:00.000Z')).toThrow(
			/unknown review item/i
		);
	});
});

describe('review snapshot replay and persistence', () => {
	it('replays the frozen Question snapshot instead of regenerating it', () => {
		const missedQuestion = missedQuestionForQuiz();
		const data = recordQuizSession(contentCatalog, createDefaultUserData(), QUIZ_ID, {
			score: 0,
			total: 1,
			at: '2026-12-21T10:00:00.000Z',
			missedQuestions: [missedQuestion]
		});
		const due = getDueReviewItems(data, '2026-12-22T10:00:00.000Z');
		expect(due).toHaveLength(1);
		expect(due[0]?.question).toEqual(missedQuestion);
		expect(due[0]?.question.id).toBe(missedQuestion.id);
	});

	it('round-trips review snapshots and scheduling through persistence', async () => {
		const missedQuestion = missedQuestionForQuiz();
		const created = recordQuizSession(contentCatalog, createDefaultUserData('fr'), QUIZ_ID, {
			score: 0,
			total: 1,
			at: '2026-12-21T10:00:00.000Z',
			missedQuestions: [missedQuestion]
		});
		const passed = passReviewItem(
			created,
			created.reviewItems[0]?.id ?? '',
			'2026-12-22T10:00:00.000Z'
		);
		const adapter = createInMemoryAdapter();
		await saveUserData(adapter, passed);
		const loaded = await loadUserData(adapter);
		expect(loaded).toEqual(passed);
		expect(loaded.reviewItems).toHaveLength(1);
		expect(loaded.reviewItems[0]).toMatchObject({
			intervalIndex: 1,
			dueAt: '2026-12-25T10:00:00.000Z',
			lastResult: 'pass'
		});
		expect(loaded.reviewItems[0]?.question).toEqual(missedQuestion);
	});

	it('never creates or updates Review items from mini-quiz answers', () => {
		const tutorialId = 'tutorial-vibration-to-pitch';
		const tutorial = getActivity(contentCatalog, tutorialId);
		if (!tutorial || tutorial.kind !== 'tutorial') throw new Error('expected tutorial');
		const gated = tutorial.steps.find((step) => step.miniQuiz !== undefined);
		if (!gated?.miniQuiz) throw new Error('expected gated step');
		const started = recordTutorialStepForTest(tutorialId, gated.id);
		const wrong = Object.fromEntries(
			gated.miniQuiz.questions.map((question) => [question.id, '__wrong__'])
		);
		const result = submitMiniQuizAnswers(
			contentCatalog,
			started,
			tutorialId,
			gated.id,
			wrong,
			'2026-12-21T10:00:00.000Z'
		);
		expect(result.passed).toBe(false);
		expect(result.data.reviewItems).toEqual([]);
	});
});

function recordTutorialStepForTest(tutorialId: string, stepId: string) {
	return recordTutorialStep(
		contentCatalog,
		createDefaultUserData(),
		tutorialId,
		stepId,
		'2026-12-21T09:00:00.000Z'
	);
}
