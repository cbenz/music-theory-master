import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	createDefaultUserData,
	createInMemoryAdapter,
	failReviewItem,
	getDueReviewItems,
	getTopic,
	loadUserData,
	passReviewItem,
	recordQuizResult,
	REVIEW_INTERVALS_DAYS,
	saveUserData,
	selectDueReviewItems,
	type ReviewItem,
	type Question
} from './index';

function missedQuestion(): Question {
	const topic = getTopic(contentCatalog, 'frequency');
	const question = topic?.activity.pool.questions[0];
	if (!question) throw new Error('expected frequency question');
	return question;
}

function reviewBase(): { data: ReturnType<typeof createDefaultUserData>; item: ReviewItem } {
	const question = missedQuestion();
	const data = recordQuizResult(contentCatalog, createDefaultUserData('en'), 'frequency', {
		at: '2026-12-21T10:00:00.000Z',
		questionResults: [{ question, correct: false }]
	});
	const item = data.reviewItems[0];
	if (!item) throw new Error('expected review item');
	return { data, item };
}

describe('review scheduling transitions', () => {
	it('creates a frozen Review item scheduled at the first fixed interval', () => {
		const { data, item } = reviewBase();
		expect(data.reviewItems).toHaveLength(1);
		expect(item).toMatchObject({
			intervalIndex: 0,
			dueAt: '2026-12-22T10:00:00.000Z',
			lastResult: 'fail'
		});
		expect(item.question).toEqual(missedQuestion());
		expect(REVIEW_INTERVALS_DAYS[0]).toBe(1);
	});

	it('only queues items due at or before the supplied clock', () => {
		const { data } = reviewBase();
		expect(getDueReviewItems(data, '2026-12-21T10:00:00.000Z')).toEqual([]);
		expect(getDueReviewItems(data, '2026-12-22T09:59:59.999Z')).toEqual([]);
		expect(getDueReviewItems(data, '2026-12-22T10:00:00.000Z')).toEqual(data.reviewItems);
	});

	it('advances the interval index when passed and computes the next due date', () => {
		const { data, item } = reviewBase();
		const dueAt = '2026-12-22T10:00:00.000Z';
		const passed = passReviewItem(data, item.id, dueAt);
		expect(passed.reviewItems[0]).toMatchObject({
			intervalIndex: 1,
			dueAt: '2026-12-25T10:00:00.000Z',
			lastResult: 'pass'
		});
		expect(passReviewItem(data, item.id, dueAt).reviewItems[0]?.question).toEqual(missedQuestion());
	});

	it('clamps the interval index at the last fixed interval', () => {
		const { data: base, item } = reviewBase();
		let data = base;
		let now = '2026-12-22T10:00:00.000Z';
		for (let step = 0; step < REVIEW_INTERVALS_DAYS.length + 2; step += 1) {
			data = passReviewItem(data, item.id, now);
			now = data.reviewItems[0]?.dueAt ?? now;
		}
		const lastIndex = REVIEW_INTERVALS_DAYS.length - 1;
		expect(data.reviewItems[0]?.intervalIndex).toBe(lastIndex);
		const lastDue = data.reviewItems[0]?.dueAt ?? '';
		const again = passReviewItem(data, item.id, now);
		expect(again.reviewItems[0]?.intervalIndex).toBe(lastIndex);
		expect(Date.parse(again.reviewItems[0]?.dueAt ?? '')).toBeGreaterThan(Date.parse(lastDue));
	});

	it('resets the interval index to the first interval when failed', () => {
		const { data: base, item } = reviewBase();
		const passedOnce = passReviewItem(base, item.id, '2026-12-22T10:00:00.000Z');
		const failed = failReviewItem(passedOnce, item.id, '2026-12-25T10:00:00.000Z');
		expect(failed.reviewItems[0]).toMatchObject({
			intervalIndex: 0,
			dueAt: '2026-12-26T10:00:00.000Z',
			lastResult: 'fail'
		});
		expect(failed.reviewItems[0]?.question).toEqual(missedQuestion());
	});

	it('rejects unknown review item ids', () => {
		const { data } = reviewBase();
		expect(() => passReviewItem(data, 'missing', '2026-12-22T10:00:00.000Z')).toThrow(
			/unknown review item/i
		);
		expect(() => failReviewItem(data, 'missing', '2026-12-22T10:00:00.000Z')).toThrow(
			/unknown review item/i
		);
	});
});

describe('review snapshot replay and persistence', () => {
	it('round-trips review snapshots and scheduling through persistence', async () => {
		const { data, item } = reviewBase();
		const passed = passReviewItem(data, item.id, '2026-12-22T10:00:00.000Z');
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
		expect(loaded.reviewItems[0]?.question).toEqual(missedQuestion());
	});
});

function dueQuestion(id: string, difficulty: 'easy' | 'medium' | 'hard'): Question {
	return {
		id,
		topicId: 'note-names',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		difficulty,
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

function dataWithDueItems(): ReturnType<typeof createDefaultUserData> {
	const base = createDefaultUserData('en');
	return {
		...base,
		reviewItems: [
			{
				id: 'review-q-easy',
				question: dueQuestion('q-easy', 'easy'),
				intervalIndex: 0,
				dueAt: '2026-12-20T10:00:00.000Z',
				lastResult: 'fail'
			},
			{
				id: 'review-q-hard',
				question: dueQuestion('q-hard', 'hard'),
				intervalIndex: 0,
				dueAt: '2026-12-21T10:00:00.000Z',
				lastResult: 'fail'
			}
		]
	};
}

describe('Review selection settings', () => {
	it('selects due Review items by requested length and difficulty', () => {
		const data = dataWithDueItems();
		const now = '2026-12-22T10:00:00.000Z';
		expect(selectDueReviewItems(data, { now }).map((item) => item.id)).toEqual([
			'review-q-easy',
			'review-q-hard'
		]);
		expect(selectDueReviewItems(data, { now, count: 1 }).map((item) => item.id)).toEqual([
			'review-q-easy'
		]);
		expect(selectDueReviewItems(data, { now, difficulty: 'hard' }).map((item) => item.id)).toEqual([
			'review-q-hard'
		]);
		expect(selectDueReviewItems(data, { now: '2026-12-19T10:00:00.000Z' })).toEqual([]);
		expect(() => selectDueReviewItems(data, { now, count: 3 })).toThrow(/only 2/i);
		expect(() => selectDueReviewItems(data, { now, count: -1 })).toThrow(/non-negative/i);
	});
});

describe('Review completion isolation', () => {
	it('passing or failing a Review item never changes Topic progress, scores or Favorites', () => {
		const { data, item } = reviewBase();
		const passed = passReviewItem(data, item.id, '2026-12-22T10:00:00.000Z');
		const failed = failReviewItem(passed, item.id, '2026-12-25T10:00:00.000Z');
		for (const next of [passed, failed]) {
			expect(next.topicProgress).toEqual(data.topicProgress);
			expect(next.sectionQuizProgress).toEqual(data.sectionQuizProgress);
			expect(next.favorites).toEqual(data.favorites);
			expect(next.activeQuizSession).toEqual(data.activeQuizSession);
		}
		expect(passed.questionSrs[item.question.id]?.lastResult).toBe('pass');
		expect(failed.questionSrs[item.question.id]?.lastResult).toBe('fail');
	});
});
