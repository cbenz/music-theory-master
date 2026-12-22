import { describe, expect, it } from 'vitest';
import { buildChord, identifyChord, invertChord, spellChord } from './index';

describe('chord spelling', () => {
	it('spells major, minor, diminished and augmented triads with the correct letters', () => {
		expect(spellChord('C', 'major').map((note) => note.name)).toEqual(['C', 'E', 'G']);
		expect(spellChord('A', 'minor').map((note) => note.name)).toEqual(['A', 'C', 'E']);
		expect(spellChord('B', 'diminished').map((note) => note.name)).toEqual(['B', 'D', 'F']);
		expect(spellChord('F', 'augmented').map((note) => note.name)).toEqual(['F', 'A', 'C#']);
		expect(spellChord('C#', 'major').map((note) => note.name)).toEqual(['C#', 'E#', 'G#']);
		expect(spellChord('Bb', 'minor').map((note) => note.name)).toEqual(['Bb', 'Db', 'F']);
	});

	it('spells major7, dominant7, minor7 and half-diminished7 seventh chords', () => {
		expect(spellChord('C', 'major7').map((note) => note.name)).toEqual(['C', 'E', 'G', 'B']);
		expect(spellChord('G', 'dominant7').map((note) => note.name)).toEqual(['G', 'B', 'D', 'F']);
		expect(spellChord('D', 'minor7').map((note) => note.name)).toEqual(['D', 'F', 'A', 'C']);
		expect(spellChord('B', 'half-diminished7').map((note) => note.name)).toEqual([
			'B',
			'D',
			'F',
			'A'
		]);
	});

	it('builds notes with stable ids, display spellings, midi and frequencies', () => {
		const chord = buildChord('C', 'major');
		expect(chord.symbol).toBe('C');
		expect(chord.notes.map((note) => note.id)).toEqual(['C4', 'E4', 'G4']);
		expect(chord.notes.map((note) => note.spelling)).toEqual(['C', 'E', 'G']);
		expect(chord.notes.map((note) => note.midi)).toEqual([60, 64, 67]);
		expect(chord.notes[1].frequencyHz).toBeCloseTo(329.63, 1);
		expect(chord.notes.map((note) => note.chordDegree)).toEqual([1, 3, 5]);

		const sharp = buildChord('F', 'augmented');
		expect(sharp.notes.map((note) => note.spelling)).toEqual(['F', 'A', 'C♯']);
		expect(sharp.notes.map((note) => note.id)).toEqual(['F4', 'A4', 'C#5']);
		expect(sharp.notes.map((note) => note.midi)).toEqual([65, 69, 73]);
	});

	it('builds every explorer root and chord type with valid spelling and inversion round-trip', () => {
		for (const root of ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) {
			for (const type of [
				'major',
				'minor',
				'diminished',
				'augmented',
				'major7',
				'dominant7',
				'minor7',
				'half-diminished7'
			] as const) {
				const chord = buildChord(root, type);
				expect(chord.notes).toHaveLength(chord.family === 'triad' ? 3 : 4);
				expect(chord.inversionNotes.map((note) => note.id)).toEqual(
					chord.notes.map((note) => note.id)
				);
				for (let inversion = 0; inversion < chord.notes.length; inversion += 1) {
					const inverted = invertChord(chord, inversion);
					expect(identifyChord(inverted.inversionNotes)).toMatchObject({
						root: chord.root,
						type,
						inversion
					});
				}
			}
		}
	});

	it('spells common chord symbols', () => {
		expect(buildChord('G', 'dominant7').symbol).toBe('G7');
		expect(buildChord('D', 'minor7').symbol).toBe('Dm7');
		expect(buildChord('C', 'major7').symbol).toBe('Cmaj7');
		expect(buildChord('B', 'half-diminished7').symbol).toBe('Bm7b5');
		expect(buildChord('F', 'diminished').symbol).toBe('Fdim');
		expect(buildChord('C', 'augmented').symbol).toBe('Caug');
	});
});

