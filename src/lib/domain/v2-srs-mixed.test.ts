import { describe, expect, it } from 'vitest';
import {
	contentCatalogV2,
	createDefaultUserData,
	createV2MixedQuizSession,
	createV2TopicQuizSession,
	getQuestionSrs,
	getV2MixedQuizQuestions,
	getV2MixedQuizTopics,
	getV2Topic,
	goToNextV2Question,
	isV2MixedQuizAvailable,
	orderV2QuestionsBySrs,
	passReviewItem,
	recordV2MixedQuizSession,
	recordV2QuizResult,
	submitV2QuizAnswer,
	type MixedActivity,
	type UserData,
	type V2ContentCatalog,
	type V2Question,
	type V2Topic
} from './index';
import { v2PilotCatalog } from './v2-pilot-catalog';

function asTutorialDone(data: UserData, topicIds: string[]): UserData {
	const topicProgress = { ...data.topicProgress };
	for (const topicId of topicIds) {
		const existing = topicProgress[topicId];
		topicProgress[topicId] = {
			topicId,
			...(existing?.status ? { status: existing.status } : {}),
			tutorial: {
				status: 'done',
				steps: {},
				completedAtLeastOnce: true
			},
			quiz: existing?.quiz ?? {
				status: 'not-started',
				attempts: 0,
				successes: 0,
				recentSessions: [],
				completedAtLeastOnce: false
			}
		};
	}
	return { ...data, topicProgress };
}

function pilotQuestion(id: string): V2Question {
	const found = v2PilotCatalog.topics
		.flatMap((topic) => topic.activity.pool.questions)
		.find((question) => question.id === id);
	if (!found) throw new Error(`missing pilot question ${id}`);
	return found;
}

function miniQuestion(id: string, topicId = 'note-names'): V2Question {
	return {
		id,
		topicId,
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: id },
		expectedAnswer: { type: 'choice', value: 'yes' },
		representations: ['audio'],
		parameters: {
			kind: 'choice',
			options: [
				{ id: 'yes', text: 'Yes' },
				{ id: 'no', text: 'No' }
			]
		}
	};
}

