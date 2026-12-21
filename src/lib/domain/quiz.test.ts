import { describe, expect, it } from 'vitest';
import {
	answerCurrentQuestion,
	contentCatalog,
	createDefaultUserData,
	createInMemoryAdapter,
	createQuizSession,
	createSeededRandom,
	DEFAULT_QUIZ_QUESTION_COUNT,
	generateQuizQuestions,
	getActivity,
	getActivitySeries,
	getCurrentQuizQuestion,
	getProgress,
	getQuestionGenerator,
	getQuizSessionScore,
	isAnswerCorrect,
	loadUserData,
	quizGeneratorKey,
	recordQuizSession,
	registerQuestionGenerator,
	saveUserData,
	seriesKey,
	validateCatalog,
	type ContentCatalog,
	type Question,
	type QuizActivity
} from './index';

type ComparePayload = {
	kind: 'compare-pitch';
	firstFrequencyHz: number;
	secondFrequencyHz: number;
};

function payloadOf(question: Question): ComparePayload {
	return question.statement.payload as ComparePayload;
}

function expectedRelation(question: Question): 'higher' | 'lower' | 'equal' {
	const { firstFrequencyHz, secondFrequencyHz } = payloadOf(question);
	if (secondFrequencyHz > firstFrequencyHz) return 'higher';
	if (secondFrequencyHz < firstFrequencyHz) return 'lower';
	return 'equal';
}

function getCompareQuiz(): QuizActivity {
	const activity = getActivity(contentCatalog, 'quiz-sound-acoustics-compare-1');
	if (!activity || activity.kind !== 'quiz') throw new Error('expected compare quiz');
	return activity;
}

describe('question generator registry', () => {
	it('registers the Sound & acoustics compare level 1 generator', () => {
		const key = quizGeneratorKey('sound-acoustics', 'compare', 1);
		const generator = getQuestionGenerator(key);
		expect(typeof generator).toBe('function');
		const quiz = getCompareQuiz();
		expect(quiz.generator).toBe(generator);
	});

	it('lets later quizzes register their own generator', () => {
		const key = 'test:identify:1';
		const generator = () => [
			{
				id: 'q',
				topicId: 'notes-notation',
				layer: 'cultural' as const,
				skill: 'identify',
				statement: { text: 'Name the note' },
				expectedAnswer: { type: 'note-name', value: 'C' },
				representations: { default: 'keyboard' as const, allowed: ['keyboard' as const] }
			}
		];
		registerQuestionGenerator(key, generator);
		expect(getQuestionGenerator(key)).toBe(generator);
		expect(() => getQuestionGenerator('missing:generator:1')).toThrow(
			/unknown question generator/i
		);
	});

	it('produces a deterministic pseudo-random sequence from a seed', () => {
		const a = createSeededRandom(1234);
		const b = createSeededRandom(1234);
		const c = createSeededRandom(4321);
		const sequenceA = [a(), a(), a()];
		const sequenceB = [b(), b(), b()];
		const sequenceC = [c(), c(), c()];
		expect(sequenceA).toEqual(sequenceB);
		expect(sequenceA).not.toEqual(sequenceC);
		expect(sequenceA.every((value) => value >= 0 && value < 1)).toBe(true);
	});
});

describe('Sound & acoustics compare level 1 quiz', () => {
	it('ships as a compare level 1 quiz in the Sound & acoustics topic', () => {
		const quiz = getCompareQuiz();
		expect(quiz).toMatchObject({
			kind: 'quiz',
			id: 'quiz-sound-acoustics-compare-1',
			topicId: 'sound-acoustics',
			skill: 'compare',
			level: 1,
			requiresNotation: false,
			representations: { default: 'audio', allowed: ['audio'] }
		});
		expect(getActivitySeries(quiz)).toEqual({
			topicId: 'sound-acoustics',
			kind: 'quiz',
			skill: 'compare'
		});
		expect(seriesKey(quiz)).toBe('quiz:sound-acoustics:compare');
	});

	it('generates reproducible Questions with statement, expected answer, layer, skill and representations', () => {
		const quiz = getCompareQuiz();
		const questions = generateQuizQuestions(quiz, { seed: 42 });
		expect(questions).toHaveLength(DEFAULT_QUIZ_QUESTION_COUNT);
		expect(generateQuizQuestions(quiz, { seed: 42 })).toEqual(questions);
		expect(generateQuizQuestions(quiz, { seed: 43 })).not.toEqual(questions);
		expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);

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
			const payload = payloadOf(question);
			expect(payload.kind).toBe('compare-pitch');
			expect(payload.firstFrequencyHz).toBeGreaterThan(0);
			expect(payload.secondFrequencyHz).toBeGreaterThan(0);
			expect(question.expectedAnswer.value).toBe(expectedRelation(question));
			if (question.expectedAnswer.value === 'equal') {
				expect(payload.secondFrequencyHz).toBe(payload.firstFrequencyHz);
			} else if (question.expectedAnswer.value === 'higher') {
				expect(payload.secondFrequencyHz).toBeGreaterThan(payload.firstFrequencyHz);
			} else {
				expect(payload.secondFrequencyHz).toBeLessThan(payload.firstFrequencyHz);
			}
		}
	});

	it('respects a requested question count and includes a mix of relations across seeds', () => {
		const quiz = getCompareQuiz();
		expect(generateQuizQuestions(quiz, { seed: 7, count: 2 })).toHaveLength(2);
		const relations = new Set(
			[1, 2, 3, 4, 5, 6, 7, 8].flatMap((seed) =>
				generateQuizQuestions(quiz, { seed, count: 8 }).map(
					(question) => question.expectedAnswer.value
				)
			)
		);
		expect(relations).toEqual(new Set(['higher', 'lower', 'equal']));
	});
});

