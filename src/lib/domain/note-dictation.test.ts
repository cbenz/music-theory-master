import { describe, expect, it } from 'vitest';
import {
	createDefaultUserData,
	createQuizSession,
	evaluateAnswer,
	generateQuestions,
	instantiateQuestion,
	recordQuizSession,
	submitQuizAnswer,
	getQuestionScore,
	goToNextQuestion,
	validateQuestionTemplate,
	contentCatalog,
	type GeneratorSpec,
	type QuestionTemplate
} from './index';

const NOTE_DICTATION_GENERATOR: GeneratorSpec = { kind: 'note-dictation' };

const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

function noteDictationTemplate(
	difficulty: (typeof DIFFICULTIES)[number],
	overrides: Partial<QuestionTemplate> = {}
): QuestionTemplate {
	return {
		id: `tpl-note-dictation-${difficulty}`,
		topicId: 'custom',
		generator: NOTE_DICTATION_GENERATOR,
		format: 'construct',
		perception: 'hear',
		production: 'play',
		difficulty,
		representations: ['piano-roll'],
		answerControls: ['note-dictation'],
		promptRepresentation: 'audio',
		...overrides
	};
}

const EXPECTED_DIFFICULTY = {
	easy: { beats: [2, 4], octaves: 1, maxJump: 2 },
	medium: { beats: [4, 8], octaves: 1, maxJump: 4 },
	hard: { beats: [8, 16], octaves: 2, maxJump: 7 }
} as const;

const NATURAL_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;

function naturalDegree(noteId: string): number {
	const match = /^([A-G])(-?\d+)$/.exec(noteId);
	if (!match) throw new Error(`unexpected note id ${noteId}`);
	return (
		Number(match[2]) * 7 + NATURAL_LETTERS.indexOf(match[1] as (typeof NATURAL_LETTERS)[number])
	);
}

function notesOf(question: ReturnType<typeof instantiateQuestion>): string[] {
	const object = question.generated?.object;
	if (!object || object.kind !== 'note-dictation')
		throw new Error('expected note-dictation object');
	return object.notes.map((note) => note.id);
}

describe('note dictation generator', () => {
	it('produces deterministic seeded melodies obeying register, natural-note, length, jump and contour constraints for every difficulty', () => {
		for (const difficulty of DIFFICULTIES) {
			const template = noteDictationTemplate(difficulty);
			const expected = EXPECTED_DIFFICULTY[difficulty];
			const seenDirections = new Set<string>();
			for (let seed = 0; seed < 24; seed += 1) {
				const [first] = generateQuestions(template, { seed, count: 1 });
				const [second] = generateQuestions(template, { seed, count: 1 });
				expect(first).toBeDefined();
				expect(JSON.stringify(first)).toBe(JSON.stringify(second));
				const ids = notesOf(first);
				expect(expected.beats).toContain(ids.length);
				const object = first.generated?.object;
				expect(object?.kind).toBe('note-dictation');
				if (object?.kind === 'note-dictation') {
					expect(object.beats).toBe(ids.length);
				}
				expect(first.parameters?.beats).toBe(ids.length);
				for (const id of ids) {
					expect(id).toMatch(/^[A-G]\d+$/);
					const octave = Number(/(\d+)$/.exec(id)?.[1]);
					expect(octave).toBeGreaterThanOrEqual(4);
					expect(octave).toBeLessThanOrEqual(4 + expected.octaves - 1);
				}
				let sameDirectionRun = 0;
				let lastDirection = 0;
				const melodyDirections = new Set<number>();
				for (let index = 1; index < ids.length; index += 1) {
					const delta = naturalDegree(ids[index]) - naturalDegree(ids[index - 1]);
					expect(Math.abs(delta)).toBeLessThanOrEqual(expected.maxJump);
					if (delta === 0) continue;
					const direction = Math.sign(delta);
					melodyDirections.add(direction);
					seenDirections.add(`${direction}`);
					if (direction === lastDirection) sameDirectionRun += 1;
					else {
						lastDirection = direction;
						sameDirectionRun = 1;
					}
					expect(sameDirectionRun).toBeLessThanOrEqual(2);
				}
				if (ids.length >= 3) expect([...melodyDirections].sort()).toEqual([-1, 1]);
			}
			expect(seenDirections.size).toBeGreaterThan(0);
		}
	});

	it('honours explicit generator constraints and allows repeated notes', () => {
		const template = noteDictationTemplate('easy', {
			id: 'tpl-note-dictation-fixed',
			generator: {
				kind: 'note-dictation',
				constraints: { minNotes: 4, maxNotes: 4, startOctave: 4, octaves: 1, maxJumpDegrees: 0 }
			}
		});
		for (let seed = 0; seed < 6; seed += 1) {
			const question = instantiateQuestion(template, { seed });
			const ids = notesOf(question);
			expect(ids).toHaveLength(4);
			expect(new Set(ids).size).toBe(1);
			expect(question.parameters?.beats).toBe(4);
		}
	});

	it('calibrates an explicit beats constraint and generates the melody across those beats', () => {
		const template = noteDictationTemplate('easy', {
			id: 'tpl-note-dictation-beats',
			generator: { kind: 'note-dictation', constraints: { beats: 8 } }
		});
		for (let seed = 0; seed < 6; seed += 1) {
			const question = instantiateQuestion(template, { seed });
			expect(notesOf(question)).toHaveLength(8);
			expect(question.parameters?.beats).toBe(8);
			const object = question.generated?.object;
			if (object?.kind === 'note-dictation') expect(object.beats).toBe(8);
		}
	});
});