describe('chord inversions', () => {
	it('rotates triads through root, first and second inversion', () => {
		const root = buildChord('C', 'major', 0);
		const first = invertChord(root, 1);
		const second = invertChord(root, 2);

		expect(root.inversionNotes.map((note) => note.id)).toEqual(['C4', 'E4', 'G4']);
		expect(first.inversion).toBe(1);
		expect(first.inversionNotes.map((note) => note.id)).toEqual(['E4', 'G4', 'C5']);
		expect(second.inversion).toBe(2);
		expect(second.inversionNotes.map((note) => note.id)).toEqual(['G4', 'C5', 'E5']);
		expect(first.inversionNotes[0].spelling).toBe('E');
		expect(first.root).toBe('C');
		expect(first.type).toBe('major');
	});

	it('rotates seventh chords through three inversions', () => {
		const root = buildChord('C', 'major7', 0);
		expect(root.inversionNotes.map((note) => note.id)).toEqual(['C4', 'E4', 'G4', 'B4']);
		expect(invertChord(root, 1).inversionNotes.map((note) => note.id)).toEqual([
			'E4',
			'G4',
			'B4',
			'C5'
		]);
		expect(invertChord(root, 2).inversionNotes.map((note) => note.id)).toEqual([
			'G4',
			'B4',
			'C5',
			'E5'
		]);
		expect(invertChord(root, 3).inversionNotes.map((note) => note.id)).toEqual([
			'B4',
			'C5',
			'E5',
			'G5'
		]);
	});

	it('rejects inversions outside the chord size', () => {
		const triad = buildChord('C', 'minor');
		expect(() => invertChord(triad, 3)).toThrow(/inversion/i);
		expect(() => buildChord('C', 'major7', 4)).toThrow(/inversion/i);
	});
});

describe('chord identification from notes', () => {
	it('identifies root position and inverted triads from spelled notes', () => {
		const major = identifyChord(['C4', 'E4', 'G4']);
		expect(major).toMatchObject({
			root: 'C',
			type: 'major',
			inversion: 0,
			symbol: 'C'
		});

		const firstInversion = identifyChord(['E4', 'G4', 'C5']);
		expect(firstInversion).toMatchObject({
			root: 'C',
			type: 'major',
			inversion: 1,
			symbol: 'C'
		});

		const minor = identifyChord(['A4', 'C5', 'E5']);
		expect(minor).toMatchObject({ root: 'A', type: 'minor', inversion: 0 });
		expect(identifyChord(['G4', 'C5', 'E5'])).toMatchObject({
			root: 'C',
			type: 'major',
			inversion: 2
		});
	});

	it('identifies seventh chords and their inversions, including enharmonic spelling', () => {
		expect(identifyChord(['G4', 'B4', 'D5', 'F5'])).toMatchObject({
			root: 'G',
			type: 'dominant7',
			inversion: 0
		});
		expect(identifyChord(['D5', 'F5', 'G5', 'B5'])).toMatchObject({
			root: 'G',
			type: 'dominant7',
			inversion: 2
		});
		expect(identifyChord(['B4', 'D5', 'F5', 'A5'])).toMatchObject({
			root: 'B',
			type: 'half-diminished7',
			inversion: 0
		});
		expect(identifyChord(['C#4', 'E#4', 'G#4'])).toMatchObject({
			root: 'C#',
			type: 'major',
			inversion: 0
		});
	});

	it('returns undefined for notes that do not form a supported chord', () => {
		expect(identifyChord(['C4', 'D4', 'E4'])).toBeUndefined();
		expect(identifyChord(['C4', 'E4'])).toBeUndefined();
	});

	it('round-trips every chord type and inversion through identifyChord', () => {
		const cases = [
			['C', 'major'],
			['A', 'minor'],
			['B', 'diminished'],
			['F', 'augmented'],
			['C', 'major7'],
			['G', 'dominant7'],
			['D', 'minor7'],
			['B', 'half-diminished7']
		] as const;

		for (const [root, type] of cases) {
			const chord = buildChord(root, type);
			for (let inversion = 0; inversion < chord.notes.length; inversion += 1) {
				const inverted = invertChord(chord, inversion);
				const identified = identifyChord(inverted.inversionNotes);
				expect(identified).toMatchObject({ root, type, inversion });
			}
		}
	});
});

import {
	answerCurrentQuestion,
	contentCatalog,
	createDefaultUserData,
	createQuizSession,
	deriveTopicProgress,
	generateQuizQuestions,
	getActivity,
	getActivitySeries,
	getCurrentQuizQuestion,
	getProgress,
	getQuestionGenerator,
	getQuizSessionScore,
	getTopicActivities,
	getTopicScopeActivities,
	isAnswerCorrect,
	isTopicDone,
	quizGeneratorKey,
	recordExploreVisit,
	recordQuizSession,
	recordTutorialStep,
	skipMiniQuiz,
	validateCatalog,
	type ConstructChordPayload,
	type FixChordPayload,
	type IdentifyChordPayload,
	type Question,
	type QuizActivity,
	type TutorialActivity
} from './index';

