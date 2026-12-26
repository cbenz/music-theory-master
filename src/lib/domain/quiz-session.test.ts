import { describe, expect, it } from 'vitest';
import {
	QuizSessionDrawError,
	canAdvanceQuiz,
	clearActiveQuizSession,
	countAvailableQuestions,
	createDefaultUserData,
	createInMemoryAdapter,
	createQuizSession,
	createTopicQuizSession,
	createTopicCustomQuizSession,
	drawQuizQuestions,
	getActiveQuizSession,
	getActivityQuizSettings,
	getCurrentQuestion,
	getQuestionScore,
	getQuizSessionResults,
	getQuizSessionScore,
	goToNextQuestion,
	isAudioOnlyQuestion,
	loadUserData,
	migrateUserData,
	recordQuizSession,
	recordCustomQuizSession,
	saveUserData,
	setActiveQuizSession,
	submitQuizAnswer,
	toQuizResultInput,
	contentCatalog,
	type MixedActivity,
	type Question,
	type Topic,
	type UserData
} from './index';

function choiceQuestion(id: string, overrides: Partial<Question> = {}): Question {
	return {
		id,
		topicId: 'note-names',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: `Prompt ${id}` },
		expectedAnswer: { type: 'choice', value: 'yes' },
		representations: ['keyboard'],
		difficulty: 'easy',
		parameters: {
			kind: 'choice',
			options: [
				{ id: 'yes', text: 'Yes' },
				{ id: 'no', text: 'No' }
			]
		},
		...overrides
	};
}

function activityWith(
	questions: Question[],
	quizConfig?: MixedActivity['quizConfig']
): MixedActivity {
	return {
		id: 'activity-test',
		topicId: 'note-names',
		layer: 'cultural',
		requiresNotation: false,
		tutorial: { steps: [] },
		pool: { questions },
		...(quizConfig ? { quizConfig } : {})
	};
}

function topicWith(questions: Question[], quizConfig?: MixedActivity['quizConfig']): Topic {
	return {
		id: 'note-names',
		title: 'Note names',
		activity: activityWith(questions, quizConfig)
	};
}

const AT = '2026-12-21T10:00:00.000Z';

describe('quiz session draw', () => {
	it('draws without duplicates even when the pool repeats a question non-consecutively', () => {
		const questions = [
			choiceQuestion('q-1'),
			choiceQuestion('q-2'),
			choiceQuestion('q-1'),
			choiceQuestion('q-3'),
			choiceQuestion('q-4')
		];
		const first = drawQuizQuestions(questions, { seed: 42, count: 3 });
		const second = drawQuizQuestions(questions, { seed: 42, count: 3 });

		expect(first.map((question) => question.id)).toEqual(second.map((question) => question.id));
		expect(first).toHaveLength(3);
		expect(new Set(first.map((question) => question.id)).size).toBe(3);
	});

	it('validates pool sufficiency for the requested length and difficulty', () => {
		const questions = [
			choiceQuestion('q-easy', { difficulty: 'easy' }),
			choiceQuestion('q-hard', { difficulty: 'hard' })
		];
		expect(() => drawQuizQuestions(questions, { seed: 1, count: 3 })).toThrow(QuizSessionDrawError);
		try {
			drawQuizQuestions(questions, { seed: 1, count: 2, difficulty: 'hard' });
			throw new Error('expected draw to fail');
		} catch (error) {
			expect(error).toBeInstanceOf(QuizSessionDrawError);
			expect((error as QuizSessionDrawError).code).toBe('insufficient-pool');
			expect((error as QuizSessionDrawError).requested).toBe(2);
			expect((error as QuizSessionDrawError).available).toBe(1);
		}
		expect(countAvailableQuestions(questions, 'hard')).toBe(1);
		expect(countAvailableQuestions(questions, 'all')).toBe(2);
	});

	it('uses the authored length and difficulty for a fixed Topic quiz', () => {
		const questions = [
			choiceQuestion('q-hard-1', { difficulty: 'hard' }),
			choiceQuestion('q-hard-2', { difficulty: 'hard' }),
			choiceQuestion('q-easy-1', { difficulty: 'easy' })
		];
		const topic = topicWith(questions, { length: 2, difficulty: 'hard' });
		expect(getActivityQuizSettings(topic.activity)).toEqual({ length: 2, difficulty: 'hard' });

		const data = createDefaultUserData('en');
		const session = createTopicQuizSession(topic, data, { seed: 3 });
		expect(session.questions).toHaveLength(2);
		expect(session.questions.every((question) => question.difficulty === 'hard')).toBe(true);

		const attemptedOverride = createTopicQuizSession(topic, data, {
			seed: 3,
			count: 3,
			difficulty: 'all'
		});
		expect(attemptedOverride.questions).toHaveLength(2);
		expect(attemptedOverride.settings).toEqual({ length: 2, difficulty: 'hard' });
	});
});