describe('quiz session scoring', () => {
	it('checks answers against the expected answer and scores the session', () => {
		const quiz = getCompareQuiz();
		const session = createQuizSession(quiz, { seed: 11, count: 4 });
		expect(session.completed).toBe(false);
		expect(getCurrentQuizQuestion(session)?.id).toBe(session.questions[0].id);

		let current = session;
		const expectedAnswers: unknown[] = [];
		for (let index = 0; index < session.questions.length; index += 1) {
			const question = getCurrentQuizQuestion(current);
			if (!question) throw new Error('expected a current question');
			expect(isAnswerCorrect(question, question.expectedAnswer.value)).toBe(true);
			expect(isAnswerCorrect(question, 'not-the-answer')).toBe(false);
			const answer = index % 2 === 0 ? question.expectedAnswer.value : 'wrong';
			expectedAnswers.push(question.expectedAnswer.value);
			current = answerCurrentQuestion(current, answer);
		}

		expect(current.completed).toBe(true);
		expect(getCurrentQuizQuestion(current)).toBeUndefined();
		expect(current.answers).toHaveLength(4);
		expect(current.answers.map((answer) => answer.correct)).toEqual([true, false, true, false]);
		expect(getQuizSessionScore(current)).toEqual({ score: 2, total: 4 });
		expect(() => answerCurrentQuestion(current, 'higher')).toThrow(/completed/i);
	});

	it('is reproducible for the same seed and varies for another seed', () => {
		const quiz = getCompareQuiz();
		const first = createQuizSession(quiz, { seed: 99 });
		const same = createQuizSession(quiz, { seed: 99 });
		const other = createQuizSession(quiz, { seed: 100 });
		expect(first).toEqual(same);
		expect(first.questions).not.toEqual(other.questions);
	});
});

describe('quiz progress', () => {
	it('records attempts, successes, last practice date and recent sessions', () => {
		const before = createDefaultUserData();
		const first = recordQuizSession(contentCatalog, before, 'quiz-sound-acoustics-compare-1', {
			score: 3,
			total: 4,
			at: '2026-12-21T10:00:00.000Z'
		});

		expect(before.progress).toEqual({});
		expect(getProgress(first, 'quiz-sound-acoustics-compare-1')).toEqual({
			activityId: 'quiz-sound-acoustics-compare-1',
			status: 'done',
			attempts: 4,
			successes: 3,
			lastPracticedAt: '2026-12-21T10:00:00.000Z',
			recentSessions: [{ at: '2026-12-21T10:00:00.000Z', score: 3, total: 4 }]
		});

		const second = recordQuizSession(contentCatalog, first, 'quiz-sound-acoustics-compare-1', {
			score: 4,
			total: 4,
			at: '2026-12-22T11:30:00.000Z'
		});
		expect(getProgress(second, 'quiz-sound-acoustics-compare-1')).toMatchObject({
			status: 'done',
			attempts: 8,
			successes: 7,
			lastPracticedAt: '2026-12-22T11:30:00.000Z',
			recentSessions: [
				{ at: '2026-12-21T10:00:00.000Z', score: 3, total: 4 },
				{ at: '2026-12-22T11:30:00.000Z', score: 4, total: 4 }
			]
		});
		expect(getProgress(first, 'quiz-sound-acoustics-compare-1')?.attempts).toBe(4);
	});

	it('survives a save and reload through the persistence port', async () => {
		const adapter = createInMemoryAdapter();
		const data = recordQuizSession(
			contentCatalog,
			createDefaultUserData('fr'),
			'quiz-sound-acoustics-compare-1',
			{
				score: 2,
				total: 4,
				at: '2026-12-21T10:00:00.000Z'
			}
		);
		await saveUserData(adapter, data);
		const loaded = await loadUserData(adapter);
		expect(loaded).toEqual(data);
		expect(getProgress(loaded, 'quiz-sound-acoustics-compare-1')?.recentSessions).toHaveLength(1);
	});

	it('rejects unknown activities, non-quizzes and invalid results', () => {
		const data = createDefaultUserData();
		expect(() => recordQuizSession(contentCatalog, data, 'nope', { score: 1, total: 1 })).toThrow(
			/unknown activity/i
		);
		expect(() =>
			recordQuizSession(contentCatalog, data, 'explore-frequency', { score: 1, total: 1 })
		).toThrow(/not a quiz activity/i);
		expect(() =>
			recordQuizSession(contentCatalog, data, 'quiz-sound-acoustics-compare-1', {
				score: 5,
				total: 4
			})
		).toThrow(/invalid quiz result/i);
		expect(() =>
			recordQuizSession(contentCatalog, data, 'quiz-sound-acoustics-compare-1', {
				score: 1,
				total: 0
			})
		).toThrow(/invalid quiz result/i);
	});
});

describe('quiz series validation', () => {
	it('rejects a duplicate level in the same quiz series while keeping the shipped catalog valid', () => {
		const quiz = getCompareQuiz();
		const duplicate: QuizActivity = { ...quiz, id: 'quiz-sound-acoustics-compare-1-copy' };
		const catalog: ContentCatalog = {
			...contentCatalog,
			activities: [...contentCatalog.activities, duplicate]
		};
		expect(validateCatalog(catalog).map((issue) => issue.code)).toContain('duplicate-series-level');
	});
});