function getChordQuiz(id: string): QuizActivity {
	const activity = getActivity(contentCatalog, id);
	if (!activity || activity.kind !== 'quiz') throw new Error(`expected quiz ${id}`);
	return activity;
}

function getChordTutorial(): TutorialActivity {
	const activity = getActivity(contentCatalog, 'tutorial-chords');
	if (!activity || activity.kind !== 'tutorial') throw new Error('expected chords tutorial');
	return activity;
}

function identifyChordPayload(question: Question): IdentifyChordPayload {
	return question.statement.payload as IdentifyChordPayload;
}

function constructChordPayload(question: Question): ConstructChordPayload {
	return question.statement.payload as ConstructChordPayload;
}

function fixChordPayload(question: Question): FixChordPayload {
	return question.statement.payload as FixChordPayload;
}

describe('Chords catalog slice', () => {
	it('ships a Tutorial, an Explore tool and identify/construct/fix Quizzes in the Chords scope', () => {
		const activities = getTopicActivities(contentCatalog, 'chords');
		const tutorial = getChordTutorial();
		const explore = getActivity(contentCatalog, 'explore-chords');
		expect(tutorial).toMatchObject({
			kind: 'tutorial',
			topicId: 'chords',
			layer: 'cultural',
			tradition: 'western-common-practice',
			level: 1,
			requiresNotation: false
		});
		expect(tutorial.steps.length).toBeGreaterThanOrEqual(3);
		expect(explore).toMatchObject({
			kind: 'explore',
			topicId: 'chords',
			toolId: 'chords',
			layer: 'cultural',
			requiresNotation: false
		});
		expect(activities).toEqual(expect.arrayContaining([tutorial, explore]));

		for (const skill of ['identify', 'construct', 'fix'] as const) {
			for (const level of [1, 2] as const) {
				const quiz = getChordQuiz(`quiz-chords-${skill}-${level}`);
				expect(quiz).toMatchObject({
					kind: 'quiz',
					topicId: 'chords',
					skill,
					level,
					requiresNotation: false,
					layer: 'cultural',
					tradition: 'western-common-practice'
				});
				expect(getActivitySeries(quiz)).toEqual({ topicId: 'chords', kind: 'quiz', skill });
				expect(quiz.representations.allowed.some((rep) => rep !== 'staff')).toBe(true);
				expect(quiz.generator).toBe(getQuestionGenerator(quizGeneratorKey('chords', skill, level)));
			}
		}
		expect(validateCatalog(contentCatalog)).toEqual([]);
	});

	it('ships a replayable Topic quiz aggregating the Chords quizzes', () => {
		const recap = getChordQuiz('quiz-chords-recap');
		expect(recap).toMatchObject({
			topicId: 'chords',
			recap: true,
			requiresNotation: false
		});
		expect(recap.skill).toBeUndefined();
		expect(recap.level).toBeUndefined();
		expect(getActivitySeries(recap)).toBeUndefined();
		expect(recap.generator).toBe(
			getQuestionGenerator(quizGeneratorKey('chords', undefined, undefined))
		);
	});
});