describe('first-attempt scoring and retry', () => {
	it('records the first attempt for score, shows correction, allows retry and keeps Next enabled', () => {
		const activity = activityWith([choiceQuestion('q-1'), choiceQuestion('q-2')]);
		let session = createQuizSession(activity, { seed: 1 });
		expect(canAdvanceQuiz(session)).toBe(false);

		session = submitQuizAnswer(session, 'no');
		expect(canAdvanceQuiz(session)).toBe(true);
		expect(session.states['q-1']?.firstEvaluation?.correct).toBe(false);
		expect(getQuestionScore(session, 'q-1')).toBe(0);
		expect(getQuizSessionScore(session)).toMatchObject({
			score: 0,
			maxScore: 10,
			correct: 0,
			total: 2
		});

		// Retrying and finding the correct answer does not change the authoritative score.
		session = submitQuizAnswer(session, 'yes');
		expect(session.states['q-1']?.evaluation.correct).toBe(true);
		expect(session.states['q-1']?.firstEvaluation?.correct).toBe(false);
		expect(canAdvanceQuiz(session)).toBe(true);
		expect(getQuestionScore(session, 'q-1')).toBe(0);

		session = goToNextQuestion(session);
		expect(getCurrentQuestion(session)?.id).toBe('q-2');
		session = submitQuizAnswer(session, 'yes');
		session = goToNextQuestion(session);
		expect(session.completed).toBe(true);
		expect(getQuizSessionScore(session)).toMatchObject({
			score: 5,
			maxScore: 10,
			correct: 1,
			total: 2
		});

		const results = getQuizSessionResults(session);
		expect(results[0]).toMatchObject({
			correct: false,
			selectedAnswer: 'no',
			expectedAnswer: { type: 'choice', value: 'yes' }
		});
		expect(results[1]?.correct).toBe(true);
		expect(toQuizResultInput(session).questionResults[0]).toMatchObject({
			correct: false,
			hadIncorrectAttempt: true
		});
	});

	it('records a wrong first attempt in the shared SRS even after a correct retry', () => {
		const topic = contentCatalog.topics.find((candidate) => candidate.id === 'note-names');
		if (!topic) throw new Error('missing note-names topic');
		const topicWithConfig: Topic = {
			...topic,
			activity: {
				...topic.activity,
				pool: { questions: topic.activity.pool.questions },
				quizConfig: { length: 1 }
			}
		};
		const data = createDefaultUserData('en');
		let session = createTopicQuizSession(topicWithConfig, data, { seed: 11, now: AT });
		const question = session.questions[0];
		if (!question) throw new Error('expected one question');
		const expected = question.expectedAnswer;
		const correctAnswer =
			expected.type === 'note'
				? expected.value
				: expected.type === 'chord'
					? { root: { name: 'C', accidental: 0 }, quality: 'major' }
					: expected.value;
		const wrongAnswer =
			expected.type === 'note'
				? { name: 'C', accidental: 0 }
				: expected.type === 'chord'
					? { root: { name: 'C', accidental: 0 }, quality: 'minor' }
					: '__wrong__';
		if (JSON.stringify(wrongAnswer) === JSON.stringify(correctAnswer)) {
			throw new Error('need a genuinely wrong answer');
		}
		session = submitQuizAnswer(session, wrongAnswer);
		session = submitQuizAnswer(session, correctAnswer);
		session = goToNextQuestion(session);
		expect(session.completed).toBe(true);

		const recorded = recordQuizSession(contentCatalog, data, session, AT);
		expect(recorded.reviewItems.some((item) => item.question.id === question.id)).toBe(true);
		expect(recorded.topicProgress['note-names']?.quiz.successes).toBe(0);
	});

	it('applies the hint penalty on the score out of 10', () => {
		const activity = activityWith([choiceQuestion('q-1')]);
		let session = createQuizSession(activity, { seed: 1 });
		session = {
			...session,
			states: {
				...session.states,
				'q-1': { ...session.states['q-1'], hintUsed: true }
			}
		};
		session = submitQuizAnswer(session, 'yes');
		expect(getQuizSessionScore(session)).toMatchObject({ score: 9, maxScore: 10 });
	});
});

describe('quiz session persistence', () => {
	it('persists and restores the same session across reload while keeping progress', async () => {
		const activity = activityWith([choiceQuestion('q-1'), choiceQuestion('q-2')]);
		let session = createQuizSession(activity, { seed: 99, count: 2 });
		const firstId = session.questions[0].id;
		session = submitQuizAnswer(session, 'no');
		session = submitQuizAnswer(session, 'yes');
		session = goToNextQuestion(session);

		const data = setActiveQuizSession(createDefaultUserData('en'), session);
		const adapter = createInMemoryAdapter();
		await saveUserData(adapter, data);
		const loaded = await loadUserData(adapter);
		const restored = getActiveQuizSession(loaded);
		expect(restored).toMatchObject({
			seed: session.seed,
			currentIndex: 1,
			scope: 'topic'
		});
		expect(restored?.questions.map((question) => question.id)).toEqual(
			session.questions.map((question) => question.id)
		);
		expect(restored?.states[firstId]?.firstEvaluation?.correct).toBe(false);

		let continued = restored!;
		continued = submitQuizAnswer(continued, 'yes');
		continued = goToNextQuestion(continued);
		expect(continued.completed).toBe(true);
		expect(clearActiveQuizSession(loaded).activeQuizSession).toBeNull();
	});

	it('persists sessions through the user data schema', () => {
		const data = createDefaultUserData('en');
		expect(data.activeQuizSession).toBeNull();
		const activity = activityWith([choiceQuestion('q-1')]);
		const session = createQuizSession(activity, { seed: 5, count: 1 });
		const stored = setActiveQuizSession(data, session);
		expect(getActiveQuizSession(stored)).toEqual(session);
	});
});

