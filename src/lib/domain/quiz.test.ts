import { describe, expect, it } from 'vitest';
import {
	HINT_SCORE_PENALTY,
	QUESTION_POINTS,
	canAdvanceQuiz,
	contentCatalog,
	createDefaultUserData,
	createQuizSession,
	evaluateAnswer,
	getCurrentQuestion,
	getQuestionSrs,
	getQuestionScore,
	getQuizSessionScore,
	getTopic,
	goToNextQuestion,
	goToPreviousQuestion,
	recordQuizResult,
	recordQuizSession,
	submitQuizAnswer,
	useHint,
	validateCatalog,
	type MixedActivity,
	type Question
} from './index';

function noteQuestion(): Question {
	return {
		id: 'q-note',
		topicId: 'note-names',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Name this note.' },
		expectedAnswer: { type: 'note', value: { name: 'F', accidental: 1 } },
		representations: ['keyboard', 'solfege'],
		parameters: { kind: 'note', allowAccidentals: true, allowNatural: true },
		hint: { text: 'The sharp sign raises the note.' }
	};
}

function chordQuestion(): Question {
	return {
		id: 'q-chord',
		topicId: 'chords',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Identify this chord.' },
		expectedAnswer: { type: 'chord', value: { root: 'Bb', quality: 'major' } },
		representations: ['keyboard'],
		parameters: { kind: 'chord', allowAccidentals: true, allowNatural: true }
	};
}

function intervalQuestion(): Question {
	return {
		id: 'q-interval',
		topicId: 'intervals',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Which interval separates the two notes?' },
		expectedAnswer: { type: 'interval', value: 'perfect-fifth' },
		representations: ['keyboard'],
		parameters: {
			kind: 'choice',
			options: [
				{ id: 'perfect-fifth', text: 'Perfect fifth' },
				{ id: 'major-third', text: 'Major third' }
			]
		}
	};
}

function numberQuestion(): Question {
	return {
		id: 'q-number',
		topicId: 'intervals',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'How many semitones in this interval?' },
		expectedAnswer: { type: 'number', value: 7 },
		representations: ['keyboard'],
		parameters: { kind: 'number', min: 0, max: 12 }
	};
}

function activityWith(questions: Question[]): MixedActivity {
	return {
		id: 'activity-pilot',
		topicId: 'note-names',
		layer: 'cultural',
		requiresNotation: false,
		tutorial: {
			steps: [
				{
					id: 'step-1',
					blocks: [{ kind: 'text', content: 'Manipulate first.' }],
					representations: ['keyboard']
				}
			]
		},
		pool: { questions }
	};
}