describe('Chords question generation', () => {
	it('generates reproducible identify-chord Questions across triads and inversions', () => {
		const quiz = getChordQuiz('quiz-chords-identify-1');
		const questions = generateQuizQuestions(quiz, { seed: 42 });
		expect(questions).toHaveLength(4);
		expect(generateQuizQuestions(quiz, { seed: 42 })).toEqual(questions);
		expect(generateQuizQuestions(quiz, { seed: 43 })).not.toEqual(questions);
		expect(new Set(questions.map((question) => question.id)).size).toBe(4);

		const inversions = new Set<number>();
		const types = new Set<string>();
		for (const question of questions) {
			expect(question).toMatchObject({
				topicId: 'chords',
				layer: 'cultural',
				tradition: 'western-common-practice',
				skill: 'identify',
				statement: { representation: 'keyboard' },
				representations: { default: 'keyboard', allowed: ['keyboard', 'staff', 'degrees', 'audio'] }
			});
			expect(question.expectedAnswer.type).toBe('chord-identification');
			const payload = identifyChordPayload(question);
			expect(payload.kind).toBe('identify-chord');
			expect(payload.chord.family).toBe('triad');
			expect(payload.options.length).toBeGreaterThanOrEqual(3);
			expect(payload.options.map((option) => option.id)).toContain(
				String(question.expectedAnswer.value)
			);
			expect(String(question.expectedAnswer.value)).toBe(
				`${payload.chord.root}|${payload.chord.type}|${payload.chord.inversion}`
			);
			inversions.add(payload.chord.inversion);
			types.add(payload.chord.type);
		}
		expect(inversions.size).toBeGreaterThan(1);
		expect(types.size).toBeGreaterThan(1);
	});

	it('generates reproducible seventh-chord identify Questions with inversions', () => {
		const quiz = getChordQuiz('quiz-chords-identify-2');
		const questions = generateQuizQuestions(quiz, { seed: 9 });
		expect(generateQuizQuestions(quiz, { seed: 9 })).toEqual(questions);
		const inversions = new Set<number>();
		for (const question of questions) {
			const payload = identifyChordPayload(question);
			expect(payload.chord.family).toBe('seventh');
			expect(payload.chord.notes).toHaveLength(4);
			inversions.add(payload.chord.inversion);
			expect(payload.options.map((option) => option.id)).toContain(
				String(question.expectedAnswer.value)
			);
		}
		expect(inversions.size).toBeGreaterThan(1);
	});

	it('generates construct-chord Questions whose expected answer is the spelled note set', () => {
		for (const [id, family] of [
			['quiz-chords-construct-1', 'triad'],
			['quiz-chords-construct-2', 'seventh']
		] as const) {
			const quiz = getChordQuiz(id);
			const questions = generateQuizQuestions(quiz, { seed: 17, count: 4 });
			expect(generateQuizQuestions(quiz, { seed: 17, count: 4 })).toEqual(questions);
			for (const question of questions) {
				expect(question.skill).toBe('construct');
				expect(question.expectedAnswer.type).toBe('chord-notes');
				expect(Array.isArray(question.expectedAnswer.value)).toBe(true);
				const payload = constructChordPayload(question);
				expect(payload.kind).toBe('construct-chord');
				expect(payload.target.family).toBe(family);
				expect(question.expectedAnswer.value).toEqual(
					payload.target.inversionNotes.map((note) => note.id)
				);
				const choiceIds = payload.choices.map((note) => note.id);
				for (const note of payload.target.inversionNotes) {
					expect(choiceIds).toContain(note.id);
				}
				expect(new Set(choiceIds).size).toBe(choiceIds.length);
				expect(payload.choices.length).toBeGreaterThan(payload.target.inversionNotes.length);
			}
		}
	});

	it('generates fix-chord Questions with one wrong note and the correct replacement', () => {
		for (const [id, family] of [
			['quiz-chords-fix-1', 'triad'],
			['quiz-chords-fix-2', 'seventh']
		] as const) {
			const quiz = getChordQuiz(id);
			const questions = generateQuizQuestions(quiz, { seed: 23, count: 4 });
			expect(generateQuizQuestions(quiz, { seed: 23, count: 4 })).toEqual(questions);
			for (const question of questions) {
				expect(question.skill).toBe('fix');
				expect(question.expectedAnswer.type).toBe('chord-fix');
				const payload = fixChordPayload(question);
				expect(payload.kind).toBe('fix-chord');
				expect(payload.target.family).toBe(family);
				expect(payload.presentedNotes).toHaveLength(payload.target.inversionNotes.length);
				const wrongNote = payload.presentedNotes.find((note) => note.id === payload.wrongNoteId);
				expect(wrongNote).toBeDefined();
				const correctReplacement = payload.target.inversionNotes.find(
					(note) => note.id === question.expectedAnswer.value
				);
				expect(correctReplacement).toBeDefined();
				expect(payload.wrongNoteId).not.toBe(correctReplacement?.id);
				expect(payload.choices.map((note) => note.id)).toContain(
					String(question.expectedAnswer.value)
				);
				expect(new Set(payload.choices.map((note) => note.id)).size).toBe(payload.choices.length);
				const repairedNotes = payload.presentedNotes.map((note) =>
					note.id === payload.wrongNoteId ? correctReplacement! : note
				);
				expect(repairedNotes.map((note) => note.id).sort()).toEqual(
					payload.target.inversionNotes.map((note) => note.id).sort()
				);
			}
		}
	});

	it('scores chord identify, construct and fix answers through quiz sessions', () => {
		for (const id of [
			'quiz-chords-identify-1',
			'quiz-chords-construct-1',
			'quiz-chords-fix-1',
			'quiz-chords-identify-2',
			'quiz-chords-construct-2',
			'quiz-chords-fix-2'
		]) {
			const quiz = getChordQuiz(id);
			let current = createQuizSession(quiz, { seed: 5, count: 2 });
			for (let index = 0; index < 2; index += 1) {
				const question = getCurrentQuizQuestion(current);
				if (!question) throw new Error('expected current question');
				expect(isAnswerCorrect(question, question.expectedAnswer.value)).toBe(true);
				current = answerCurrentQuestion(current, question.expectedAnswer.value);
			}
			expect(getQuizSessionScore(current)).toEqual({ score: 2, total: 2 });
		}
	});
});

