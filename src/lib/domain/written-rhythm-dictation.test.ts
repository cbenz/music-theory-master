import { describe, expect, it } from 'vitest';
import {
	createDefaultUserData,
	createQuizSession,
	evaluateAnswer,
	generateQuestions,
	goToNextQuestion,
	instantiateQuestion,
	recordQuizSession,
	submitQuizAnswer,
	getQuestionScore,
	validateQuestionTemplate,
	contentCatalog,
	type GeneratorSpec,
	type QuestionTemplate,
	type WrittenRhythmDictationEvent
} from './index';

const WRITTEN_RHYTHM_GENERATOR: GeneratorSpec = { kind: 'written-rhythm-dictation' };

const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

function writtenRhythmTemplate(
	difficulty: (typeof DIFFICULTIES)[number],
	overrides: Partial<QuestionTemplate> = {}
): QuestionTemplate {
	return {
		id: `tpl-written-rhythm-dictation-${difficulty}`,
		topicId: 'custom',
		generator: WRITTEN_RHYTHM_GENERATOR,
		format: 'construct',
		perception: 'hear',
		production: 'play',
		difficulty,
		representations: ['piano-roll'],
		answerControls: ['written-rhythm-dictation'],
		promptRepresentation: 'audio',
		...overrides
	};
}

function valuesOf(question: ReturnType<typeof instantiateQuestion>) {
	const object = question.generated?.object;
	if (!object || object.kind !== 'written-rhythm-dictation') {
		throw new Error('expected written-rhythm-dictation object');
	}
	return object.values;
}

function eventsOf(question: ReturnType<typeof instantiateQuestion>) {
	return question.expectedAnswer.value as WrittenRhythmDictationEvent[];
}

const EXPECTED_BEATS = { easy: 4, medium: 4, hard: 8 } as const;

describe('written rhythm dictation generator', () => {
	it('produces deterministic seeded quarter and half rhythms summing exactly to the difficulty budget', () => {
		for (const difficulty of DIFFICULTIES) {
			const template = writtenRhythmTemplate(difficulty);
			const budget = EXPECTED_BEATS[difficulty];
			const seenSequences = new Set<string>();
			for (let seed = 0; seed < 24; seed += 1) {
				const [first] = generateQuestions(template, { seed, count: 1 });
				const [second] = generateQuestions(template, { seed, count: 1 });
				expect(first).toBeDefined();
				expect(JSON.stringify(first)).toBe(JSON.stringify(second));
				const values = valuesOf(first);
				expect(values.length).toBeGreaterThanOrEqual(2);
				for (const value of values) {
					expect(['quarter', 'half']).toContain(value.value);
					expect(value.dots).toBeUndefined();
					expect(value.triplet).toBeUndefined();
				}
				const totalBeats = values.reduce(
					(total, value) => total + (value.value === 'half' ? 2 : 1),
					0
				);
				expect(totalBeats).toBe(budget);
				seenSequences.add(values.map((value) => value.value).join('-'));
			}
			expect(seenSequences.size).toBeGreaterThan(1);
		}
	});

	it('honours explicit generator constraints and stays deterministic', () => {
		const template = writtenRhythmTemplate('easy', {
			id: 'tpl-written-rhythm-fixed',
			generator: {
				kind: 'written-rhythm-dictation',
				constraints: { beats: 4, values: ['half'] }
			}
		});
		for (let seed = 0; seed < 6; seed += 1) {
			const question = instantiateQuestion(template, { seed });
			expect(valuesOf(question).map((value) => value.value)).toEqual(['half', 'half']);
		}
	});
});

describe('written rhythm dictation template validation', () => {
	it('accepts coherent written-rhythm-dictation templates for every difficulty', () => {
		for (const difficulty of DIFFICULTIES) {
			expect(validateQuestionTemplate(writtenRhythmTemplate(difficulty))).toEqual([]);
		}
	});

	it('rejects incoherent generator, answer control, prompt and representation combinations', () => {
		const codesFor = (overrides: Partial<QuestionTemplate>) =>
			validateQuestionTemplate(writtenRhythmTemplate('easy', overrides)).map((issue) => issue.code);

		expect(codesFor({ promptRepresentation: undefined })).toContain(
			'missing-prompt-representation'
		);
		expect(codesFor({ promptRepresentation: 'keyboard' })).toContain(
			'incompatible-prompt-representation'
		);
		expect(codesFor({ representations: ['keyboard'] })).toEqual(
			expect.arrayContaining(['incompatible-answer-control-representation'])
		);
		expect(codesFor({ representations: ['piano-roll', 'staff'] })).toContain(
			'invalid-representation-combination'
		);
		expect(codesFor({ answerControls: ['note-dictation'] })).toEqual(
			expect.arrayContaining(['incompatible-answer-control'])
		);
		expect(codesFor({ format: 'identify' })).toEqual(
			expect.arrayContaining(['incompatible-question-format'])
		);
		expect(codesFor({ perception: 'read' })).toContain('incoherent-classification');
		expect(codesFor({ production: 'name' })).toContain('incoherent-classification');
		expect(
			codesFor({ generator: { kind: 'written-rhythm-dictation', constraints: { beats: 8 } } })
		).toContain('incoherent-dictation-difficulty');
		expect(
			codesFor({
				generator: {
					kind: 'written-rhythm-dictation',
					constraints: { values: ['eighth'] }
				}
			})
		).toContain('invalid-dictation-values');
		expect(
			codesFor({
				generator: {
					kind: 'written-rhythm-dictation',
					constraints: { values: [] }
				}
			})
		).toContain('empty-constraint-list');
		expect(
			codesFor({
				generator: {
					kind: 'written-rhythm-dictation',
					constraints: { beats: 4.5 }
				}
			})
		).toContain('invalid-dictation-beats');
	});
});

