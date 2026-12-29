import { describe, expect, it } from 'vitest';
import {
	TAPPED_RHYTHM_DICTATION_TEMPO,
	createDefaultUserData,
	createQuizSession,
	evaluateAnswer,
	evaluateTappedRhythmDictation,
	generateQuestions,
	getQuestionScore,
	goToNextQuestion,
	instantiateQuestion,
	recordQuizSession,
	submitQuizAnswer,
	tappedRhythmDictationExpectedOnsets,
	tappedRhythmDictationValues,
	validateQuestionTemplate,
	contentCatalog,
	type GeneratorSpec,
	type QuestionTemplate
} from './index';

const TAPPED_RHYTHM_GENERATOR: GeneratorSpec = { kind: 'tapped-rhythm-dictation' };

const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

function tappedRhythmTemplate(
	difficulty: (typeof DIFFICULTIES)[number],
	overrides: Partial<QuestionTemplate> = {}
): QuestionTemplate {
	return {
		id: `tpl-tapped-rhythm-dictation-${difficulty}`,
		topicId: 'custom',
		generator: TAPPED_RHYTHM_GENERATOR,
		format: 'construct',
		perception: 'hear',
		production: 'play',
		difficulty,
		representations: ['audio'],
		answerControls: ['tapped-rhythm-dictation'],
		promptRepresentation: 'audio',
		answerMode: 'tapped',
		timing: 'live',
		...overrides
	};
}

const EXPECTED_BEATS = { easy: 4, medium: 4, hard: 8 } as const;

function valuesOf(question: ReturnType<typeof instantiateQuestion>) {
	const object = question.generated?.object;
	if (
		!object ||
		(object.kind !== 'tapped-rhythm-dictation' && object.kind !== 'written-rhythm-dictation')
	) {
		throw new Error('expected a single-rhythm dictation object');
	}
	return object.values;
}

