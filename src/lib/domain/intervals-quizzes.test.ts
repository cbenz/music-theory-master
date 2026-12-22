import { describe, expect, it } from 'vitest';
import {
	INTERVAL_NATURES,
	answerCurrentQuestion,
	constructInterval,
	contentCatalog,
	createDefaultUserData,
	createQuizSession,
	deriveTopicProgress,
	generateQuizQuestions,
	getActivity,
	getActivitySeries,
	getCurrentQuizQuestion,
	getQuestionGenerator,
	getQuizSessionScore,
	getTopicActivities,
	getTopicScopeActivities,
	identifyInterval,
	intervalNatureFromId,
	intervalNatureId,
	intervalSemitones,
	isTopicDone,
	quizGeneratorKey,
	recordQuizSession,
	recordTutorialStep,
	seriesKey,
	skipMiniQuiz,
	validateCatalog,
	type CompareIntervalPayload,
	type ConstructIntervalPayload,
	type ContentCatalog,
	type IdentifyIntervalPayload,
	type IntervalNature,
	type Question,
	type QuizActivity,
	type SpelledNote,
	type TutorialActivity
} from './index';

const SKILLS = ['identify', 'construct', 'compare'] as const;
const LEVELS = [1, 2, 3] as const;

function getQuiz(id: string): QuizActivity {
	const activity = getActivity(contentCatalog, id);
	if (!activity || activity.kind !== 'quiz') throw new Error(`expected quiz ${id}`);
	return activity;
}

function quizId(skill: (typeof SKILLS)[number], level: number): string {
	return `quiz-intervals-${skill}-${level}`;
}

function expectedPool(level: number): IntervalNature[] {
	const thirds = INTERVAL_NATURES.filter(
		(nature) => nature.number === 3 && (nature.quality === 'minor' || nature.quality === 'major')
	);
	if (level === 1) return thirds;
	if (level === 2) {
		return INTERVAL_NATURES.filter(
			(nature) =>
				nature.quality === 'perfect' &&
				(nature.number === 1 || nature.number === 4 || nature.number === 5 || nature.number === 8)
		);
	}
	return [...INTERVAL_NATURES];
}

function expectedNatureIds(level: number): Set<string> {
	return new Set(expectedPool(level).map((nature) => intervalNatureId(nature)));
}

function compareRelation(
	first: IntervalNature,
	second: IntervalNature
): 'larger' | 'smaller' | 'equal' {
	const firstSize = intervalSemitones(first);
	const secondSize = intervalSemitones(second);
	if (secondSize > firstSize) return 'larger';
	if (secondSize < firstSize) return 'smaller';
	return 'equal';
}

function intervalFromPayload(pair: { root: SpelledNote; second: SpelledNote }): IntervalNature {
	const nature = identifyInterval(pair.root, pair.second);
	if (!nature) throw new Error('payload does not describe a simple interval');
	return nature;
}

function questionPayload<T>(question: Question): T {
	return question.statement.payload as T;
}