function correctAnswer(question: V2Question): unknown {
	const expected = question.expectedAnswer;
	if (expected.type === 'chord') {
		const value = expected.value as { root: string; quality: string };
		const rootMatch = /^([A-G])(b|#)?$/.exec(value.root);
		const accidentals: Record<string, number> = { b: -1, '#': 1 };
		return {
			root: {
				name: rootMatch?.[1] ?? 'C',
				accidental: accidentals[rootMatch?.[2] ?? ''] ?? 0
			},
			quality: value.quality
		};
	}
	if (expected.type === 'note') return expected.value;
	return expected.value;
}

function answerSession(
	session: ReturnType<typeof createV2MixedQuizSession>,
	wrongIds: Set<string> = new Set()
) {
	let current = session;
	for (const question of session.questions) {
		const answer =
			wrongIds.has(question.id) && question.expectedAnswer.type === 'choice'
				? 'wrong'
				: wrongIds.has(question.id)
					? { name: 'C', accidental: 0 }
					: correctAnswer(question);
		current = submitV2QuizAnswer(current, answer, question.id);
		if (current.states[question.id]?.evaluation.correct !== true) {
			current = submitV2QuizAnswer(current, correctAnswer(question), question.id);
		}
		current = goToNextV2Question(current);
	}
	return current;
}

describe('shared per-question SRS across quiz entry points', () => {
	const t0 = '2026-12-21T10:00:00.000Z';
	const t1 = '2026-12-22T10:00:00.000Z';
	const t2 = '2026-12-25T10:00:00.000Z';
	const t3 = '2026-12-26T10:00:00.000Z';

	it('updates the same SRS schedule and Review item snapshot when answered in a quiz and a due review', () => {
		const question = pilotQuestion('v2-note-e4');
		let data = recordV2QuizResult(v2PilotCatalog, createDefaultUserData('en'), 'note-names', {
			at: t0,
			questionResults: [{ question, correct: false }]
		});
		expect(data.reviewItems).toHaveLength(1);
		expect(getQuestionSrs(data, question.id)).toMatchObject({
			intervalIndex: 0,
			dueAt: t1,
			lastResult: 'fail'
		});

		const reviewId = data.reviewItems[0]?.id ?? '';
		data = passReviewItem(data, reviewId, t1);
		expect(getQuestionSrs(data, question.id)).toMatchObject({
			intervalIndex: 1,
			dueAt: t2,
			lastResult: 'pass'
		});
		expect(data.reviewItems[0]).toMatchObject({
			intervalIndex: 1,
			dueAt: t2,
			lastResult: 'pass'
		});

		// Answering the same Question correctly in a per-Topic Quiz advances both
		// the shared schedule and the existing Review item snapshot.
		data = recordV2QuizResult(v2PilotCatalog, data, 'note-names', {
			at: t2,
			questionResults: [{ question, correct: true }]
		});
		expect(getQuestionSrs(data, question.id)).toMatchObject({
			intervalIndex: 2,
			lastResult: 'pass'
		});
		expect(data.reviewItems).toHaveLength(1);
		expect(data.reviewItems[0]).toMatchObject({
			intervalIndex: 2,
			lastResult: 'pass',
			dueAt: getQuestionSrs(data, question.id)?.dueAt
		});
	});

	it('resets the shared schedule and Review item snapshot when missed in a Mixed quiz', () => {
		const question = pilotQuestion('v2-note-e4');
		let data = recordV2QuizResult(v2PilotCatalog, createDefaultUserData('en'), 'note-names', {
			at: t0,
			questionResults: [{ question, correct: true }]
		});
		data = recordV2QuizResult(v2PilotCatalog, data, 'note-names', {
			at: t1,
			questionResults: [{ question, correct: true }]
		});
		expect(getQuestionSrs(data, question.id)?.intervalIndex).toBe(1);

		const done = asTutorialDone(data, ['note-names']);
		let session = createV2MixedQuizSession(v2PilotCatalog, done, { seed: 1, now: t2 });
		session = answerSession(session, new Set([question.id]));
		expect(session.completed).toBe(true);

		const next = recordV2MixedQuizSession(v2PilotCatalog, done, session, t3);
		expect(getQuestionSrs(next, question.id)).toMatchObject({
			intervalIndex: 0,
			lastResult: 'fail'
		});
		const item = next.reviewItems.find((candidate) => candidate.question.id === question.id);
		expect(item).toMatchObject({
			intervalIndex: 0,
			lastResult: 'fail',
			dueAt: getQuestionSrs(next, question.id)?.dueAt
		});
	});

	it('records a Mixed quiz without changing per-Topic quiz scores or session history', () => {
		const data = asTutorialDone(createDefaultUserData('en'), ['note-names']);
		let session = createV2MixedQuizSession(v2PilotCatalog, data, { seed: 1, now: t0 });
		session = answerSession(session);
		const next = recordV2MixedQuizSession(v2PilotCatalog, data, session, t1);
		expect(next.topicProgress['note-names']?.quiz.attempts).toBe(0);
		expect(next.topicProgress['note-names']?.quiz.recentSessions).toEqual([]);
		for (const question of session.questions) {
			expect(getQuestionSrs(next, question.id)?.lastResult).toBe('pass');
		}
	});

	it('rejects recording an incomplete Mixed quiz session', () => {
		const data = asTutorialDone(createDefaultUserData('en'), ['note-names']);
		const session = createV2MixedQuizSession(v2PilotCatalog, data, { seed: 1, now: t0 });
		expect(() => recordV2MixedQuizSession(v2PilotCatalog, data, session, t1)).toThrow(
			/not completed/i
		);
	});
});

describe('per-Topic Quiz SRS prioritisation', () => {
	it('draws due and fragile Questions before new and healthy ones', () => {
		const questions = [
			miniQuestion('q-healthy'),
			miniQuestion('q-new-1'),
			miniQuestion('q-fragile'),
			miniQuestion('q-due'),
			miniQuestion('q-new-2')
		];
		const data: UserData = {
			...createDefaultUserData('en'),
			questionSrs: {
				'q-healthy': {
					questionId: 'q-healthy',
					intervalIndex: 2,
					dueAt: '2027-01-10T10:00:00.000Z',
					lastResult: 'pass'
				},
				'q-fragile': {
					questionId: 'q-fragile',
					intervalIndex: 0,
					dueAt: '2027-01-10T10:00:00.000Z',
					lastResult: 'fail'
				},
				'q-due': {
					questionId: 'q-due',
					intervalIndex: 1,
					dueAt: '2026-12-20T10:00:00.000Z',
					lastResult: 'pass'
				}
			}
		};
		const ordered = orderV2QuestionsBySrs(questions, data, '2026-12-22T10:00:00.000Z');
		expect(ordered.map((question) => question.id)).toEqual([
			'q-due',
			'q-fragile',
			'q-new-1',
			'q-new-2',
			'q-healthy'
		]);

		const topic: V2Topic = {
			id: 'note-names',
			title: 'Note names',
			activity: { ...activityWith(questions), topicId: 'note-names' }
		};
		const session = createV2TopicQuizSession(topic, data, {
			seed: 1,
			now: '2026-12-22T10:00:00.000Z'
		});
		expect(session.questions.map((question) => question.id)).toEqual(
			ordered.map((question) => question.id)
		);
	});
});

function activityWith(questions: V2Question[]): MixedActivity {
	return {
		id: 'activity-test',
		topicId: 'note-names',
		layer: 'cultural',
		requiresNotation: false,
		tutorial: { steps: [] },
		pool: { questions }
	};
}

describe('Mixed quiz composition and order', () => {
	it('is unavailable until at least one Topic Tutorial is done, then composes only done-Tutorial Topics', () => {
		const initial = createDefaultUserData('en');
		expect(isV2MixedQuizAvailable(contentCatalogV2, initial)).toBe(false);
		expect(getV2MixedQuizTopics(contentCatalogV2, initial)).toEqual([]);
		expect(
			createV2MixedQuizSession(contentCatalogV2, initial, { seed: 1, count: 5 }).questions
		).toEqual([]);

		const data = asTutorialDone(initial, ['note-names', 'frequency']);
		const topics = getV2MixedQuizTopics(contentCatalogV2, data);
		expect(topics.map((topic) => topic.id)).toEqual(['note-names', 'frequency']);
		expect(isV2MixedQuizAvailable(contentCatalogV2, data)).toBe(true);

		const questions = getV2MixedQuizQuestions(contentCatalogV2, data, '2026-12-22T10:00:00.000Z');
		expect(questions.length).toBeGreaterThan(0);
		for (const question of questions) {
			expect(['note-names', 'frequency']).toContain(question.topicId);
		}
		expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);
		// Questions of a Topic whose Tutorial is not done never appear.
		const intervalsQuestion = getV2Topic(contentCatalogV2, 'intervals')?.activity.pool.questions[0];
		expect(intervalsQuestion).toBeDefined();
		expect(questions.some((question) => question.id === intervalsQuestion?.id)).toBe(false);
	});

	it('orders a Mixed quiz by shared SRS state and respects the requested count', () => {
		const data = asTutorialDone(createDefaultUserData('en'), ['note-names', 'frequency']);
		const questions = getV2MixedQuizQuestions(contentCatalogV2, data, '2026-12-22T10:00:00.000Z');
		const due = questions.find((question) => question.topicId === 'frequency');
		const fragile = questions.find((question) => question.topicId === 'note-names');
		if (!due || !fragile) throw new Error('expected questions');
		const seeded: UserData = {
			...data,
			questionSrs: {
				[due.id]: {
					questionId: due.id,
					intervalIndex: 1,
					dueAt: '2026-12-20T10:00:00.000Z',
					lastResult: 'pass'
				},
				[fragile.id]: {
					questionId: fragile.id,
					intervalIndex: 0,
					dueAt: '2027-01-10T10:00:00.000Z',
					lastResult: 'fail'
				}
			}
		};
		const ordered = getV2MixedQuizQuestions(contentCatalogV2, seeded, '2026-12-22T10:00:00.000Z');
		expect(ordered[0]?.id).toBe(due.id);
		expect(ordered[1]?.id).toBe(fragile.id);

		const session = createV2MixedQuizSession(contentCatalogV2, seeded, {
			seed: 7,
			count: 3,
			now: '2026-12-22T10:00:00.000Z'
		});
		expect(session.scope).toBe('mixed');
		expect(session.completed).toBe(false);
		expect(session.questions.map((question) => question.id)).toEqual(
			ordered.slice(0, 3).map((question) => question.id)
		);
	});

	it('excludes virtual representation collections from the Mixed quiz', () => {
		const virtualTopic: V2Topic = {
			id: 'virtual-keyboard',
			parentId: 'representations',
			title: 'Piano keyboard',
			activity: {
				id: 'activity-virtual-keyboard',
				topicId: 'virtual-keyboard',
				layer: 'cultural',
				requiresNotation: false,
				tutorial: { steps: [] },
				pool: { questions: [miniQuestion('virtual-q', 'virtual-keyboard')] }
			}
		};
		const catalog: V2ContentCatalog = {
			sections: [...contentCatalogV2.sections, { id: 'representations', title: 'Representations' }],
			topics: [...contentCatalogV2.topics, virtualTopic]
		};
		const data = asTutorialDone(createDefaultUserData('en'), ['note-names', 'virtual-keyboard']);
		const topics = getV2MixedQuizTopics(catalog, data);
		expect(topics.map((topic) => topic.id)).toEqual(['note-names']);
		expect(
			getV2MixedQuizQuestions(catalog, data, '2026-12-22T10:00:00.000Z').some(
				(question) => question.topicId === 'virtual-keyboard'
			)
		).toBe(false);
	});
});