describe('note dictation template validation', () => {
	it('accepts coherent note-dictation templates for every difficulty', () => {
		for (const difficulty of DIFFICULTIES) {
			expect(validateQuestionTemplate(noteDictationTemplate(difficulty))).toEqual([]);
		}
	});

	it('rejects incoherent generator, answer control, prompt and representation combinations', () => {
		const codesFor = (overrides: Partial<QuestionTemplate>) =>
			validateQuestionTemplate(noteDictationTemplate('easy', overrides)).map((issue) => issue.code);

		expect(codesFor({ promptRepresentation: undefined })).toContain(
			'missing-prompt-representation'
		);
		expect(codesFor({ promptRepresentation: 'keyboard' })).toContain(
			'incompatible-prompt-representation'
		);
		expect(codesFor({ timing: 'memory' })).toContain('unsupported-dictation-timing');
		expect(codesFor({ promptAudio: false })).toContain('incompatible-prompt-audio');
		expect(codesFor({ promptRepresentation: 'not-a-representation' as never })).toContain(
			'invalid-prompt-representation'
		);
		expect(codesFor({ representations: ['keyboard'] })).toEqual(
			expect.arrayContaining(['incompatible-answer-control-representation'])
		);
		expect(codesFor({ representations: ['piano-roll', 'staff'] })).toContain(
			'invalid-representation-combination'
		);
		expect(codesFor({ answerControls: ['note-builder'] })).toEqual(
			expect.arrayContaining(['incompatible-answer-control'])
		);
		expect(codesFor({ format: 'identify' })).toEqual(
			expect.arrayContaining(['incompatible-question-format'])
		);
		expect(codesFor({ perception: 'read' })).toContain('incoherent-classification');
		expect(codesFor({ production: 'name' })).toContain('incoherent-classification');
		expect(
			codesFor({
				generator: { kind: 'note-dictation', constraints: { octaves: 2 } }
			})
		).toContain('incoherent-dictation-difficulty');
		expect(
			codesFor({
				generator: { kind: 'note-dictation', constraints: { maxJumpDegrees: 5 } }
			})
		).toContain('incoherent-dictation-difficulty');
		expect(
			codesFor({
				generator: { kind: 'note-dictation', constraints: { minNotes: 2, maxNotes: 3 } }
			})
		).toContain('incoherent-dictation-difficulty');
		expect(
			codesFor({
				generator: { kind: 'note-dictation', constraints: { octaves: 3 } }
			})
		).toContain('invalid-dictation-octaves');
		expect(
			codesFor({
				generator: { kind: 'note-dictation', constraints: { minNotes: 6, maxNotes: 4 } }
			})
		).toContain('invalid-dictation-range');
		expect(
			codesFor({
				generator: { kind: 'note-dictation', constraints: { beats: 1 } }
			})
		).toContain('invalid-dictation-beats');
		expect(
			codesFor({
				generator: { kind: 'note-dictation', constraints: { beats: 8.5 } }
			})
		).toContain('invalid-dictation-beats');
	});
});