describe('Chords topic quiz and completion', () => {
	it('draws deterministic Questions from all regular Chords quizzes and excludes the recap', () => {
		const recap = getChordQuiz('quiz-chords-recap');
		const questions = generateQuizQuestions(recap, { seed: 31, count: 6 });
		expect(questions).toHaveLength(6);
		expect(generateQuizQuestions(recap, { seed: 31, count: 6 })).toEqual(questions);
		expect(new Set(questions.map((question) => question.id)).size).toBe(6);
		const skills = new Set(questions.map((question) => question.skill));
		expect(skills.size).toBeGreaterThan(1);
		for (const question of questions) {
			expect(question.topicId).toBe('chords');
		}
		const recapPayloads = questions.filter(
			(question) => (question.statement.payload as { kind?: string }).kind === 'identify-chord'
		);
		expect(recapPayloads.length).toBeGreaterThan(0);
	});

	it('completes the Chords Topic only once all Tutorials, Quizzes and the Topic quiz are done', () => {
		let data = createDefaultUserData();
		const scored = getTopicScopeActivities(contentCatalog, 'chords').filter(
			(activity) => activity.kind !== 'explore'
		);
		const tutorials = scored.filter(
			(activity): activity is TutorialActivity => activity.kind === 'tutorial'
		);
		const regularQuizzes = scored.filter(
			(activity): activity is QuizActivity => activity.kind === 'quiz' && activity.recap !== true
		);
		const initial = deriveTopicProgress(contentCatalog, data, 'chords');
		expect(initial.status).toBe('not-started');
		expect(initial.total).toBe(scored.length);
		expect(tutorials.length).toBeGreaterThan(1);

		for (const tutorial of tutorials) {
			for (const step of tutorial.steps) {
				data = recordTutorialStep(
					contentCatalog,
					data,
					tutorial.id,
					step.id,
					'2026-12-21T09:00:00.000Z'
				);
				if (step.miniQuiz) {
					data = skipMiniQuiz(
						contentCatalog,
						data,
						tutorial.id,
						step.id,
						'2026-12-21T09:00:00.000Z'
					);
				}
			}
			expect(getProgress(data, tutorial.id)?.status).toBe('done');
		}

		for (const quiz of regularQuizzes) {
			data = recordQuizSession(contentCatalog, data, quiz.id, { score: 4, total: 4 });
		}
		expect(isTopicDone(contentCatalog, data, 'chords')).toBe(false);
		expect(deriveTopicProgress(contentCatalog, data, 'chords')).toMatchObject({
			status: 'in-progress',
			completed: scored.length - 1,
			total: scored.length
		});

		data = recordQuizSession(contentCatalog, data, 'quiz-chords-recap', {
			score: 5,
			total: 6,
			at: '2026-12-21T10:00:00.000Z'
		});
		expect(isTopicDone(contentCatalog, data, 'chords')).toBe(true);
		expect(deriveTopicProgress(contentCatalog, data, 'chords')).toMatchObject({
			status: 'done',
			completed: scored.length,
			total: scored.length
		});
		expect(getProgress(data, 'quiz-chords-recap')?.recentSessions).toHaveLength(1);

		const replay = recordQuizSession(contentCatalog, data, 'quiz-chords-recap', {
			score: 6,
			total: 6,
			at: '2026-12-22T10:00:00.000Z'
		});
		expect(isTopicDone(contentCatalog, replay, 'chords')).toBe(true);
		expect(getProgress(replay, 'quiz-chords-recap')).toMatchObject({
			attempts: 12,
			successes: 11
		});
		expect(getProgress(replay, 'quiz-chords-recap')?.recentSessions).toHaveLength(2);
	});

	it('records a visit on the Chords Explore without blocking Topic completion', () => {
		const visited = recordExploreVisit(
			contentCatalog,
			createDefaultUserData(),
			'explore-chords',
			'2026-12-21T09:00:00.000Z'
		);
		expect(getProgress(visited, 'explore-chords')?.visited).toBe(true);
		expect(getProgress(visited, 'explore-chords')).toEqual({
			activityId: 'explore-chords',
			visited: true
		});
		const progress = deriveTopicProgress(contentCatalog, visited, 'chords');
		expect(progress.status).toBe('not-started');
		expect(progress.total).toBe(
			getTopicScopeActivities(contentCatalog, 'chords').filter(
				(activity) => activity.kind !== 'explore'
			).length
		);
	});
});
