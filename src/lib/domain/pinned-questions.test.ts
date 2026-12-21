import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	createDefaultUserData,
	createInMemoryAdapter,
	generateQuizQuestions,
	getActivity,
	getProgress,
	getPinnedQuestion,
	listPinnedQuestions,
	loadUserData,
	pinQuestion,
	replayPinnedQuestion,
	saveUserData,
	unpinQuestion,
	type Question,
	type QuizActivity,
	type UserData
} from './index';

function getCompareQuestion(seed = 42, index = 0): Question {
	const activity = getActivity(contentCatalog, 'quiz-sound-acoustics-compare-1');
	if (!activity || activity.kind !== 'quiz') throw new Error('expected compare quiz');
	const quiz: QuizActivity = activity;
	const question = generateQuizQuestions(quiz, { seed })[index];
	if (!question) throw new Error('expected question');
	return question;
}

describe('pinned questions', () => {
	it('pins a question as a snapshot without mutating the previous document', () => {
		const before = createDefaultUserData();
		const question = getCompareQuestion();
		const after = pinQuestion(before, question, '2026-12-21T10:00:00.000Z');

		expect(after).not.toBe(before);
		expect(before.pinnedQuestions).toEqual([]);
		expect(listPinnedQuestions(after)).toEqual([
			{
				id: question.id,
				question,
				pinnedAt: '2026-12-21T10:00:00.000Z'
			}
		]);
	});

	it('keeps the pinned snapshot frozen from later mutations of the source question', () => {
		const question = getCompareQuestion();
		const pinned = pinQuestion(createDefaultUserData(), question, '2026-12-21T10:00:00.000Z');
		const snapshot = getPinnedQuestion(pinned, question.id)?.question;
		if (!snapshot) throw new Error('expected pinned question');
		const originalText = snapshot.statement.text;
		const originalAnswer = snapshot.expectedAnswer.value;

		(question.statement as { text?: string }).text = 'mutated';
		(question.expectedAnswer as { value: unknown }).value = 'mutated';

		expect(snapshot.statement.text).toBe(originalText);
		expect(snapshot.expectedAnswer.value).toEqual(originalAnswer);
		expect(listPinnedQuestions(pinned)[0].question).toEqual(snapshot);
	});

	it('deduplicates a question pinned twice by updating its snapshot and timestamp', () => {
		const first = getCompareQuestion(42, 0);
		const firstPinned = pinQuestion(createDefaultUserData(), first, '2026-12-21T10:00:00.000Z');

		const refreshed = getCompareQuestion(42, 0);
		refreshed.statement = { ...refreshed.statement, text: 'Refreshed wording' };
		const twice = pinQuestion(firstPinned, refreshed, '2026-12-22T11:00:00.000Z');

		const pinned = listPinnedQuestions(twice);
		expect(pinned).toHaveLength(1);
		expect(pinned[0]).toMatchObject({
			id: refreshed.id,
			pinnedAt: '2026-12-22T11:00:00.000Z',
			question: { statement: { text: 'Refreshed wording' } }
		});
		expect(firstPinned.pinnedQuestions[0].question.statement.text).not.toBe('Refreshed wording');
	});

	it('pins several distinct questions and lists them newest last', () => {
		const data = createDefaultUserData();
		const first = getCompareQuestion(42, 0);
		const second = getCompareQuestion(42, 1);
		const withFirst = pinQuestion(data, first, '2026-12-21T10:00:00.000Z');
		const withSecond = pinQuestion(withFirst, second, '2026-12-21T10:01:00.000Z');

		expect(listPinnedQuestions(withSecond).map((item) => item.id)).toEqual([first.id, second.id]);
	});

	it('unpins a pinned question immutably and rejects unknown ids', () => {
		const question = getCompareQuestion();
		const pinned = pinQuestion(createDefaultUserData(), question, '2026-12-21T10:00:00.000Z');
		const unpinned = unpinQuestion(pinned, question.id);

		expect(listPinnedQuestions(unpinned)).toEqual([]);
		expect(listPinnedQuestions(pinned)).toHaveLength(1);
		expect(() => unpinQuestion(unpinned, question.id)).toThrow(/unknown pinned question/i);
	});

	it('round-trips pinned snapshots through persistence', async () => {
		const adapter = createInMemoryAdapter();
		const question = getCompareQuestion(7, 2);
		const data = pinQuestion(createDefaultUserData('fr'), question, '2026-12-21T10:00:00.000Z');

		await saveUserData(adapter, data);
		const loaded = await loadUserData(adapter);

		expect(loaded).toEqual(data);
		expect(listPinnedQuestions(loaded)).toEqual([
			{ id: question.id, question, pinnedAt: '2026-12-21T10:00:00.000Z' }
		]);
	});

	it('replays a pinned question unscored: no Review items and no quiz progress changes', () => {
		const question = getCompareQuestion();
		const withHistory: UserData = {
			...createDefaultUserData(),
			progress: {
				'quiz-sound-acoustics-compare-1': {
					activityId: 'quiz-sound-acoustics-compare-1',
					status: 'done',
					attempts: 4,
					successes: 2,
					lastPracticedAt: '2026-12-20T10:00:00.000Z',
					recentSessions: [{ at: '2026-12-20T10:00:00.000Z', score: 2, total: 4 }]
				}
			},
			reviewItems: [
				{
					id: 'review-1',
					question: getCompareQuestion(99, 0),
					intervalIndex: 0,
					dueAt: '2026-12-21T10:00:00.000Z'
				}
			]
		};
		const pinned = pinQuestion(withHistory, question, '2026-12-21T10:00:00.000Z');

		const correct = replayPinnedQuestion(pinned, question.id, question.expectedAnswer.value);
		const wrong = replayPinnedQuestion(pinned, question.id, 'wrong-answer');

		expect(correct.correct).toBe(true);
		expect(wrong.correct).toBe(false);
		expect(wrong.expectedAnswer).toEqual(question.expectedAnswer);
		expect(correct.data).toBe(pinned);
		expect(wrong.data).toBe(pinned);
		expect(wrong.data.reviewItems).toEqual(withHistory.reviewItems);
		expect(wrong.data.progress).toEqual(withHistory.progress);
		expect(getProgress(wrong.data, 'quiz-sound-acoustics-compare-1')?.recentSessions).toHaveLength(
			1
		);
	});

	it('pinning itself leaves quiz progress and review items untouched', () => {
		const question = getCompareQuestion();
		const before: UserData = {
			...createDefaultUserData(),
			reviewItems: []
		};
		const after = pinQuestion(before, question, '2026-12-21T10:00:00.000Z');
		expect(after.progress).toEqual({});
		expect(after.reviewItems).toEqual([]);
	});

	it('rejects replaying an unknown pinned question', () => {
		const data = createDefaultUserData();
		expect(() => replayPinnedQuestion(data, 'missing', 'equal')).toThrow(
			/unknown pinned question/i
		);
	});
});