describe('answer evaluation', () => {
	it('keeps an unanswered question neutral instead of marking it incorrect', () => {
		for (const question of [
			noteQuestion(),
			chordQuestion(),
			intervalQuestion(),
			numberQuestion()
		]) {
			expect(evaluateAnswer(question, undefined)).toEqual({
				status: 'unanswered',
				correct: null,
				parts: []
			});
			expect(evaluateAnswer(question, null)).toEqual({
				status: 'unanswered',
				correct: null,
				parts: []
			});
		}
	});

	it('evaluates note name and accidental independently', () => {
		const question = noteQuestion();
		expect(evaluateAnswer(question, { name: 'F', accidental: 1 })).toEqual({
			status: 'correct',
			correct: true,
			parts: [
				{ id: 'note-name', correct: true },
				{ id: 'accidental', correct: true }
			]
		});
		expect(evaluateAnswer(question, { name: 'G', accidental: 1 })).toEqual({
			status: 'incorrect',
			correct: false,
			parts: [
				{ id: 'note-name', correct: false },
				{ id: 'accidental', correct: true }
			]
		});
		expect(evaluateAnswer(question, { name: 'F', accidental: -1 })).toEqual({
			status: 'incorrect',
			correct: false,
			parts: [
				{ id: 'note-name', correct: true },
				{ id: 'accidental', correct: false }
			]
		});
		// Choosing the note before the accidental stays unanswered (neutral).
		expect(evaluateAnswer(question, { name: 'F' })).toEqual({
			status: 'unanswered',
			correct: null,
			parts: []
		});
	});

	it('evaluates chord root spelling and quality independently', () => {
		const question = chordQuestion();
		expect(
			evaluateAnswer(question, { root: { name: 'B', accidental: -1 }, quality: 'major' })
		).toEqual({
			status: 'correct',
			correct: true,
			parts: [
				{ id: 'root-note', correct: true },
				{ id: 'root-accidental', correct: true },
				{ id: 'quality', correct: true }
			]
		});
		expect(
			evaluateAnswer(question, { root: { name: 'B', accidental: 0 }, quality: 'minor' })
		).toEqual({
			status: 'incorrect',
			correct: false,
			parts: [
				{ id: 'root-note', correct: true },
				{ id: 'root-accidental', correct: false },
				{ id: 'quality', correct: false }
			]
		});
		expect(evaluateAnswer(question, { root: { name: 'B' }, quality: 'major' })).toEqual({
			status: 'unanswered',
			correct: null,
			parts: []
		});
	});

	it('evaluates every auditory comparison answer and keeps missing answers neutral', () => {
		const question = (expected: 'first' | 'second' | 'equal'): Question => ({
			id: `q-compare-${expected}`,
			topicId: 'note-pitch',
			layer: 'cultural',
			perception: 'hear',
			production: 'designate',
			format: 'discriminate',
			statement: { text: 'Compare the two notes.' },
			expectedAnswer: { type: 'auditory-comparison', value: expected },
			representations: ['audio'],
			parameters: {
				kind: 'auditory-comparison',
				firstNoteId: 'C4',
				secondNoteId: expected === 'first' ? 'C4' : expected === 'second' ? 'E4' : 'C4'
			}
		});

		for (const expected of ['first', 'second', 'equal'] as const) {
			expect(evaluateAnswer(question(expected), expected)).toEqual({
				status: 'correct',
				correct: true,
				parts: [{ id: 'comparison', correct: true }]
			});
			const wrong = expected === 'first' ? 'second' : 'first';
			expect(evaluateAnswer(question(expected), wrong)).toEqual({
				status: 'incorrect',
				correct: false,
				parts: [{ id: 'comparison', correct: false }]
			});
			expect(evaluateAnswer(question(expected), undefined).status).toBe('unanswered');
			expect(evaluateAnswer(question(expected), null).status).toBe('unanswered');
		}
	});

	it('evaluates selector component subsets for notes, intervals and chords', () => {
		const letterOnly: Question = {
			...noteQuestion(),
			id: 'q-note-letter',
			answerControl: 'note-selector',
			parameters: { kind: 'note', components: ['letter'] },
			expectedAnswer: { type: 'note', value: { name: 'F', accidental: 1 } }
		};
		expect(evaluateAnswer(letterOnly, { name: 'F' })).toEqual({
			status: 'correct',
			correct: true,
			parts: [{ id: 'note-name', correct: true }]
		});
		expect(evaluateAnswer(letterOnly, { name: 'G' })).toEqual({
			status: 'incorrect',
			correct: false,
			parts: [{ id: 'note-name', correct: false }]
		});

		const accidentalOnly: Question = {
			...noteQuestion(),
			id: 'q-note-accidental',
			answerControl: 'note-selector',
			parameters: { kind: 'note', components: ['accidental'] },
			expectedAnswer: { type: 'note', value: { name: 'F', accidental: 1 } }
		};
		expect(evaluateAnswer(accidentalOnly, { accidental: 1 })).toEqual({
			status: 'correct',
			correct: true,
			parts: [{ id: 'accidental', correct: true }]
		});
		expect(evaluateAnswer(accidentalOnly, { name: 'F' })).toEqual({
			status: 'unanswered',
			correct: null,
			parts: []
		});

		const intervalSelector: Question = {
			id: 'q-interval-selector',
			topicId: 'intervals',
			layer: 'cultural',
			perception: 'read',
			production: 'name',
			format: 'identify',
			statement: { text: 'Name the interval.' },
			answerControl: 'interval-selector',
			expectedAnswer: { type: 'interval', value: { number: 5, quality: 'perfect' } },
			representations: ['keyboard'],
			parameters: { kind: 'interval' }
		};
		expect(evaluateAnswer(intervalSelector, { number: 5, quality: 'perfect' })).toEqual({
			status: 'correct',
			correct: true,
			parts: [
				{ id: 'interval-number', correct: true },
				{ id: 'interval-quality', correct: true }
			]
		});
		expect(evaluateAnswer(intervalSelector, { number: 5 })).toEqual({
			status: 'unanswered',
			correct: null,
			parts: []
		});
		expect(evaluateAnswer(intervalSelector, { number: 4, quality: 'perfect' })).toEqual({
			status: 'incorrect',
			correct: false,
			parts: [
				{ id: 'interval-number', correct: false },
				{ id: 'interval-quality', correct: true }
			]
		});

		const intervalNumberOnly: Question = {
			...intervalSelector,
			id: 'q-interval-number',
			parameters: { kind: 'interval', components: ['number'] }
		};
		expect(evaluateAnswer(intervalNumberOnly, { number: 5 })).toEqual({
			status: 'correct',
			correct: true,
			parts: [{ id: 'interval-number', correct: true }]
		});

		const intervalQualityOnly: Question = {
			...intervalSelector,
			id: 'q-interval-quality',
			parameters: { kind: 'interval', components: ['quality'] }
		};
		expect(evaluateAnswer(intervalQualityOnly, { quality: 'perfect' })).toEqual({
			status: 'correct',
			correct: true,
			parts: [{ id: 'interval-quality', correct: true }]
		});

		const chordRootOnly: Question = {
			...chordQuestion(),
			id: 'q-chord-root',
			answerControl: 'chord-selector',
			parameters: { kind: 'chord', components: ['root'] }
		};
		expect(evaluateAnswer(chordRootOnly, { root: { name: 'B', accidental: -1 } })).toEqual({
			status: 'correct',
			correct: true,
			parts: [
				{ id: 'root-note', correct: true },
				{ id: 'root-accidental', correct: true }
			]
		});

		const chordQualityOnly: Question = {
			...chordQuestion(),
			id: 'q-chord-quality',
			answerControl: 'chord-selector',
			parameters: { kind: 'chord', components: ['quality'] }
		};
		expect(evaluateAnswer(chordQualityOnly, { quality: 'major' })).toEqual({
			status: 'correct',
			correct: true,
			parts: [{ id: 'quality', correct: true }]
		});
	});

	it('evaluates interval choices and non-frank number inputs', () => {
		expect(evaluateAnswer(intervalQuestion(), 'perfect-fifth')).toEqual({
			status: 'correct',
			correct: true,
			parts: [{ id: 'interval', correct: true }]
		});
		expect(evaluateAnswer(intervalQuestion(), 'major-third').status).toBe('incorrect');
		expect(evaluateAnswer(numberQuestion(), 7)).toEqual({
			status: 'correct',
			correct: true,
			parts: [{ id: 'value', correct: true }]
		});
		expect(evaluateAnswer(numberQuestion(), 6).status).toBe('incorrect');
		expect(evaluateAnswer(numberQuestion(), Number.NaN).status).toBe('unanswered');
	});
});

