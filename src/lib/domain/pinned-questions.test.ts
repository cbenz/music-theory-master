import { describe, expect, it } from 'vitest';
import {
	contentCatalogV2,
	createDefaultUserData,
	createInMemoryAdapter,
	getPinnedQuestion,
	getV2Topic,
	listPinnedQuestions,
	loadUserData,
	pinQuestion,
	replayPinnedQuestion,
	saveUserData,
	unpinQuestion,
	type UserData,
	type V2Question
} from './index';

function question(id: string, topicId = 'frequency'): V2Question {
	return {
		id,
		topicId,
		layer: 'psychoacoustic',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: `Prompt ${id}` },
		expectedAnswer: { type: 'choice', value: 'higher' },
		representations: ['audio'],
		parameters: {
			kind: 'choice',
			options: [
				{ id: 'higher', text: 'Higher' },
				{ id: 'lower', text: 'Lower' }
			]
		}
	};
}

function shippedQuestion(): V2Question {
	const topic = getV2Topic(contentCatalogV2, 'frequency');
	const found = topic?.activity.pool.questions.find(
		(candidate) => candidate.expectedAnswer.type === 'choice'
	);
	if (!found) throw new Error('expected shipped choice question');
	return found;
}

describe('pinned questions', () => {
	it('pins a question as a snapshot without mutating the previous document', () => {
		const before = createDefaultUserData();
		const source = question('q1');
		const after = pinQuestion(before, source, '2026-12-21T10:00:00.000Z');

		expect(after).not.toBe(before);
		expect(before.pinnedQuestions).toEqual([]);
		expect(listPinnedQuestions(after)).toEqual([
			{
				id: source.id,
				question: source,
				pinnedAt: '2026-12-21T10:00:00.000Z'
			}
		]);
	});

	it('keeps the pinned snapshot frozen from later mutations of the source question', () => {
		const source = question('q2');
		const pinned = pinQuestion(createDefaultUserData(), source, '2026-12-21T10:00:00.000Z');
		const snapshot = getPinnedQuestion(pinned, source.id)?.question;
		if (!snapshot) throw new Error('expected pinned question');
		const originalText = snapshot.statement.text;
		const originalAnswer = snapshot.expectedAnswer.value;

		(source.statement as { text?: string }).text = 'mutated';
		(source.expectedAnswer as { value: unknown }).value = 'mutated';

		expect(snapshot.statement.text).toBe(originalText);
		expect(snapshot.expectedAnswer.value).toEqual(originalAnswer);
		expect(listPinnedQuestions(pinned)[0].question).toEqual(snapshot);
	});

	it('deduplicates a question pinned twice by updating its snapshot and timestamp', () => {
		const first = question('q3');
		const firstPinned = pinQuestion(createDefaultUserData(), first, '2026-12-21T10:00:00.000Z');
		const refreshed = { ...question('q3'), statement: { text: 'Refreshed wording' } };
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
		const first = shippedQuestion();
		const second = question('q-other');
		const withFirst = pinQuestion(data, first, '2026-12-21T10:00:00.000Z');
		const withSecond = pinQuestion(withFirst, second, '2026-12-21T10:01:00.000Z');

		expect(listPinnedQuestions(withSecond).map((item) => item.id)).toEqual([first.id, second.id]);
	});

	it('unpins a pinned question immutably and rejects unknown ids', () => {
		const source = question('q4');
		const pinned = pinQuestion(createDefaultUserData(), source, '2026-12-21T10:00:00.000Z');
		const unpinned = unpinQuestion(pinned, source.id);

		expect(listPinnedQuestions(unpinned)).toEqual([]);
		expect(listPinnedQuestions(pinned)).toHaveLength(1);
		expect(() => unpinQuestion(unpinned, source.id)).toThrow(/unknown pinned question/i);
	});

	it('round-trips pinned snapshots through persistence', async () => {
		const adapter = createInMemoryAdapter();
		const source = question('q5');
		const data = pinQuestion(createDefaultUserData('fr'), source, '2026-12-21T10:00:00.000Z');

		await saveUserData(adapter, data);
		const loaded = await loadUserData(adapter);

		expect(loaded).toEqual(data);
		expect(listPinnedQuestions(loaded)).toEqual([
			{ id: source.id, question: source, pinnedAt: '2026-12-21T10:00:00.000Z' }
		]);
	});

	it('replays a pinned question unscored without touching review or progress', () => {
		const source = shippedQuestion();
		const withHistory: UserData = {
			...createDefaultUserData(),
			topicProgress: {
				frequency: {
					topicId: 'frequency',
					status: 'done',
					tutorial: { status: 'done', steps: {}, completedAtLeastOnce: true },
					quiz: {
						status: 'done',
						attempts: 4,
						successes: 2,
						recentSessions: [{ at: '2026-12-20T10:00:00.000Z', score: 2, total: 4 }],
						completedAtLeastOnce: true
					}
				}
			},
			reviewItems: [
				{
					id: 'review-1',
					question: question('review-q'),
					intervalIndex: 0,
					dueAt: '2026-12-21T10:00:00.000Z'
				}
			]
		};
		const pinned = pinQuestion(withHistory, source, '2026-12-21T10:00:00.000Z');

		const correct = replayPinnedQuestion(pinned, source.id, source.expectedAnswer.value);
		const wrong = replayPinnedQuestion(pinned, source.id, '__wrong__');

		expect(correct.correct).toBe(true);
		expect(wrong.correct).toBe(false);
		expect(wrong.expectedAnswer).toEqual(source.expectedAnswer);
		expect(correct.data).toBe(pinned);
		expect(wrong.data).toBe(pinned);
		expect(wrong.data.reviewItems).toEqual(withHistory.reviewItems);
		expect(wrong.data.topicProgress).toEqual(withHistory.topicProgress);
	});

	it('rejects replaying an unknown pinned question', () => {
		const data = createDefaultUserData();
		expect(() => replayPinnedQuestion(data, 'missing', 'equal')).toThrow(
			/unknown pinned question/i
		);
	});
});