describe('audio-only questions', () => {
	it('detects audio-only prompts', () => {
		expect(isAudioOnlyQuestion(choiceQuestion('q-audio', { representations: ['audio'] }))).toBe(
			true
		);
		expect(
			isAudioOnlyQuestion(choiceQuestion('q-mixed', { representations: ['audio', 'keyboard'] }))
		).toBe(false);
	});
});

describe('Topic Quiz settings conversion to Custom quiz', () => {
	it('keeps fixed Topic Quiz authored length and difficulty immutable', () => {
		const questions = [
			choiceQuestion('q-hard-1', { difficulty: 'hard' }),
			choiceQuestion('q-hard-2', { difficulty: 'hard' }),
			choiceQuestion('q-easy-1', { difficulty: 'easy' })
		];
		const topic = topicWith(questions, { length: 2, difficulty: 'hard' });
		const session = createTopicQuizSession(topic, createDefaultUserData('en'), {
			seed: 3,
			count: 3,
			difficulty: 'all'
		});
		expect(session.scope).toBe('topic');
		expect(session.questions).toHaveLength(2);
		expect(session.questions.every((question) => question.difficulty === 'hard')).toBe(true);
		expect(session.settings).toEqual({ length: 2, difficulty: 'hard' });
	});

	it('creates an isolated Custom session with edited settings and never touches Topic progress or Awards', () => {
		const questions = [
			choiceQuestion('q-hard-1', { difficulty: 'hard' }),
			choiceQuestion('q-hard-2', { difficulty: 'hard' }),
			choiceQuestion('q-easy-1', { difficulty: 'easy' })
		];
		const topic = topicWith(questions, { length: 2, difficulty: 'hard' });
		const base = createDefaultUserData('en');
		const seeded: UserData = {
			...base,
			topicProgress: {
				'note-names': {
					topicId: 'note-names',
					tutorial: { status: 'done', steps: {}, completedAtLeastOnce: true },
					quiz: {
						status: 'done',
						attempts: 4,
						successes: 4,
						bestScore: 100,
						completedAtLeastOnce: true,
						recentSessions: []
					}
				}
			},
			topicAwards: { 'note-names': { streak: 4, tier: 'bronze' } }
		};

		let session = createTopicCustomQuizSession(topic, seeded, {
			seed: 3,
			length: 3,
			difficulty: 'all'
		});
		expect(session.scope).toBe('custom');
		expect(session.topicId).toBe('');
		expect(session.questions).toHaveLength(3);
		expect(session.settings).toEqual({ length: 3, difficulty: 'all' });
		expect(session.customConfig?.sourceTopicId).toBe('note-names');
		expect(session.customConfig?.length).toBe(3);
		expect(session.customConfig?.difficulty).toBe('all');

		for (let index = 0; index < session.questions.length; index += 1) {
			session = submitQuizAnswer(session, 'yes');
			session = goToNextQuestion(session);
		}
		expect(session.completed).toBe(true);

		const recorded = recordCustomQuizSession(seeded, session, AT);
		expect(recorded.topicProgress).toEqual(seeded.topicProgress);
		expect(recorded.topicAwards).toEqual(seeded.topicAwards);
		expect(Object.keys(recorded.questionSrs)).toHaveLength(3);
		expect(recorded.favorites.customQuizzes).toEqual([]);

		const viaDispatcher = recordQuizSession(contentCatalog, seeded, session, AT);
		expect(viaDispatcher.topicProgress).toEqual(seeded.topicProgress);
		expect(viaDispatcher.topicAwards).toEqual(seeded.topicAwards);
	});

	it('persists a Topic-derived Custom session for reload', () => {
		const topic = topicWith([choiceQuestion('q-1'), choiceQuestion('q-2')], {
			length: 2,
			difficulty: 'easy'
		});
		const session = createTopicCustomQuizSession(topic, createDefaultUserData('en'), {
			seed: 7,
			length: 1,
			difficulty: 'all'
		});
		const stored = setActiveQuizSession(createDefaultUserData('en'), session);
		const loaded = migrateUserData(JSON.parse(JSON.stringify(stored)));
		const restored = getActiveQuizSession(loaded);
		expect(restored).toMatchObject({
			scope: 'custom',
			settings: { length: 1, difficulty: 'all' },
			customConfig: { sourceTopicId: 'note-names', length: 1, difficulty: 'all' }
		});
		expect(restored?.questions.map((question) => question.id)).toEqual(
			session.questions.map((question) => question.id)
		);
	});
});