describe('quiz session and hint scoring', () => {
	it('records the first attempt and keeps Next enabled after a wrong answer', () => {
		const activity = activityWith([noteQuestion(), intervalQuestion()]);
		let session = createQuizSession(activity, { seed: 1, questions: activity.pool.questions });
		expect(session.completed).toBe(false);
		expect(canAdvanceQuiz(session)).toBe(false);
		expect(() => goToNextQuestion(session)).toThrow(/answered before advancing/i);

		session = submitQuizAnswer(session, { name: 'F', accidental: 0 });
		expect(getQuestionScore(session)).toBe(0);
		expect(canAdvanceQuiz(session)).toBe(true);

		// A retry can still find the right answer, but the first attempt stays authoritative.
		session = submitQuizAnswer(session, { name: 'F', accidental: 1 });
		expect(getQuestionScore(session)).toBe(0);
		expect(canAdvanceQuiz(session)).toBe(true);

		session = goToNextQuestion(session);
		expect(getCurrentQuestion(session)?.id).toBe('q-interval');
		session = goToPreviousQuestion(session);
		expect(getCurrentQuestion(session)?.id).toBe('q-note');

		session = goToNextQuestion(session);
		session = submitQuizAnswer(session, 'perfect-fifth');
		session = goToNextQuestion(session);
		expect(session.completed).toBe(true);
		expect(getQuizSessionScore(session)).toMatchObject({
			score: 5,
			maxScore: 10,
			correct: 1,
			total: 2
		});
	});

	it('subtracts 10 points for a used hint and shows the reduction in the session result', () => {
		const activity = activityWith([noteQuestion(), intervalQuestion()]);
		let session = createQuizSession(activity, { seed: 1, questions: activity.pool.questions });
		session = useHint(session);
		// Using the hint twice only charges once.
		session = useHint(session);
		expect(session.states['q-note'].hintUsed).toBe(true);

		session = submitQuizAnswer(session, { name: 'F', accidental: 1 });
		expect(getQuestionScore(session)).toBe(QUESTION_POINTS - HINT_SCORE_PENALTY);
		session = goToNextQuestion(session);
		session = submitQuizAnswer(session, 'perfect-fifth');
		session = goToNextQuestion(session);

		expect(getQuizSessionScore(session)).toEqual({
			score: 9.5,
			maxScore: 10,
			correct: 2,
			total: 2,
			answered: 2
		});

		const data = recordQuizSession(
			contentCatalog,
			createDefaultUserData('en'),
			session,
			'2026-12-24T10:00:00.000Z'
		);
		expect(data.topicProgress['note-names']?.quiz.recentSessions).toEqual([
			{ at: '2026-12-24T10:00:00.000Z', score: 190, total: 200 }
		]);
		expect(data.topicProgress['note-names']?.quiz.bestScore).toBe(95);
	});
});

