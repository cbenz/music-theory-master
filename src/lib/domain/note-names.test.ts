import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	createNote,
	createQuizSession,
	generateQuizQuestions,
	getActivity,
	getQuestionGenerator,
	getTopicActivities,
	noteFromId,
	notesInOctave,
	quizGeneratorKey,
	resolveRepresentation,
	validateCatalog,
	answerCurrentQuestion,
	getQuizSessionScore,
	type ConstructNotePayload,
	type ContentCatalog,
	type IdentifyNotePayload,
	type Question,
	type QuizActivity,
	type RepresentationSpec,
	type Topic,
	type TutorialActivity
} from './index';

function getQuiz(id: string): QuizActivity {
	const activity = getActivity(contentCatalog, id);
	if (!activity || activity.kind !== 'quiz') throw new Error(`expected quiz ${id}`);
	return activity;
}

function getTutorial(id: string): TutorialActivity {
	const activity = getActivity(contentCatalog, id);
	if (!activity || activity.kind !== 'tutorial') throw new Error(`expected tutorial ${id}`);
	return activity;
}

function identifyPayload(question: Question): IdentifyNotePayload {
	return question.statement.payload as IdentifyNotePayload;
}

function constructPayload(question: Question): ConstructNotePayload {
	return question.statement.payload as ConstructNotePayload;
}

describe('note names domain basics', () => {
	it('builds notes with pitch class, frequency, degree and solfège', () => {
		const c4 = createNote('C', 4);
		expect(c4).toMatchObject({
			id: 'C4',
			name: 'C',
			octave: 4,
			pitchClass: 0,
			midi: 60,
			degree: 1,
			solfege: 'do'
		});
		expect(c4.frequencyHz).toBeCloseTo(261.63, 1);
		expect(createNote('A', 4).frequencyHz).toBeCloseTo(440, 5);
		expect(notesInOctave(4).map((note) => note.name)).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
		expect(noteFromId('G4')).toMatchObject({ name: 'G', octave: 4, degree: 5, solfege: 'sol' });
		expect(noteFromId('H4')).toBeUndefined();
	});
});

describe('Notes & notation catalog slice', () => {
	it('extends the note-names tutorial with note blocks and representation choices', () => {
		const tutorial = getTutorial('tutorial-note-names');
		expect(tutorial.topicId).toBe('note-names');
		expect(tutorial.requiresNotation).toBe(false);
		expect(tutorial.representations).toEqual({
			default: 'staff',
			allowed: ['staff', 'keyboard', 'degrees']
		});
		expect(tutorial.steps.length).toBeGreaterThanOrEqual(3);
		expect(
			tutorial.steps.flatMap((step) => step.blocks).some((block) => block.kind === 'note')
		).toBe(true);
		expect(getTopicActivities(contentCatalog, 'note-names')).toContain(tutorial);
	});

	it('ships the note-names explorer under the note-names topic', () => {
		const activity = getActivity(contentCatalog, 'explore-note-names');
		expect(activity).toMatchObject({
			kind: 'explore',
			id: 'explore-note-names',
			topicId: 'note-names',
			toolId: 'note-names',
			layer: 'cultural',
			tradition: 'western-common-practice',
			requiresNotation: false,
			representations: {
				default: 'keyboard',
				allowed: ['keyboard', 'staff', 'degrees']
			}
		});
	});

	it('ships identify and construct quizzes under note-names with non-notation fallback', () => {
		const identify = getQuiz('quiz-note-names-identify-1');
		const construct = getQuiz('quiz-note-names-construct-1');
		expect(identify).toMatchObject({
			topicId: 'note-names',
			skill: 'identify',
			level: 1,
			requiresNotation: false,
			representations: {
				default: 'keyboard',
				allowed: ['keyboard', 'staff', 'degrees', 'piano-roll', 'fretboard']
			}
		});
		expect(construct).toMatchObject({
			topicId: 'note-names',
			skill: 'construct',
			level: 1,
			requiresNotation: false,
			representations: {
				default: 'keyboard',
				allowed: ['keyboard', 'staff', 'degrees', 'piano-roll', 'fretboard']
			}
		});
		expect(getTopicActivities(contentCatalog, 'note-names')).toEqual(
			expect.arrayContaining([identify, construct])
		);
	});

	it('explicitly marks the staff-reading quiz as notation-dependent', () => {
		const staffQuiz = getQuiz('quiz-note-names-identify-2');
		expect(staffQuiz).toMatchObject({
			topicId: 'note-names',
			skill: 'identify',
			level: 2,
			requiresNotation: true,
			representations: { default: 'staff', allowed: ['staff'] }
		});
		expect(validateCatalog(contentCatalog)).toEqual([]);
	});

	it('registers deterministic generators for identify and construct', () => {
		expect(getQuiz('quiz-note-names-identify-1').generator).toBe(
			getQuestionGenerator(quizGeneratorKey('note-names', 'identify', 1))
		);
		expect(getQuiz('quiz-note-names-construct-1').generator).toBe(
			getQuestionGenerator(quizGeneratorKey('note-names', 'construct', 1))
		);
		expect(getQuiz('quiz-note-names-identify-2').generator).toBe(
			getQuestionGenerator(quizGeneratorKey('note-names', 'identify', 2))
		);
	});
});