describe('note dictation Question evaluation and Quiz/SRS lifecycle', () => {
	it('generates an ordinary Question with audio prompt, pitched piano-roll answer and sequence expected answer', () => {
		const question = instantiateQuestion(noteDictationTemplate('easy'), { seed: 5 });
		expect(question.representations).toEqual(['piano-roll']);
		expect(question.promptRepresentation).toBe('audio');
		expect(question.answerControl).toBe('note-dictation');
		expect(question.statement.messageKey).toBe('generated_prompt_note_dictation');
		expect(question.expectedAnswer.type).toBe('note-dictation');
		const expectedIds = question.expectedAnswer.value as string[];
		expect(expectedIds).toEqual(notesOf(question));
		expect(question.typeLabel).toEqual({
			object: 'note-dictation',
			perception: 'hear',
			production: 'play',
			format: 'construct'
		});
	});

	it('evaluates only the ordered pitched sequence and ignores positions and durations', () => {
		const question = instantiateQuestion(
			noteDictationTemplate('easy', {
				generator: { kind: 'note-dictation', constraints: { beats: 4 } }
			}),
			{ seed: 8 }
		);
		const expected = question.expectedAnswer.value as string[];
		expect(evaluateAnswer(question, expected).status).toBe('correct');
		expect(evaluateAnswer(question, [...expected].reverse()).status).toBe('incorrect');
		expect(evaluateAnswer(question, expected.slice(0, -1)).status).toBe('incorrect');
		expect(evaluateAnswer(question, []).status).toBe('unanswered');

		const events = expected.map((noteId, index) => ({
			noteId,
			start: index * 3.5 + 0.25,
			duration: 0.5 + index
		}));
		expect(evaluateAnswer(question, events).status).toBe('correct');
		const wrongPitch = events.map((event, index) =>
			index === 1 ? { ...event, noteId: event.noteId === 'C4' ? 'D4' : 'C4' } : event
		);
		expect(evaluateAnswer(question, wrongPitch).status).toBe('incorrect');
		const reversedEvents = [...events]
			.reverse()
			.map((event, index) => ({ ...event, start: index, duration: 1 }));
		expect(evaluateAnswer(question, reversedEvents).status).toBe('incorrect');
	});

	it('integrates with the Quiz lifecycle, retry and SRS review recording', () => {
		const questions = generateQuestions(
			noteDictationTemplate('easy', {
				generator: { kind: 'note-dictation', constraints: { beats: 4 } }
			}),
			{ seed: 12, count: 2 }
		);
		const activity = {
			id: 'activity-dictation',
			topicId: 'note-names',
			layer: 'cultural' as const,
			requiresNotation: false,
			tutorial: { steps: [] },
			pool: { questions }
		};
		const question = questions[0];
		const expected = question.expectedAnswer.value as string[];
		let session = createQuizSession(activity, { seed: 1 });
		session = { ...session, questions: [question] };
		session = { ...session, states: { [question.id]: session.states[question.id] } };
		const wrong = [...expected].reverse();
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
