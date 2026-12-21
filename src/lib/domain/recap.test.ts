import { describe, expect, it } from 'vitest';
import {
	answerCurrentQuestion,
	contentCatalog,
	createDefaultUserData,
	createInMemoryAdapter,
	createQuizSession,
	createTopicRecapQuestionGenerator,
	generateQuizQuestions,
	getActivity,
	getActivitySeries,
	getCurrentQuizQuestion,
	getProgress,
	getQuestionGenerator,
	getQuizSessionScore,
	getTopicActivities,
	isAnswerCorrect,
	loadUserData,
	quizGeneratorKey,
	recordQuizSession,
	saveUserData,
	validateCatalog,
	type ContentCatalog,
	type QuestionGenerator,
	type QuizActivity
} from './index';

function getRecapQuiz(): QuizActivity {
	const activity = getActivity(contentCatalog, 'quiz-sound-acoustics-recap');
	if (!activity || activity.kind !== 'quiz') throw new Error('expected topic quiz');
	return activity;
}

describe('Sound & acoustics topic quiz', () => {
	it('ships as a recap quiz in Sound & acoustics with a registered generator and no series', () => {
		const recap = getRecapQuiz();
		expect(recap).toMatchObject({
			kind: 'quiz',
			id: 'quiz-sound-acoustics-recap',
			topicId: 'sound-acoustics',
			recap: true,
			requiresNotation: false,
			representations: { default: 'audio', allowed: ['audio'] }
		});
		expect(recap.skill).toBeUndefined();
		expect(recap.level).toBeUndefined();
		expect(getActivitySeries(recap)).toBeUndefined();
		expect(getTopicActivities(contentCatalog, 'sound-acoustics').map((a) => a.id)).toContain(
			'quiz-sound-acoustics-recap'
		);
		expect(getQuestionGenerator(quizGeneratorKey('sound-acoustics', undefined, undefined))).toBe(
			recap.generator
		);
	});

	it('draws deterministic Questions from the quiz Activities of the Topic', () => {
		const recap = getRecapQuiz();
		const compareQuiz = getActivity(contentCatalog, 'quiz-sound-acoustics-compare-1');
		if (!compareQuiz || compareQuiz.kind !== 'quiz') throw new Error('expected compare quiz');

		const questions = generateQuizQuestions(recap, { seed: 42, count: 4 });
		expect(questions).toHaveLength(4);
		expect(generateQuizQuestions(recap, { seed: 42, count: 4 })).toEqual(questions);
		expect(generateQuizQuestions(recap, { seed: 43, count: 4 })).not.toEqual(questions);
		expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);

		const sourceExpectedValues = generateQuizQuestions(compareQuiz, { seed: 42, count: 4 }).map(
			(question) => question.expectedAnswer.value
		);
		expect(sourceExpectedValues.length).toBe(4);
		for (const question of questions) {
			expect(question).toMatchObject({
				topicId: 'sound-acoustics',
				layer: 'psychoacoustic',
				skill: 'compare',
				statement: { representation: 'audio' },
				representations: { default: 'audio', allowed: ['audio'] }
			});
			expect(question.statement.text).toBeTruthy();
			expect(question.expectedAnswer.type).toBe('pitch-comparison');
			expect(['higher', 'lower', 'equal']).toContain(question.expectedAnswer.value);
		}
	});

	it('scores and records a recap session as a quiz activity', () => {
		const recap = getRecapQuiz();
		const session = createQuizSession(recap, { seed: 7, count: 4 });
		expect(session.questions).toHaveLength(4);
		expect(getQuizSessionScore(session)).toEqual({ score: 0, total: 4 });

		let current = session;
		for (let index = 0; index < session.questions.length; index += 1) {
			const question = getCurrentQuizQuestion(current);
			if (!question) throw new Error('expected a current question');
			expect(isAnswerCorrect(question, question.expectedAnswer.value)).toBe(true);
			current = answerCurrentQuestion(current, index < 3 ? question.expectedAnswer.value : 'wrong');
		}
		expect(current.completed).toBe(true);
		expect(getQuizSessionScore(current)).toEqual({ score: 3, total: 4 });
	});
});

