import { describe, expect, it } from 'vitest';
import {
	HINT_SCORE_PENALTY,
	V2_QUESTION_POINTS,
	canAdvanceV2Quiz,
	contentCatalogV2,
	createDefaultUserData,
	createV2QuizSession,
	evaluateV2Answer,
	getCurrentV2Question,
	getQuestionSrs,
	getV2QuestionScore,
	getV2QuizSessionScore,
	getV2Topic,
	goToNextV2Question,
	goToPreviousV2Question,
	recordV2QuizResult,
	recordV2QuizSession,
	submitV2QuizAnswer,
	useV2Hint,
	validateCatalogV2,
	type MixedActivity,
	type V2Question
} from './index';

function noteQuestion(): V2Question {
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

function chordQuestion(): V2Question {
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

function intervalQuestion(): V2Question {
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

function numberQuestion(): V2Question {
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

function activityWith(questions: V2Question[]): MixedActivity {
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

describe('v2 answer evaluation', () => {
	it('keeps an unanswered question neutral instead of marking it incorrect', () => {
		for (const question of [
			noteQuestion(),
			chordQuestion(),
			intervalQuestion(),
			numberQuestion()
		]) {
			expect(evaluateV2Answer(question, undefined)).toEqual({
				status: 'unanswered',
				correct: null,
				parts: []
			});
			expect(evaluateV2Answer(question, null)).toEqual({
				status: 'unanswered',
				correct: null,
				parts: []
			});
		}
	});

	it('evaluates note name and accidental independently', () => {
		const question = noteQuestion();
		expect(evaluateV2Answer(question, { name: 'F', accidental: 1 })).toEqual({
			status: 'correct',
			correct: true,
			parts: [
				{ id: 'note-name', correct: true },
				{ id: 'accidental', correct: true }
			]
		});
		expect(evaluateV2Answer(question, { name: 'G', accidental: 1 })).toEqual({
			status: 'incorrect',
			correct: false,
			parts: [
				{ id: 'note-name', correct: false },
				{ id: 'accidental', correct: true }
			]
		});
		expect(evaluateV2Answer(question, { name: 'F', accidental: -1 })).toEqual({
			status: 'incorrect',
			correct: false,
			parts: [
				{ id: 'note-name', correct: true },
				{ id: 'accidental', correct: false }
			]
		});
		// Choosing the note before the accidental stays unanswered (neutral).
		expect(evaluateV2Answer(question, { name: 'F' })).toEqual({
			status: 'unanswered',
			correct: null,
			parts: []
		});
	});

	it('evaluates chord root spelling and quality independently', () => {
		const question = chordQuestion();
		expect(
			evaluateV2Answer(question, { root: { name: 'B', accidental: -1 }, quality: 'major' })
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
			evaluateV2Answer(question, { root: { name: 'B', accidental: 0 }, quality: 'minor' })
		).toEqual({
			status: 'incorrect',
			correct: false,
			parts: [
				{ id: 'root-note', correct: true },
				{ id: 'root-accidental', correct: false },
				{ id: 'quality', correct: false }
			]
		});
		expect(evaluateV2Answer(question, { root: { name: 'B' }, quality: 'major' })).toEqual({
			status: 'unanswered',
			correct: null,
			parts: []
		});
	});

	it('evaluates interval choices and non-frank number inputs', () => {
		expect(evaluateV2Answer(intervalQuestion(), 'perfect-fifth')).toEqual({
			status: 'correct',
			correct: true,
			parts: [{ id: 'interval', correct: true }]
		});
		expect(evaluateV2Answer(intervalQuestion(), 'major-third').status).toBe('incorrect');
		expect(evaluateV2Answer(numberQuestion(), 7)).toEqual({
			status: 'correct',
			correct: true,
			parts: [{ id: 'value', correct: true }]
		});
		expect(evaluateV2Answer(numberQuestion(), 6).status).toBe('incorrect');
		expect(evaluateV2Answer(numberQuestion(), Number.NaN).status).toBe('unanswered');
	});
});

describe('v2 quiz session and hint scoring', () => {
	it('requires a correct answer before advancing and keeps navigation separate', () => {
		const activity = activityWith([noteQuestion(), intervalQuestion()]);
		let session = createV2QuizSession(activity, { seed: 1, questions: activity.pool.questions });
		expect(session.completed).toBe(false);
		expect(canAdvanceV2Quiz(session)).toBe(false);
		expect(() => goToNextV2Question(session)).toThrow(/answered correctly/i);

		session = submitV2QuizAnswer(session, { name: 'F', accidental: 0 });
		expect(getV2QuestionScore(session)).toBe(0);
		expect(canAdvanceV2Quiz(session)).toBe(false);

		session = submitV2QuizAnswer(session, { name: 'F', accidental: 1 });
		expect(canAdvanceV2Quiz(session)).toBe(true);
		expect(getV2QuestionScore(session)).toBe(V2_QUESTION_POINTS);

		session = goToNextV2Question(session);
		expect(getCurrentV2Question(session)?.id).toBe('q-interval');
		session = goToPreviousV2Question(session);
		expect(getCurrentV2Question(session)?.id).toBe('q-note');

		session = goToNextV2Question(session);
		session = submitV2QuizAnswer(session, 'perfect-fifth');
		session = goToNextV2Question(session);
		expect(session.completed).toBe(true);
		expect(getV2QuizSessionScore(session)).toMatchObject({
			score: 200,
			maxScore: 200,
			correct: 2,
			total: 2
		});
	});

	it('subtracts 10 points for a used hint and shows the reduction in the session result', () => {
		const activity = activityWith([noteQuestion(), intervalQuestion()]);
		let session = createV2QuizSession(activity, { seed: 1, questions: activity.pool.questions });
		session = useV2Hint(session);
		// Using the hint twice only charges once.
		session = useV2Hint(session);
		expect(session.states['q-note'].hintUsed).toBe(true);

		session = submitV2QuizAnswer(session, { name: 'F', accidental: 1 });
		expect(getV2QuestionScore(session)).toBe(V2_QUESTION_POINTS - HINT_SCORE_PENALTY);
		session = goToNextV2Question(session);
		session = submitV2QuizAnswer(session, 'perfect-fifth');
		session = goToNextV2Question(session);

		expect(getV2QuizSessionScore(session)).toEqual({
			score: 190,
			maxScore: 200,
			correct: 2,
			total: 2,
			answered: 2
		});

		const data = recordV2QuizSession(
			contentCatalogV2,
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

describe('v2 quiz stats and shared SRS', () => {
	const at1 = '2026-12-24T10:00:00.000Z';
	const at2 = '2026-12-25T10:00:00.000Z';

	it('updates attempts, successes, recent sessions, best score and Topic quiz state on completion', () => {
		const topic = getV2Topic(contentCatalogV2, 'note-names');
		if (!topic) throw new Error('missing pilot topic');
		let session = createV2QuizSession(topic.activity, {
			seed: 2,
			questions: topic.activity.pool.questions
		});
		for (const question of session.questions) {
			const expected = question.expectedAnswer;
			if (expected.type === 'note') {
				const value = expected.value as { name: string; accidental: number };
				session = submitV2QuizAnswer(session, { name: value.name, accidental: value.accidental });
			} else {
				session = submitV2QuizAnswer(session, expected.value);
			}
			session = goToNextV2Question(session);
		}
		const initial = createDefaultUserData('en');
		const afterFirst = recordV2QuizSession(contentCatalogV2, initial, session, at1);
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
		const topic = getV2Topic(contentCatalogV2, 'note-names');
		if (!topic) throw new Error('missing pilot topic');
		const initial = createDefaultUserData('en');
		const question = sessionQuestion('v2-note-e4');
		const wrong = recordV2QuizResult(contentCatalogV2, initial, 'note-names', {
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

		const right = recordV2QuizResult(contentCatalogV2, wrong, 'note-names', {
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
		const session = createV2QuizSession(activity, { seed: 1, questions: activity.pool.questions });
		expect(() =>
			recordV2QuizSession(contentCatalogV2, createDefaultUserData('en'), session, at1)
		).toThrow(/not completed/i);
	});

	it('ships a valid pilot catalog covering note, accidental, interval and chord questions', () => {
		expect(validateCatalogV2(contentCatalogV2)).toEqual([]);
		const flat = contentCatalogV2.topics.flatMap((topic) => topic.activity.pool.questions);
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

function sessionQuestion(id: string): V2Question {
	const found = contentCatalogV2.topics
		.flatMap((topic) => topic.activity.pool.questions)
		.find((question) => question.id === id);
	if (!found) throw new Error(`missing pilot question ${id}`);
	return found;
}
