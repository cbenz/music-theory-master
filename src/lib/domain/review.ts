import { clone } from './shared';
import type { QuestionSrsState, ReviewItem, UserData } from './types';
import type { Question, QuestionDifficulty } from './catalog';

// Fixed spaced-repetition intervals, in days, indexed by ReviewItem.intervalIndex.
export const REVIEW_INTERVALS_DAYS = [1, 3, 7, 14, 30] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

function addDays(now: string, days: number): string {
	const timestamp = Date.parse(now);
	if (Number.isNaN(timestamp)) {
		throw new Error(`Invalid review clock: ${now}`);
	}
	return new Date(timestamp + days * DAY_MS).toISOString();
}

function intervalDaysAt(intervalIndex: number): number {
	const clamped = Math.min(
		Math.max(0, Math.trunc(intervalIndex)),
		REVIEW_INTERVALS_DAYS.length - 1
	);
	return REVIEW_INTERVALS_DAYS[clamped];
}

export function reviewIntervalDays(intervalIndex: number): number {
	return intervalDaysAt(intervalIndex);
}

export function createReviewItem(question: Question, now: string): ReviewItem {
	return {
		id: `review-${question.id}`,
		question: clone(question),
		intervalIndex: 0,
		dueAt: addDays(now, intervalDaysAt(0)),
		lastResult: 'fail'
	};
}

function srsStateFor(
	questionId: string,
	intervalIndex: number,
	now: string,
	result: 'pass' | 'fail'
): QuestionSrsState {
	return {
		questionId,
		intervalIndex,
		dueAt: addDays(now, intervalDaysAt(intervalIndex)),
		lastResult: result
	};
}

function withQuestionSrs(data: UserData, state: QuestionSrsState): UserData {
	const questionSrs = { ...data.questionSrs, [state.questionId]: state };
	return { ...data, questionSrs };
}

export function recordQuestionSrsResult(
	data: UserData,
	questionId: string,
	result: 'pass' | 'fail',
	now: string
): UserData {
	const current = data.questionSrs[questionId];
	const intervalIndex =
		result === 'pass'
			? Math.min((current?.intervalIndex ?? -1) + 1, REVIEW_INTERVALS_DAYS.length - 1)
			: 0;
	const state = srsStateFor(questionId, intervalIndex, now, result);
	const next = withQuestionSrs(clone(data), state);
	// Keep an existing Review item snapshot on the same shared schedule.
	const reviewIndex = next.reviewItems.findIndex((item) => item.question.id === questionId);
	if (reviewIndex !== -1) {
		const item = next.reviewItems[reviewIndex];
		next.reviewItems[reviewIndex] = {
			...item,
			question: clone(item.question),
			intervalIndex,
			dueAt: state.dueAt,
			lastResult: result
		};
	}
	return next;
}

export function upsertMissedQuestionReview(
	data: UserData,
	question: Question,
	now: string
): UserData {
	const next = clone(data);
	const existingIndex = next.reviewItems.findIndex((item) => item.question.id === question.id);
	const item = createReviewItem(question, now);
	if (existingIndex === -1) {
		next.reviewItems.push(item);
	} else {
		const existing = next.reviewItems[existingIndex];
		next.reviewItems[existingIndex] = { ...item, id: existing.id };
	}
	const questionId = question.id;
	next.questionSrs = {
		...next.questionSrs,
		[questionId]: srsStateFor(questionId, 0, now, 'fail')
	};
	return next;
}

export function getReviewItem(data: UserData, reviewItemId: string): ReviewItem | undefined {
	return data.reviewItems.find((item) => item.id === reviewItemId);
}

export function isReviewItemDue(item: ReviewItem, now: string): boolean {
	return Date.parse(item.dueAt) <= Date.parse(now);
}

export function getDueReviewItems(data: UserData, now: string): ReviewItem[] {
	return clone(data.reviewItems)
		.filter((item) => isReviewItemDue(item, now))
		.sort((left, right) => {
			const dueDifference = Date.parse(left.dueAt) - Date.parse(right.dueAt);
			return dueDifference !== 0 ? dueDifference : left.id.localeCompare(right.id);
		});
}

function updateReviewItem(
	data: UserData,
	reviewItemId: string,
	now: string,
	update: (item: ReviewItem) => ReviewItem
): UserData {
	const next = clone(data);
	const index = next.reviewItems.findIndex((item) => item.id === reviewItemId);
	if (index === -1) {
		throw new Error(`Unknown review item: ${reviewItemId}`);
	}
	const current = next.reviewItems[index];
	const updated = update(current);
	next.reviewItems[index] = updated;
	next.questionSrs[updated.question.id] = srsStateFor(
		updated.question.id,
		updated.intervalIndex,
		now,
		updated.lastResult === 'pass' ? 'pass' : 'fail'
	);
	return next;
}

export function passReviewItem(data: UserData, reviewItemId: string, now: string): UserData {
	return updateReviewItem(data, reviewItemId, now, (item) => {
		const intervalIndex = Math.min(item.intervalIndex + 1, REVIEW_INTERVALS_DAYS.length - 1);
		return {
			...item,
			question: clone(item.question),
			intervalIndex,
			dueAt: addDays(now, intervalDaysAt(intervalIndex)),
			lastResult: 'pass'
		};
	});
}

export function failReviewItem(data: UserData, reviewItemId: string, now: string): UserData {
	return updateReviewItem(data, reviewItemId, now, (item) => ({
		...item,
		question: clone(item.question),
		intervalIndex: 0,
		dueAt: addDays(now, intervalDaysAt(0)),
		lastResult: 'fail'
	}));
}

export type ReviewDifficultyOption = QuestionDifficulty | 'all';

export type SelectDueReviewItemsOptions = {
	count?: number;
	difficulty?: ReviewDifficultyOption;
	now?: string;
};

function matchesReviewDifficulty(question: Question, difficulty: ReviewDifficultyOption): boolean {
	return (
		difficulty === 'all' || question.difficulty === undefined || question.difficulty === difficulty
	);
}

/**
 * Selects due Review items for a replay session, filtered by difficulty and
 * capped to the requested length. Due items keep their oldest-due-first order.
 */
export function selectDueReviewItems(
	data: UserData,
	options: SelectDueReviewItemsOptions = {}
): ReviewItem[] {
	const now = options.now ?? new Date().toISOString();
	const difficulty = options.difficulty ?? 'all';
	const due = getDueReviewItems(data, now).filter((item) =>
		matchesReviewDifficulty(item.question, difficulty)
	);
	const count = options.count ?? due.length;
	if (!Number.isInteger(count) || count < 0) {
		throw new Error('Review length must be a non-negative integer');
	}
	if (count > due.length) {
		throw new Error(`Cannot select ${count} Review items: only ${due.length} due`);
	}
	return due.slice(0, count);
}