describe('topic recap generator selection', () => {
	function sourceQuiz(
		id: string,
		options: { skill: string; expected: string; recap?: boolean; generator?: QuestionGenerator }
	): QuizActivity {
		const generator: QuestionGenerator =
			options.generator ??
			((context) =>
				Array.from({ length: context.count ?? 1 }, (_, index) => ({
					id: `${id}-${context.seed}-${index}`,
					topicId: context.topicId,
					layer: 'physical' as const,
					skill: options.skill,
					statement: { text: `${id} question ${index}` },
					expectedAnswer: { type: 'choice', value: options.expected },
					representations: { default: 'audio' as const, allowed: ['audio' as const] }
				})));
		return {
			kind: 'quiz',
			id,
			topicId: 'recap-topic',
			layer: 'physical',
			skill: options.recap ? undefined : options.skill,
			level: options.recap ? undefined : 1,
			recap: options.recap,
			generator,
			representations: { default: 'audio', allowed: ['audio'] },
			requiresNotation: false
		};
	}

	it('aggregates Questions from multiple quiz Activities and excludes recap quizzes', () => {
		const identify = sourceQuiz('identify', { skill: 'identify', expected: 'a' });
		const construct = sourceQuiz('construct', { skill: 'construct', expected: 'b' });
		const nestedRecap = sourceQuiz('recap-source', {
			skill: 'ignore',
			expected: 'should-not-appear',
			recap: true,
			generator: () => {
				throw new Error('recap generator must not be called');
			}
		});
		const generator = createTopicRecapQuestionGenerator(() => [identify, nestedRecap, construct]);

		const questions = generator({
			topicId: 'recap-topic',
			seed: 5,
			count: 4
		});
		expect(questions).toHaveLength(4);
		const values = questions.map((question) => question.expectedAnswer.value);
		expect(values.filter((value) => value === 'a')).toHaveLength(2);
		expect(values.filter((value) => value === 'b')).toHaveLength(2);
		expect(values).not.toContain('should-not-appear');
		expect(new Set(questions.map((question) => question.id)).size).toBe(4);
		expect(generator({ topicId: 'recap-topic', seed: 5, count: 4 })).toEqual(questions);
		expect(generator({ topicId: 'recap-topic', seed: 6, count: 4 })).not.toEqual(questions);
	});

	it('returns no Questions when the Topic has no regular quiz Activities', () => {
		const recapOnly = sourceQuiz('recap-only', {
			skill: 'ignore',
			expected: 'recap',
			recap: true
		});
		const generator = createTopicRecapQuestionGenerator(() => [recapOnly]);
		expect(generator({ topicId: 'recap-topic', seed: 1, count: 4 })).toEqual([]);
	});
});

describe('topic recap progress and validation', () => {
	it('persists recap attempts, successes and recent sessions across replay and reload', async () => {
		const recapId = 'quiz-sound-acoustics-recap';
		const first = recordQuizSession(contentCatalog, createDefaultUserData(), recapId, {
			score: 3,
			total: 4,
			at: '2026-12-21T10:00:00.000Z'
		});
		expect(getProgress(first, recapId)).toEqual({
			activityId: recapId,
			status: 'done',
			attempts: 4,
			successes: 3,
			lastPracticedAt: '2026-12-21T10:00:00.000Z',
			recentSessions: [{ at: '2026-12-21T10:00:00.000Z', score: 3, total: 4 }]
		});

		const replay = recordQuizSession(contentCatalog, first, recapId, {
			score: 4,
			total: 4,
			at: '2026-12-22T10:00:00.000Z'
		});
		expect(getProgress(replay, recapId)).toMatchObject({
			status: 'done',
			attempts: 8,
			successes: 7,
			lastPracticedAt: '2026-12-22T10:00:00.000Z'
		});
		expect(getProgress(replay, recapId)?.recentSessions).toHaveLength(2);

		const adapter = createInMemoryAdapter();
		await saveUserData(adapter, replay);
		const loaded = await loadUserData(adapter);
		expect(loaded).toEqual(replay);
		expect(getProgress(loaded, recapId)?.successes).toBe(7);
	});

	it('keeps a recap quiz without skill or level valid next to a regular quiz', () => {
		const baseQuiz = (overrides: Partial<QuizActivity>): QuizActivity => ({
			kind: 'quiz',
			id: 'regular',
			topicId: 'recap-topic',
			layer: 'physical',
			skill: 'identify',
			level: 1,
			generator: () => [],
			representations: { default: 'audio', allowed: ['audio'] },
			requiresNotation: false,
			...overrides
		});
		const catalog: ContentCatalog = {
			topics: [{ id: 'recap-topic', title: 'Recap topic', layers: [] }],
			activities: [
				baseQuiz({ id: 'regular' }),
				baseQuiz({ id: 'recap', recap: true, skill: undefined, level: undefined })
			]
		};
		expect(validateCatalog(catalog)).toEqual([]);
	});

	it('rejects a recap quiz that declares a skill or a level', () => {
		const baseQuiz = (overrides: Partial<QuizActivity>): QuizActivity => ({
			kind: 'quiz',
			id: 'regular',
			topicId: 'recap-topic',
			layer: 'physical',
			skill: 'identify',
			level: 1,
			generator: () => [],
			representations: { default: 'audio', allowed: ['audio'] },
			requiresNotation: false,
			...overrides
		});
		const catalog: ContentCatalog = {
			topics: [{ id: 'recap-topic', title: 'Recap topic', layers: [] }],
			activities: [
				baseQuiz({ id: 'recap-with-skill', recap: true, level: undefined }),
				baseQuiz({ id: 'recap-with-level', recap: true, skill: undefined })
			]
		};
		const issues = validateCatalog(catalog).filter((issue) => issue.code === 'invalid-recap-quiz');
		expect(issues).toHaveLength(2);
	});
});