describe('Intervals quiz catalog slice', () => {
	it('ships identify, construct and compare quizzes for levels 1 to 3 plus a recap quiz', () => {
		expect(validateCatalog(contentCatalog)).toEqual([]);
		const ids = getTopicActivities(contentCatalog, 'intervals').map((activity) => activity.id);
		for (const skill of SKILLS) {
			for (const level of LEVELS) {
				const id = quizId(skill, level);
				expect(ids).toContain(id);
				const quiz = getQuiz(id);
				expect(quiz).toMatchObject({
					kind: 'quiz',
					topicId: 'intervals',
					skill,
					level,
					layer: 'cultural',
					tradition: 'western-common-practice',
					requiresNotation: false
				});
				expect(getActivitySeries(quiz)).toEqual({ topicId: 'intervals', kind: 'quiz', skill });
				expect(seriesKey(quiz)).toBe(`quiz:intervals:${skill}`);
				expect(quiz.generator).toBe(
					getQuestionGenerator(quizGeneratorKey('intervals', skill, level))
				);
				expect(quiz.representations.allowed).toContain(quiz.representations.default);
				expect(
					quiz.representations.allowed.some((representation) => representation !== 'staff')
				).toBe(true);
			}
		}

		const recap = getQuiz('quiz-intervals-recap');
		expect(recap).toMatchObject({
			kind: 'quiz',
			topicId: 'intervals',
			recap: true,
			layer: 'cultural',
			requiresNotation: false
		});
		expect(recap.skill).toBeUndefined();
		expect(recap.level).toBeUndefined();
		expect(getActivitySeries(recap)).toBeUndefined();
		expect(recap.generator).toBe(
			getQuestionGenerator(quizGeneratorKey('intervals', undefined, undefined))
		);
		expect(ids).toContain('quiz-intervals-recap');
	});

	it('rejects duplicate levels inside an intervals quiz series', () => {
		const duplicate = {
			...getQuiz('quiz-intervals-identify-1'),
			id: 'quiz-intervals-identify-1-dup'
		};
		const catalog: ContentCatalog = {
			...contentCatalog,
			activities: [...contentCatalog.activities, duplicate]
		};
		expect(validateCatalog(catalog).map((issue) => issue.code)).toContain('duplicate-series-level');
	});
});

describe('Intervals identify question generation', () => {
	it.each(LEVELS)(
		'generates reproducible level %i questions with expected answers and representations',
		(level) => {
			const quiz = getQuiz(quizId('identify', level));
			const questions = generateQuizQuestions(quiz, { seed: 42, count: 4 });
			expect(questions).toHaveLength(4);
			expect(generateQuizQuestions(quiz, { seed: 42, count: 4 })).toEqual(questions);
			expect(generateQuizQuestions(quiz, { seed: 43, count: 4 })).not.toEqual(questions);
			expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);
			const allowedNatures = expectedNatureIds(level);

			for (const question of questions) {
				expect(question).toMatchObject({
					topicId: 'intervals',
					layer: 'cultural',
					tradition: 'western-common-practice',
					skill: 'identify',
					statement: { representation: quiz.representations.default },
					representations: quiz.representations,
					expectedAnswer: { type: 'interval-identification' }
				});
				const payload = questionPayload<IdentifyIntervalPayload>(question);
				expect(payload.kind).toBe('identify-interval');
				expect(payload.notes).toHaveLength(2);
				const nature = intervalFromPayload({ root: payload.notes[0], second: payload.notes[1] });
				const natureId = intervalNatureId(nature);
				expect(expectedNatureIds(level).has(natureId)).toBe(true);
				expect(allowedNatures.has(natureId)).toBe(true);
				expect(question.expectedAnswer.value).toBe(natureId);
				expect(payload.options.map((option) => option.id)).toContain(natureId);
				expect(new Set(payload.options.map((option) => option.id)).size).toBe(
					payload.options.length
				);
				expect(payload.options.length).toBeGreaterThanOrEqual(2);
			}
		}
	);

	it('covers all simple interval natures at level 3 across seeds', () => {
		const quiz = getQuiz(quizId('identify', 3));
		const seen = new Set<string>();
		for (let seed = 0; seed < 60; seed += 1) {
			for (const question of generateQuizQuestions(quiz, { seed, count: 6 })) {
				seen.add(String(question.expectedAnswer.value));
			}
		}
		for (const nature of INTERVAL_NATURES) {
			expect(seen.has(intervalNatureId(nature))).toBe(true);
		}
	});
});