describe('tapped rhythm dictation generator and template axes', () => {
	it('produces deterministic seeded quarter and half rhythms summing exactly to the difficulty budget', () => {
		for (const difficulty of DIFFICULTIES) {
			const template = tappedRhythmTemplate(difficulty);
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

	it('reuses the single-rhythm generator through the written rhythm generator kind', () => {
		const template = tappedRhythmTemplate('easy', {
			id: 'tpl-tapped-reusing-written-generator',
			generator: { kind: 'written-rhythm-dictation' }
		});
		expect(validateQuestionTemplate(template)).toEqual([]);
		const question = instantiateQuestion(template, { seed: 4 });
		expect(question.expectedAnswer.type).toBe('tapped-rhythm-dictation');
		expect(question.answerControl).toBe('tapped-rhythm-dictation');
		expect(question.typeLabel?.object).toBe('tapped-rhythm-dictation');
		expect(tappedRhythmDictationValues(question).length).toBeGreaterThanOrEqual(2);
	});

	it('generates an ordinary Question with an audio prompt, tapped answer control and onset targets', () => {
		const question = instantiateQuestion(tappedRhythmTemplate('easy'), { seed: 7 });
		expect(question.representations).toEqual(['audio']);
		expect(question.promptRepresentation).toBe('audio');
		expect(question.answerControl).toBe('tapped-rhythm-dictation');
		expect(question.answerMode).toBe('tapped');
		expect(question.timing).toBe('live');
		expect(question.statement.messageKey).toBe('generated_prompt_tapped_rhythm_dictation');
		expect(question.expectedAnswer.type).toBe('tapped-rhythm-dictation');
		expect(question.parameters?.tempoBpm).toBe(80);
		expect(TAPPED_RHYTHM_DICTATION_TEMPO).toBe(80);
		expect(question.parameters?.toleranceBeats).toBe(0.25);
		expect(question.typeLabel).toEqual({
			object: 'tapped-rhythm-dictation',
			perception: 'hear',
			production: 'play',
			format: 'construct'
		});

		const values = valuesOf(question);
		let start = 0;
		const expectedOnsets = values.map((value) => {
			const onset = start;
			start += value.value === 'half' ? 2 : 1;
			return onset;
		});
		expect(tappedRhythmDictationExpectedOnsets(question)).toEqual(expectedOnsets);
		expect(question.expectedAnswer.value).toEqual(expectedOnsets);
	});

	it('accepts coherent tapped-rhythm templates for every difficulty', () => {
		for (const difficulty of DIFFICULTIES) {
			expect(validateQuestionTemplate(tappedRhythmTemplate(difficulty))).toEqual([]);
		}
	});

	it('validates the prompt, answer mode and timing axes coherently', () => {
		const codesFor = (overrides: Partial<QuestionTemplate>) =>
			validateQuestionTemplate(tappedRhythmTemplate('easy', overrides)).map((issue) => issue.code);

		expect(codesFor({ promptRepresentation: undefined })).toContain(
			'missing-prompt-representation'
		);
		expect(codesFor({ promptRepresentation: 'keyboard' })).toContain(
			'incompatible-prompt-representation'
		);
		expect(codesFor({ promptRepresentation: 'not-a-representation' as never })).toContain(
			'invalid-prompt-representation'
		);
		expect(codesFor({ timing: 'memory' })).toEqual([]);
		expect(
			codesFor({
				promptRepresentation: 'piano-roll',
				representations: ['piano-roll'],
				timing: 'memory'
			})
		).toEqual(expect.arrayContaining(['memory-requires-audio']));
		expect(codesFor({ answerMode: 'written' })).toContain('incoherent-classification');
		expect(codesFor({ answerMode: 'unknown' as never })).toContain('invalid-dictation-answer-mode');
		expect(codesFor({ timing: 'sometime' as never })).toContain('invalid-dictation-timing');
		expect(codesFor({ representations: ['piano-roll'] })).toEqual(
			expect.arrayContaining(['incompatible-representation-combination'])
		);
		expect(codesFor({ representations: ['audio', 'staff'] })).toContain(
			'incompatible-representation-combination'
		);
		expect(codesFor({ answerControls: ['written-rhythm-dictation'] })).toEqual(
			expect.arrayContaining(['incompatible-answer-control'])
		);
		expect(codesFor({ format: 'identify' })).toEqual(
			expect.arrayContaining(['incompatible-question-format'])
		);
		expect(codesFor({ perception: 'read' })).toContain('incoherent-classification');
		expect(codesFor({ production: 'name' })).toContain('incoherent-classification');
		expect(codesFor({ promptAudio: false })).toContain('incompatible-prompt-audio');
		expect(codesFor({ promptAudio: 'yes' as never })).toContain('invalid-dictation-prompt-audio');
		expect(
			codesFor({ generator: { kind: 'tapped-rhythm-dictation', constraints: { beats: 8 } } })
		).toContain('incoherent-dictation-difficulty');
		expect(
			codesFor({
				generator: {
					kind: 'tapped-rhythm-dictation',
					constraints: { values: ['eighth'] }
				}
			})
		).toContain('invalid-dictation-values');
	});

	it('accepts every live visual prompt representation with or without audio', () => {
		const variants = [
			{ promptRepresentation: 'staff' as const, promptAudio: false },
			{ promptRepresentation: 'staff' as const, promptAudio: true },
			{ promptRepresentation: 'piano-roll' as const, promptAudio: false },
			{ promptRepresentation: 'piano-roll' as const, promptAudio: true }
		];
		for (const variant of variants) {
			const template = tappedRhythmTemplate('easy', {
				id: `tpl-live-${variant.promptRepresentation}-${variant.promptAudio ? 'audio' : 'silent'}`,
				representations: [variant.promptRepresentation],
				promptRepresentation: variant.promptRepresentation,
				promptAudio: variant.promptAudio
			});
			expect(validateQuestionTemplate(template)).toEqual([]);
			const question = instantiateQuestion(template, { seed: 2 });
			expect(question.promptRepresentation).toBe(variant.promptRepresentation);
			expect(question.promptAudio).toBe(variant.promptAudio);
			expect(question.representations).toEqual([variant.promptRepresentation]);
			expect(question.timing).toBe('live');
			expect(question.statement.messageKey).toBe(
				variant.promptAudio
					? 'generated_prompt_tapped_rhythm_dictation_visual_audio'
					: 'generated_prompt_tapped_rhythm_dictation_visual'
			);
		}
	});

	it('accepts memory timing with audio and rejects memory on a silent visual prompt', () => {
		const audioMemory = tappedRhythmTemplate('easy', {
			id: 'tpl-memory-audio',
			timing: 'memory'
		});
		expect(validateQuestionTemplate(audioMemory)).toEqual([]);
		const staffAudioMemory = tappedRhythmTemplate('easy', {
			id: 'tpl-memory-staff-audio',
			representations: ['staff'],
			promptRepresentation: 'staff',
			promptAudio: true,
			timing: 'memory'
		});
		expect(validateQuestionTemplate(staffAudioMemory)).toEqual([]);
		const pianoRollAudioMemory = tappedRhythmTemplate('easy', {
			id: 'tpl-memory-piano-roll-audio',
			representations: ['piano-roll'],
			promptRepresentation: 'piano-roll',
			promptAudio: true,
			timing: 'memory'
		});
		expect(validateQuestionTemplate(pianoRollAudioMemory)).toEqual([]);
		for (const promptRepresentation of ['staff', 'piano-roll'] as const) {
			const silentMemory = tappedRhythmTemplate('easy', {
				id: `tpl-memory-${promptRepresentation}-silent`,
				representations: [promptRepresentation],
				promptRepresentation,
				promptAudio: false,
				timing: 'memory'
			});
			expect(validateQuestionTemplate(silentMemory).map((issue) => issue.code)).toContain(
				'memory-requires-audio'
			);
		}
	});

	it('generates memory Questions that keep the same onset evaluation as live', () => {
		for (const variant of [
			{
				promptRepresentation: 'audio' as const,
				representations: ['audio'] as const,
				promptAudio: undefined
			},
			{
				promptRepresentation: 'staff' as const,
				representations: ['staff'] as const,
				promptAudio: true
			},
			{
				promptRepresentation: 'piano-roll' as const,
				representations: ['piano-roll'] as const,
				promptAudio: true
			}
		]) {
			const template = tappedRhythmTemplate('easy', {
				id: `tpl-memory-eval-${variant.promptRepresentation}`,
				representations: [...variant.representations],
				promptRepresentation: variant.promptRepresentation,
				...(variant.promptAudio === undefined ? {} : { promptAudio: variant.promptAudio }),
				timing: 'memory'
			});
			const live = tappedRhythmTemplate('easy', {
				id: `tpl-live-eval-${variant.promptRepresentation}`,
				representations: [...variant.representations],
				promptRepresentation: variant.promptRepresentation,
				...(variant.promptAudio === undefined ? {} : { promptAudio: variant.promptAudio }),
				timing: 'live'
			});
			const memoryQuestion = instantiateQuestion(template, { seed: 11 });
			const liveQuestion = instantiateQuestion(live, { seed: 11 });
			expect(memoryQuestion.timing).toBe('memory');
			expect(memoryQuestion.parameters?.timing).toBe('memory');
			const onsets = tappedRhythmDictationExpectedOnsets(memoryQuestion);
			expect(tappedRhythmDictationExpectedOnsets(liveQuestion)).toEqual(onsets);
			const taps = onsets.map((onset, index) => (index === 1 ? onset + 0.1 : onset));
			expect(evaluateAnswer(memoryQuestion, taps).status).toBe(
				evaluateAnswer(liveQuestion, taps).status
			);
			expect(evaluateAnswer(memoryQuestion, taps).correct).toBe(true);
			expect(evaluateAnswer(memoryQuestion, [...taps, onsets[0] + 0.6]).correct).toBe(false);
			expect(evaluateTappedRhythmDictation(memoryQuestion, taps).attempts[1]?.status).toBe('late');
		}
	});

	it('rejects a visual prompt whose representation does not match its prompt axis', () => {
		expect(
			validateQuestionTemplate(
				tappedRhythmTemplate('easy', {
					representations: ['audio'],
					promptRepresentation: 'staff'
				})
			).map((issue) => issue.code)
		).toContain('incompatible-representation-combination');
	});

	it('keeps written rhythm dictation restricted to the audio prompt and written answer mode', () => {
		const written = tappedRhythmTemplate('easy', {
			id: 'tpl-written-axis',
			generator: { kind: 'written-rhythm-dictation' },
			answerControls: ['written-rhythm-dictation'],
			representations: ['piano-roll'],
			answerMode: 'written'
		});
		expect(validateQuestionTemplate(written)).toEqual([]);
		const codesFor = (overrides: Partial<QuestionTemplate>) =>
			validateQuestionTemplate({ ...written, ...overrides }).map((issue) => issue.code);
		expect(codesFor({ promptRepresentation: 'staff' })).toContain(
			'incompatible-prompt-representation'
		);
		expect(codesFor({ answerMode: 'tapped' })).toContain('incoherent-classification');
		expect(codesFor({ timing: 'memory' })).toEqual(
			expect.arrayContaining(['unsupported-dictation-timing'])
		);
	});
});

describe('tapped rhythm dictation evaluation and Quiz/SRS lifecycle', () => {
	it('accepts every onset within normal tolerance and rejects extra taps', () => {
		const question = instantiateQuestion(tappedRhythmTemplate('easy'), { seed: 3 });
		const onsets = tappedRhythmDictationExpectedOnsets(question);
		const onTime = onsets.map((onset) => onset);
		expect(evaluateAnswer(question, onTime).status).toBe('correct');
		expect(
			evaluateAnswer(
				question,
				onsets.map((onset) => onset + 0.2)
			).correct
		).toBe(true);
		expect(
			evaluateAnswer(
				question,
				onsets.map((onset, index) => (index === 1 ? onset + 0.26 : onset))
			).correct
		).toBe(false);
		expect(evaluateAnswer(question, [...onTime, onsets.at(-1)! + 0.6]).correct).toBe(false);
		expect(evaluateAnswer(question, onTime.slice(0, -1)).correct).toBe(false);
		expect(evaluateAnswer(question, []).status).toBe('unanswered');
		expect(evaluateAnswer(question, undefined).status).toBe('unanswered');
	});

	it('accepts taps in the tolerance margin before the first and after the last beat', () => {
		const question = instantiateQuestion(tappedRhythmTemplate('easy'), { seed: 6 });
		const onsets = tappedRhythmDictationExpectedOnsets(question);
		const earlyFirst = onsets.map((onset, index) => (index === 0 ? onset - 0.2 : onset));
		expect(evaluateAnswer(question, earlyFirst).correct).toBe(true);
		const lateLast = onsets.map((onset, index) =>
			index === onsets.length - 1 ? onset + 0.2 : onset
		);
		expect(evaluateAnswer(question, lateLast).correct).toBe(true);
		expect(
			evaluateAnswer(
				question,
				onsets.map((onset) => onset - 0.26)
			).correct
		).toBe(false);
	});

	it('scores tap precision with the existing Gaussian curve and reports early, late and missed details', () => {
		const question = instantiateQuestion(tappedRhythmTemplate('easy'), { seed: 9 });
		const onsets = tappedRhythmDictationExpectedOnsets(question);
		const taps = onsets.map((onset, index) =>
			index === 0 ? onset : index === 1 ? onset + 0.1 : onset
		);
		const detail = evaluateTappedRhythmDictation(question, taps);
		expect(detail.attempts).toHaveLength(onsets.length);
		expect(detail.attempts[0]?.status).toBe('hit');
		expect(detail.attempts[0]?.score).toBe(100);
		expect(detail.attempts[1]?.status).toBe('late');
		expect(detail.attempts[1]?.errorMs).toBeGreaterThan(0);
		expect(detail.attempts[1]?.score).toBeGreaterThan(0);
		expect(detail.attempts[1]?.score).toBeLessThan(100);
		const missed = evaluateTappedRhythmDictation(question, [onsets[0] + 0.1]);
		expect(missed.attempts[1]?.status).toBe('missed');
		expect(missed.attempts[1]?.score).toBe(0);
		expect(missed.extraTaps).toEqual([]);
		const extra = evaluateTappedRhythmDictation(question, [...onsets, onsets[0] + 0.5]);
		expect(extra.extraTaps).toHaveLength(1);
		expect(extra.status).toBe('incorrect');
	});

	it('integrates with the Quiz lifecycle, retry and SRS review recording', () => {
		const questions = generateQuestions(tappedRhythmTemplate('easy'), { seed: 12, count: 2 });
		const activity = {
			id: 'activity-dictation',
			topicId: 'note-names',
			layer: 'cultural' as const,
			requiresNotation: false,
			tutorial: { steps: [] },
			pool: { questions }
		};
		const question = questions[0];
		const onsets = tappedRhythmDictationExpectedOnsets(question);
		const wrong = [...onsets];
		wrong[0] = wrong[0] + 0.6;
		let session = createQuizSession(activity, { seed: 1 });
		session = { ...session, questions: [question] };
		session = { ...session, states: { [question.id]: session.states[question.id] } };
		session = submitQuizAnswer(session, wrong);
		expect(session.states[question.id]?.firstEvaluation?.correct).toBe(false);
		expect(getQuestionScore(session, question.id)).toBe(0);
		session = submitQuizAnswer(session, onsets);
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