describe('written rhythm dictation Question evaluation and Quiz/SRS lifecycle', () => {
	it('generates an ordinary Question with audio prompt, rhythm piano-roll answer and start/duration expected answer', () => {
		const question = instantiateQuestion(writtenRhythmTemplate('hard'), { seed: 5 });
		expect(question.representations).toEqual(['piano-roll']);
		expect(question.promptRepresentation).toBe('audio');
		expect(question.answerControl).toBe('written-rhythm-dictation');
		expect(question.statement.messageKey).toBe('generated_prompt_written_rhythm_dictation');
		expect(question.expectedAnswer.type).toBe('written-rhythm-dictation');
		const values = valuesOf(question);
		let start = 0;
		const expected = values.map((value) => {
			const duration = value.value === 'half' ? 2 : 1;
			const event = { start, duration };
			start += duration;
			return event;
		});
		expect(eventsOf(question)).toEqual(expected);
		expect(question.typeLabel).toEqual({
			object: 'written-rhythm-dictation',
			perception: 'hear',
			production: 'play',
			format: 'construct'
		});
	});

	it('evaluates exact starts and durations on the beat grid', () => {
		const question = instantiateQuestion(writtenRhythmTemplate('easy'), { seed: 8 });
		const expected = eventsOf(question);
		expect(evaluateAnswer(question, expected).status).toBe('correct');
		expect(
			evaluateAnswer(
				question,
				[...expected].reverse().map((event, index) => ({
					...event,
					start: index === 0 ? 0 : expected[expected.length - 1 - index].start
				}))
			).status
		).toBe('incorrect');
		expect(evaluateAnswer(question, expected.slice(0, -1)).status).toBe('incorrect');
		expect(
			evaluateAnswer(question, [
				{ ...expected[0], duration: expected[0].duration === 1 ? 2 : 1 },
				...expected.slice(1)
			]).status
		).toBe('incorrect');
		expect(
			evaluateAnswer(
				question,
				expected.map((event, index) =>
					index === expected.length - 1 ? { ...event, start: event.start + 0.5 } : event
				)
			).status
		).toBe('incorrect');
		expect(
			evaluateAnswer(question, [...expected, { start: expected.at(-1)!.start + 2, duration: 1 }])
				.status
		).toBe('incorrect');
		expect(evaluateAnswer(question, []).status).toBe('unanswered');
		expect(evaluateAnswer(question, undefined).status).toBe('unanswered');
		expect(evaluateAnswer(question, { events: expected }).status).toBe('correct');
	});

	it('integrates with the Quiz lifecycle, retry and SRS review recording', () => {
		const questions = generateQuestions(writtenRhythmTemplate('easy'), { seed: 12, count: 2 });
		const activity = {
			id: 'activity-dictation',
			topicId: 'note-names',
			layer: 'cultural' as const,
			requiresNotation: false,
			tutorial: { steps: [] },
			pool: { questions }
		};
		const question = questions[0];
		const expected = eventsOf(question);
		const wrong = expected.map((event) =>
			event === expected[0] ? { ...event, duration: event.duration === 1 ? 2 : 1 } : event
		);
		let session = createQuizSession(activity, { seed: 1 });
		session = { ...session, questions: [question] };
		session = { ...session, states: { [question.id]: session.states[question.id] } };
		session = submitQuizAnswer(session, wrong);
		expect(session.states[question.id]?.firstEvaluation?.correct).toBe(false);
		expect(getQuestionScore(session, question.id)).toBe(0);
		session = submitQuizAnswer(session, expected);
		expect(session.states[question.id]?.evaluation.correct).toBe(true);
		expect(session.states[question.id]?.firstEvaluation?.correct).toBe(false);
		session = goToNextQuestion(session);
		expect(session.completed).toBe(true);

		const data = createDefaultUserData('en');
		const recorded = recordQuizSession(
			contentCatalog,
			data,
			{ ...session, scope: 'topic', topicId: 'note-names' },
			'2026-12-21T10:00:00.000Z'
		);
		expect(recorded.reviewItems.some((item) => item.question.id === question.id)).toBe(true);
		expect(recorded.questionSrs[question.id]).toBeDefined();
	});
});