describe('Intervals construct question generation', () => {
	it.each(LEVELS)(
		'generates reproducible level %i questions with target notes as answers',
		(level) => {
			const quiz = getQuiz(quizId('construct', level));
			const questions = generateQuizQuestions(quiz, { seed: 42, count: 4 });
			expect(questions).toHaveLength(4);
			expect(generateQuizQuestions(quiz, { seed: 42, count: 4 })).toEqual(questions);
			expect(generateQuizQuestions(quiz, { seed: 43, count: 4 })).not.toEqual(questions);
			expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);

			for (const question of questions) {
				expect(question).toMatchObject({
					topicId: 'intervals',
					layer: 'cultural',
					tradition: 'western-common-practice',
					skill: 'construct',
					statement: { representation: quiz.representations.default },
					representations: quiz.representations,
					expectedAnswer: { type: 'interval-construction' }
				});
				const payload = questionPayload<ConstructIntervalPayload>(question);
				expect(payload.kind).toBe('construct-interval');
				expect(expectedNatureIds(level).has(payload.natureId)).toBe(true);
				const nature = intervalNatureFromId(payload.natureId);
				if (!nature) throw new Error('expected valid interval nature id');
				const target = constructInterval(payload.root, nature);
				expect(payload.target.id).toBe(target.id);
				expect(question.expectedAnswer.value).toBe(target.id);
				expect(payload.choices.map((choice) => choice.id)).toContain(target.id);
				expect(new Set(payload.choices.map((choice) => choice.id)).size).toBe(
					payload.choices.length
				);
				expect(payload.target.id.length).toBeGreaterThan(0);
			}
		}
	);
});

describe('Intervals compare question generation', () => {
	it.each(LEVELS)('generates reproducible level %i questions comparing interval sizes', (level) => {
		const quiz = getQuiz(quizId('compare', level));
		expect(quiz.representations.default).toBe('audio');
		const questions = generateQuizQuestions(quiz, { seed: 42, count: 4 });
		expect(questions).toHaveLength(4);
		expect(generateQuizQuestions(quiz, { seed: 42, count: 4 })).toEqual(questions);
		expect(generateQuizQuestions(quiz, { seed: 43, count: 4 })).not.toEqual(questions);
		expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);

		for (const question of questions) {
			expect(question).toMatchObject({
				topicId: 'intervals',
				layer: 'cultural',
				tradition: 'western-common-practice',
				skill: 'compare',
				statement: { representation: 'audio' },
				representations: quiz.representations,
				expectedAnswer: { type: 'interval-comparison' }
			});
			const payload = questionPayload<CompareIntervalPayload>(question);
			expect(payload.kind).toBe('compare-interval');
			expect(['larger', 'smaller', 'equal']).toContain(question.expectedAnswer.value);
			const firstNature = intervalFromPayload(payload.first);
			const secondNature = intervalFromPayload(payload.second);
			expect(expectedNatureIds(level).has(intervalNatureId(firstNature))).toBe(true);
			expect(expectedNatureIds(level).has(intervalNatureId(secondNature))).toBe(true);
			expect(payload.first.natureId).toBe(intervalNatureId(firstNature));
			expect(payload.second.natureId).toBe(intervalNatureId(secondNature));
			expect(payload.first.semitones).toBe(intervalSemitones(firstNature));
			expect(payload.second.semitones).toBe(intervalSemitones(secondNature));
			expect(question.expectedAnswer.value).toBe(compareRelation(firstNature, secondNature));
			expect(payload.options.map((option) => option.id)).toEqual(
				expect.arrayContaining(['larger', 'smaller', 'equal'])
			);
		}
	});
});