describe('Representation contract validation', () => {
	const topic: Topic = { id: 't', title: 'Topic', layers: [] };
	const catalog = (activities: ContentCatalog['activities']): ContentCatalog => ({
		topics: [topic],
		activities
	});
	const tutorial = (overrides: Partial<TutorialActivity> = {}): TutorialActivity => ({
		kind: 'tutorial',
		id: 'tutorial',
		topicId: 't',
		layer: 'physical',
		level: 1,
		steps: [{ id: 'step', blocks: [] }],
		representations: { default: 'audio', allowed: ['audio'] },
		requiresNotation: false,
		...overrides
	});
	const quiz = (overrides: Partial<QuizActivity> = {}): QuizActivity => ({
		kind: 'quiz',
		id: 'quiz',
		topicId: 't',
		layer: 'physical',
		skill: 'identify',
		level: 1,
		generator: () => [],
		representations: { default: 'keyboard', allowed: ['keyboard', 'staff'] },
		requiresNotation: false,
		...overrides
	});

	it('rejects a tutorial or quiz that does not require notation but only allows staff', () => {
		const codes = validateCatalog(
			catalog([
				tutorial({
					id: 'staff-tutorial',
					representations: { default: 'staff', allowed: ['staff'] }
				}),
				quiz({
					id: 'staff-quiz',
					representations: { default: 'staff', allowed: ['staff'] }
				})
			])
		).map((issue) => issue.code);
		expect(codes.filter((code) => code === 'missing-non-staff-representation')).toHaveLength(2);
	});

	it('accepts a notation-dependent tutorial or quiz with staff only', () => {
		expect(
			validateCatalog(
				catalog([
					tutorial({
						id: 'notation-tutorial',
						requiresNotation: true,
						representations: { default: 'staff', allowed: ['staff'] }
					}),
					quiz({
						id: 'notation-quiz',
						requiresNotation: true,
						representations: { default: 'staff', allowed: ['staff'] }
					})
				])
			)
		).toEqual([]);
	});

	it('rejects a default representation outside the allowed set and unknown representations', () => {
		const codes = validateCatalog(
			catalog([
				tutorial({
					id: 'bad-default',
					representations: { default: 'staff', allowed: ['keyboard'] }
				}),
				quiz({
					id: 'bad-representation',
					representations: {
						default: 'keyboard',
						allowed: ['keyboard', 'theremin' as never]
					}
				})
			])
		).map((issue) => issue.code);
		expect(codes).toContain('invalid-representation-default');
		expect(codes).toContain('invalid-representation');
	});

	it('resolves the effective representation with non-staff fallback when staff is hidden', () => {
		const spec: RepresentationSpec = {
			default: 'staff',
			allowed: ['staff', 'keyboard', 'degrees']
		};
		expect(resolveRepresentation(spec)).toBe('staff');
		expect(resolveRepresentation(spec, { preferred: 'degrees' })).toBe('degrees');
		expect(resolveRepresentation(spec, { preferred: 'audio' as never })).toBe('staff');
		expect(resolveRepresentation(spec, { hideStaff: true })).toBe('keyboard');
		expect(resolveRepresentation(spec, { hideStaff: true, preferred: 'staff' })).toBe('keyboard');
		expect(resolveRepresentation(spec, { hideStaff: true, requiresNotation: true })).toBe('staff');
	});
});