describe('quiz stats and shared SRS', () => {
	const at1 = '2026-12-24T10:00:00.000Z';
	const at2 = '2026-12-25T10:00:00.000Z';

	it('updates attempts, successes, recent sessions, best score and Topic quiz state on completion', () => {
		const topic = getTopic(contentCatalog, 'note-names');
		if (!topic) throw new Error('missing pilot topic');
		let session = createQuizSession(topic.activity, {
			seed: 2,
			questions: topic.activity.pool.questions
		});
		for (const question of session.questions) {
			const expected = question.expectedAnswer;
			if (expected.type === 'note') {
				const value = expected.value as { name: string; accidental: number };
				session = submitQuizAnswer(session, { name: value.name, accidental: value.accidental });
			} else {
				session = submitQuizAnswer(session, expected.value);
			}
			session = goToNextQuestion(session);
		}
		const initial = createDefaultUserData('en');
		const afterFirst = recordQuizSession(contentCatalog, initial, session, at1);
		const quiz = afterFirst.topicProgress['note-names']?.quiz;
		expect(quiz).toMatchObject({
			status: 'done',
			completedAtLeastOnce: true,
			attempts: session.questions.length,
			successes: session.questions.length,
			lastPracticedAt: at1,
			bestScore: 100
		});
		expect(quiz?.recentSessions).toEqual([
			{ at: at1, score: session.questions.length * 100, total: session.questions.length * 100 }
		]);
		// Tutorial state is preserved and unaffected by Quiz stats.
		expect(afterFirst.topicProgress['note-names']?.tutorial).toMatchObject({
			status: 'not-started',
			completedAtLeastOnce: false
		});
		// Each Question gets shared SRS state advanced by a correct answer.
		for (const question of session.questions) {
			const srs = getQuestionSrs(afterFirst, question.id);
			expect(srs?.lastResult).toBe('pass');
			expect(srs?.intervalIndex).toBe(0);
		}
	});

	it('records wrong answers in the shared SRS and Review items, and accumulates stats across sessions', () => {
		const topic = getTopic(contentCatalog, 'note-names');
		if (!topic) throw new Error('missing pilot topic');
		const initial = createDefaultUserData('en');
		const question = sessionQuestion('note-e4');
		const wrong = recordQuizResult(contentCatalog, initial, 'note-names', {
			at: at1,
			questionResults: [{ question, correct: false, hintUsed: true }]
		});
		expect(wrong.topicProgress['note-names']?.quiz).toMatchObject({
			attempts: 1,
			successes: 0,
			bestScore: 0,
			completedAtLeastOnce: true,
			recentSessions: [{ at: at1, score: 0, total: 100 }]
		});
		expect(getQuestionSrs(wrong, question.id)).toMatchObject({
			intervalIndex: 0,
			lastResult: 'fail'
		});
		expect(wrong.reviewItems.some((item) => item.question.id === question.id)).toBe(true);

		const right = recordQuizResult(contentCatalog, wrong, 'note-names', {
			at: at2,
			questionResults: [{ question, correct: true, hintUsed: true }]
		});
		const quiz = right.topicProgress['note-names']?.quiz;
		expect(quiz?.attempts).toBe(2);
		expect(quiz?.successes).toBe(1);
		expect(quiz?.bestScore).toBe(90);
		expect(quiz?.recentSessions).toHaveLength(2);
		expect(getQuestionSrs(right, question.id)).toMatchObject({
			intervalIndex: 1,
			lastResult: 'pass'
		});
	});

	it('rejects recording an incomplete session', () => {
		const activity = activityWith([noteQuestion()]);
		const session = createQuizSession(activity, { seed: 1, questions: activity.pool.questions });
		expect(() =>
			recordQuizSession(contentCatalog, createDefaultUserData('en'), session, at1)
		).toThrow(/not completed/i);
	});

	it('ships a valid pilot catalog covering note, accidental, interval and chord questions', () => {
		expect(validateCatalog(contentCatalog)).toEqual([]);
		const flat = contentCatalog.topics.flatMap((topic) => topic.activity.pool.questions);
		const types = new Set(flat.map((question) => question.expectedAnswer.type));
		expect(types.has('note')).toBe(true);
		expect(types.has('interval')).toBe(true);
		expect(types.has('chord')).toBe(true);
		expect(types.has('number')).toBe(true);
		const notes = flat.filter((question) => question.expectedAnswer.type === 'note');
		expect(
			notes.some(
				(question) =>
					(question.parameters as { allowAccidentals?: boolean } | undefined)?.allowAccidentals
			)
		).toBe(true);
	});
});

function sessionQuestion(id: string): Question {
	const found = contentCatalog.topics
		.flatMap((topic) => topic.activity.pool.questions)
		.find((question) => question.id === id);
	if (!found) throw new Error(`missing pilot question ${id}`);
	return found;
}