describe('Intervals topic quiz and completion', () => {
	it('aggregates its quiz activities deterministically across skills', () => {
		const recap = getQuiz('quiz-intervals-recap');
		const questions = generateQuizQuestions(recap, { seed: 42, count: 9 });
		expect(questions).toHaveLength(9);
		expect(generateQuizQuestions(recap, { seed: 42, count: 9 })).toEqual(questions);
		expect(generateQuizQuestions(recap, { seed: 43, count: 9 })).not.toEqual(questions);
		expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);
		for (const question of questions) {
			expect(question.topicId).toBe('intervals');
			expect(question.id.startsWith('recap-')).toBe(false);
			expect(['identify', 'construct', 'compare']).toContain(question.skill);
		}
		const seenSkills = new Set<string>();
		for (let seed = 0; seed < 30; seed += 1) {
			for (const question of generateQuizQuestions(recap, { seed, count: 9 })) {
				if (question.skill) seenSkills.add(question.skill);
			}
		}
		expect([...seenSkills].sort()).toEqual(['compare', 'construct', 'identify']);
	});

	it('scores, records and replays the topic quiz', () => {
		const recap = getQuiz('quiz-intervals-recap');
		const session = createQuizSession(recap, { seed: 7, count: 4 });
		let current = session;
		for (let index = 0; index < session.questions.length; index += 1) {
			const question = getCurrentQuizQuestion(current);
			if (!question) throw new Error('expected current question');
			current = answerCurrentQuestion(current, index < 3 ? question.expectedAnswer.value : 'wrong');
		}
		expect(current.completed).toBe(true);
		expect(getQuizSessionScore(current)).toEqual({ score: 3, total: 4 });

		const first = recordQuizSession(contentCatalog, createDefaultUserData(), recap.id, {
			score: 3,
			total: 4,
			at: '2026-12-21T10:00:00.000Z'
		});
		expect(first.progress[recap.id]).toMatchObject({
			status: 'done',
			attempts: 4,
			successes: 3
		});
		const replay = recordQuizSession(contentCatalog, first, recap.id, {
			score: 4,
			total: 4,
			at: '2026-12-22T10:00:00.000Z'
		});
		expect(replay.progress[recap.id]).toMatchObject({
			status: 'done',
			attempts: 8,
			successes: 7
		});
		expect(replay.progress[recap.id]?.recentSessions).toHaveLength(2);
	});

	it('counts the topic quiz toward Intervals completion and not Explore visits', () => {
		let data = createDefaultUserData();
		const tutorials = getTopicScopeActivities(contentCatalog, 'intervals').filter(
			(activity): activity is TutorialActivity => activity.kind === 'tutorial'
		);
		expect(tutorials.length).toBeGreaterThan(1);
		for (const tutorial of tutorials) {
			for (const step of tutorial.steps) {
				data = recordTutorialStep(
					contentCatalog,
					data,
					tutorial.id,
					step.id,
					'2026-12-20T10:00:00.000Z'
				);
				if (step.miniQuiz) {
					data = skipMiniQuiz(
						contentCatalog,
						data,
						tutorial.id,
						step.id,
						'2026-12-20T10:00:00.000Z'
					);
				}
			}
		}

		const scored = getTopicScopeActivities(contentCatalog, 'intervals').filter(
			(activity) => activity.kind !== 'explore'
		);
		const regularQuizzes = scored.filter(
			(activity): activity is QuizActivity => activity.kind === 'quiz' && activity.recap !== true
		);
		const recap = getQuiz('quiz-intervals-recap');
		for (const quiz of regularQuizzes) {
			data = recordQuizSession(contentCatalog, data, quiz.id, {
				score: 4,
				total: 4,
				at: '2026-12-21T10:00:00.000Z'
			});
		}
		expect(isTopicDone(contentCatalog, data, 'intervals')).toBe(false);
		expect(deriveTopicProgress(contentCatalog, data, 'intervals')).toMatchObject({
			status: 'in-progress',
			completed: scored.length - 1,
			total: scored.length
		});

		data = recordQuizSession(contentCatalog, data, recap.id, {
			score: 4,
			total: 4,
			at: '2026-12-21T11:00:00.000Z'
		});
		expect(isTopicDone(contentCatalog, data, 'intervals')).toBe(true);
		expect(deriveTopicProgress(contentCatalog, data, 'intervals')).toEqual({
			status: 'done',
			completed: scored.length,
			total: scored.length
		});
	});
});