describe('Notes & notation question generation', () => {
	it('generates reproducible identify-note Questions with expected answer, layer and representations', () => {
		const quiz = getQuiz('quiz-note-names-identify-1');
		const questions = generateQuizQuestions(quiz, { seed: 42 });
		expect(questions).toHaveLength(4);
		expect(generateQuizQuestions(quiz, { seed: 42 })).toEqual(questions);
		expect(generateQuizQuestions(quiz, { seed: 43 })).not.toEqual(questions);
		expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);

		for (const question of questions) {
			expect(question).toMatchObject({
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				skill: 'identify',
				statement: { representation: 'keyboard' },
				representations: {
					default: 'keyboard',
					allowed: ['keyboard', 'staff', 'degrees', 'piano-roll', 'fretboard']
				}
			});
			expect(question.statement.text).toBeTruthy();
			expect(question.expectedAnswer.type).toBe('note-name');
			const payload = identifyPayload(question);
			expect(payload.kind).toBe('identify-note');
			expect(notesInOctave(4).map((note) => note.name)).toContain(question.expectedAnswer.value);
			expect(question.expectedAnswer.value).toBe(payload.note.name);
			expect(payload.options).toHaveLength(7);
			expect(payload.options.map((option) => option.id)).toContain(
				String(question.expectedAnswer.value)
			);
			expect(payload.note.frequencyHz).toBeGreaterThan(0);
		}
	});

	it('generates reproducible construct-note Questions that target a clickable note id', () => {
		const quiz = getQuiz('quiz-note-names-construct-1');
		const questions = generateQuizQuestions(quiz, { seed: 7, count: 3 });
		expect(questions).toHaveLength(3);
		expect(generateQuizQuestions(quiz, { seed: 7, count: 3 })).toEqual(questions);

		for (const question of questions) {
			expect(question).toMatchObject({
				topicId: 'note-names',
				layer: 'cultural',
				tradition: 'western-common-practice',
				skill: 'construct',
				statement: { representation: 'keyboard' }
			});
			expect(question.expectedAnswer.type).toBe('note-position');
			const payload = constructPayload(question);
			expect(payload.kind).toBe('construct-note');
			expect(question.expectedAnswer.value).toBe(payload.target.id);
			expect(payload.choices.map((note) => note.id)).toContain(
				String(question.expectedAnswer.value)
			);
		}
	});

	it('uses staff only for the notation-dependent identify level 2 quiz', () => {
		const quiz = getQuiz('quiz-note-names-identify-2');
		const [question] = generateQuizQuestions(quiz, { seed: 5, count: 1 });
		expect(question.representations).toEqual({ default: 'staff', allowed: ['staff'] });
		expect(question.statement.representation).toBe('staff');
		expect(identifyPayload(question).note.octave).toBe(4);
	});

	it('scores note-name and note-position answers through the quiz session', () => {
		const identify = getQuiz('quiz-note-names-identify-1');
		const session = createQuizSession(identify, { seed: 12, count: 2 });
		let current = session;
		for (let index = 0; index < 2; index += 1) {
			const question = current.questions[current.currentIndex];
			current = answerCurrentQuestion(current, question.expectedAnswer.value);
		}
		expect(current.completed).toBe(true);
		expect(getQuizSessionScore(current)).toEqual({ score: 2, total: 2 });

		const construct = getQuiz('quiz-note-names-construct-1');
		const constructSession = createQuizSession(construct, { seed: 12, count: 2 });
		let next = constructSession;
		for (let index = 0; index < 2; index += 1) {
			next = answerCurrentQuestion(next, next.questions[next.currentIndex].expectedAnswer.value);
		}
		expect(getQuizSessionScore(next)).toEqual({ score: 2, total: 2 });
	});
});
