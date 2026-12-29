import { describe, expect, it } from 'vitest';
import {
	LONG_RHYTHM_DICTATION_COUNT_IN_BEATS,
	LONG_RHYTHM_DICTATION_MEASURES,
	LONG_RHYTHM_DICTATION_TEMPO,
	LONG_RHYTHM_DICTATION_TOLERANCE_BEATS,
	createDefaultUserData,
	createQuizSession,
	evaluateAnswer,
	evaluateLongRhythmDictation,
	generateQuestions,
	getMeasureCapacityBeats,
	getQuestionScore,
	getQuizSessionResults,
	getQuizSessionScore,
	goToNextQuestion,
	instantiateQuestion,
	longRhythmDictationExpectedBeats,
	longRhythmDictationExpectedOnsets,
	longRhythmDictationMeasureCapacityBeats,
	longRhythmDictationSegmentCount,
	longRhythmDictationSegments,
	longRhythmDictationTimeSignature,
	longRhythmDictationValues,
	recordQuizSession,
	submitQuizAnswer,
	sumRhythmBeats,
	validateQuestionTemplate,
	contentCatalog,
	type GeneratorSpec,
	type Question,
	type QuestionTemplate,
	type TimeSignature
} from './index';

const LONG_RHYTHM_GENERATOR: GeneratorSpec = { kind: 'long-rhythm-dictation' };
const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
const SEGMENT_MEASURES = { easy: 1, medium: 2, hard: 4 } as const;

function longRhythmTemplate(
	difficulty: (typeof DIFFICULTIES)[number],
	overrides: Partial<QuestionTemplate> = {}
): QuestionTemplate {
	return {
		id: `tpl-long-rhythm-dictation-${difficulty}`,
		topicId: 'custom',
		generator: LONG_RHYTHM_GENERATOR,
		format: 'construct',
		perception: 'hear',
		production: 'play',
		difficulty,
		representations: ['audio'],
		answerControls: ['long-rhythm-dictation'],
		promptRepresentation: 'audio',
		answerMode: 'tapped',
		timing: 'live',
		...overrides
	};
}

function objectOf(question: Question) {
	const object = question.generated?.object;
	if (!object || object.kind !== 'long-rhythm-dictation') {
		throw new Error('expected a long rhythm dictation object');
	}
	return object;
}

describe('long segmented rhythm dictation generator', () => {
	it('always generates 12 measures with difficulty segment sizes and exact segment sums', () => {
		for (const difficulty of DIFFICULTIES) {
			const template = longRhythmTemplate(difficulty);
			for (let seed = 0; seed < 12; seed += 1) {
				const [first] = generateQuestions(template, { seed, count: 1 });
				const [second] = generateQuestions(template, { seed, count: 1 });
				expect(first).toBeDefined();
				expect(JSON.stringify(first)).toBe(JSON.stringify(second));
				const object = objectOf(first);
				expect(object.measures).toBe(LONG_RHYTHM_DICTATION_MEASURES);
				expect(object.segmentMeasures).toBe(SEGMENT_MEASURES[difficulty]);
				expect(object.segments).toHaveLength(12 / SEGMENT_MEASURES[difficulty]);
				expect(object.measureCapacityBeats).toBe(4);
				expect(longRhythmDictationSegmentCount(difficulty)).toBe(12 / SEGMENT_MEASURES[difficulty]);
				expect(object.beats).toBe(48);
				let cursor = 0;
				for (const segment of object.segments) {
					expect(segment.startBeat).toBe(cursor);
					expect(segment.beats).toBe(4 * SEGMENT_MEASURES[difficulty]);
					expect(sumRhythmBeats(segment.values)).toBe(segment.beats);
					for (const value of segment.values) {
						expect(['quarter', 'half']).toContain(value.value);
						expect(value.dots).toBeUndefined();
						expect(value.triplet).toBeUndefined();
					}
					cursor += segment.beats;
				}
				expect(cursor).toBe(48);
				expect(sumRhythmBeats(object.values)).toBe(48);
			}
		}
	});

	it('uses 4/4 as the default and computes capacity for 3/4 and 2/4', () => {
		for (const [timeSignature, capacity, totalBeats] of [
			[{ beats: 4, beatUnit: 4 }, 4, 48],
			[{ beats: 3, beatUnit: 4 }, 3, 36],
			[{ beats: 2, beatUnit: 4 }, 2, 24]
		] as Array<[TimeSignature, number, number]>) {
			const template = longRhythmTemplate('medium', {
				generator: {
					kind: 'long-rhythm-dictation',
					constraints: { timeSignature }
				}
			});
			expect(validateQuestionTemplate(template)).toEqual([]);
			const question = instantiateQuestion(template, { seed: 4 });
			const object = objectOf(question);
			expect(getMeasureCapacityBeats(timeSignature)).toBe(capacity);
			expect(object.timeSignature).toEqual(timeSignature);
			expect(object.measureCapacityBeats).toBe(capacity);
			expect(longRhythmDictationTimeSignature(question)).toEqual(timeSignature);
			expect(longRhythmDictationMeasureCapacityBeats(question)).toBe(capacity);
			expect(object.segments).toHaveLength(6);
			for (const segment of object.segments) {
				expect(segment.beats).toBe(capacity * 2);
				expect(sumRhythmBeats(segment.values)).toBe(capacity * 2);
			}
			expect(object.beats).toBe(totalBeats);
			expect(longRhythmDictationExpectedBeats(question)).toBe(totalBeats);
		}

		const defaultQuestion = instantiateQuestion(longRhythmTemplate('easy'), { seed: 1 });
		expect(objectOf(defaultQuestion).timeSignature).toEqual({ beats: 4, beatUnit: 4 });
		expect(longRhythmDictationTimeSignature(defaultQuestion)).toEqual({ beats: 4, beatUnit: 4 });
	});

	it('allows values to cross internal measure boundaries within a segment but never a segment boundary', () => {
		let foundCrossing = false;
		for (let seed = 0; seed < 120 && !foundCrossing; seed += 1) {
			const question = instantiateQuestion(longRhythmTemplate('hard'), { seed });
			const object = objectOf(question);
			for (const segment of object.segments) {
				let cursor = segment.startBeat;
				for (const value of segment.values) {
					const beats = value.value === 'half' ? 2 : 1;
					const end = cursor + beats;
					expect(end).toBeLessThanOrEqual(segment.startBeat + segment.beats);
					const startBoundary = Math.floor(cursor / 4);
					const endBoundary = Math.floor((end - 1e-9) / 4);
					if (startBoundary !== endBoundary) foundCrossing = true;
					cursor = end;
				}
				expect(cursor).toBe(segment.startBeat + segment.beats);
			}
		}
		expect(foundCrossing).toBe(true);

		const values = longRhythmDictationValues(
			instantiateQuestion(longRhythmTemplate('easy'), { seed: 2 })
		);
		expect(values.length).toBeGreaterThanOrEqual(12);
	});

	it('produces deterministic seeds that vary across seeds', () => {
		const template = longRhythmTemplate('medium');
		const first = instantiateQuestion(template, { seed: 21 });
		const same = instantiateQuestion(template, { seed: 21 });
		const other = instantiateQuestion(template, { seed: 22 });
		expect(first.id).toBe(same.id);
		expect(JSON.stringify(first)).toBe(JSON.stringify(same));
		expect(first.id).not.toBe(other.id);
	});

	it('validates template axes and time-signature constraints', () => {
		expect(validateQuestionTemplate(longRhythmTemplate('easy'))).toEqual([]);
		const codesFor = (overrides: Partial<QuestionTemplate>) =>
			validateQuestionTemplate(longRhythmTemplate('easy', overrides)).map((issue) => issue.code);
		expect(codesFor({ promptRepresentation: undefined })).toContain(
			'missing-prompt-representation'
		);
		expect(codesFor({ promptRepresentation: 'piano-roll' })).not.toContain(
			'incompatible-prompt-representation'
		);
		expect(codesFor({ timing: 'memory' })).toEqual([]);
		expect(codesFor({ representations: ['piano-roll'] })).not.toContain(
			'incompatible-answer-control-representation'
		);
		expect(codesFor({ answerMode: 'written' })).toContain('incoherent-classification');
		expect(
			codesFor({
				generator: {
					kind: 'long-rhythm-dictation',
					constraints: { timeSignature: { beats: 0, beatUnit: 4 } as never }
				}
			})
		).toContain('invalid-dictation-time-signature');
		expect(
			codesFor({
				generator: { kind: 'long-rhythm-dictation', constraints: { values: ['eighth'] as never } }
			})
		).toContain('invalid-dictation-values');
		expect(
			codesFor({
				generator: {
					kind: 'long-rhythm-dictation',
					constraints: { timeSignature: { beats: 3, beatUnit: 4 }, values: ['half'] }
				}
			})
		).toContain('invalid-dictation-values');
	});

	it('supports staff and piano-roll live prompts with optional audio', () => {
		for (const promptRepresentation of ['staff', 'piano-roll'] as const) {
			for (const promptAudio of [false, true]) {
				const template = longRhythmTemplate('medium', {
					representations: [promptRepresentation],
					promptRepresentation,
					promptAudio
				});
				expect(validateQuestionTemplate(template)).toEqual([]);
				const question = instantiateQuestion(template, { seed: 6 });
				expect(question.promptRepresentation).toBe(promptRepresentation);
				expect(question.promptAudio).toBe(promptAudio);
				expect(question.representations).toEqual([promptRepresentation]);
				expect(question.timing).toBe('live');
				expect(question.statement.messageKey).toBe(
					promptAudio
						? 'generated_prompt_long_rhythm_dictation_visual_audio'
						: 'generated_prompt_long_rhythm_dictation_visual'
				);
			}
		}
		expect(
			validateQuestionTemplate(
				longRhythmTemplate('medium', {
					representations: ['audio'],
					promptRepresentation: 'audio',
					promptAudio: false
				})
			).map((issue) => issue.code)
		).toContain('incompatible-prompt-audio');
	});

	it('supports memory timing with audio and rejects memory on a silent visual prompt', () => {
		const audioMemory = longRhythmTemplate('medium', { timing: 'memory' });
		expect(validateQuestionTemplate(audioMemory)).toEqual([]);
		const audioQuestion = instantiateQuestion(audioMemory, { seed: 9 });
		expect(audioQuestion.timing).toBe('memory');
		expect(audioQuestion.promptRepresentation).toBe('audio');
		for (const promptRepresentation of ['staff', 'piano-roll'] as const) {
			const visualAudioMemory = longRhythmTemplate('medium', {
				representations: [promptRepresentation],
				promptRepresentation,
				promptAudio: true,
				timing: 'memory'
			});
			expect(validateQuestionTemplate(visualAudioMemory)).toEqual([]);
			const question = instantiateQuestion(visualAudioMemory, { seed: 9 });
			expect(question.timing).toBe('memory');
			expect(question.promptRepresentation).toBe(promptRepresentation);
			expect(question.promptAudio).toBe(true);
			const silentMemory = longRhythmTemplate('medium', {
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

	it('builds a Question with 80 BPM, four-beat countdown and onset expectations', () => {
		const question = instantiateQuestion(longRhythmTemplate('medium'), { seed: 8 });
		expect(question.answerControl).toBe('long-rhythm-dictation');
		expect(question.answerMode).toBe('tapped');
		expect(question.timing).toBe('live');
		expect(question.promptRepresentation).toBe('audio');
		expect(question.statement.messageKey).toBe('generated_prompt_long_rhythm_dictation');
		expect(question.expectedAnswer.type).toBe('long-rhythm-dictation');
		expect(question.parameters?.tempoBpm).toBe(LONG_RHYTHM_DICTATION_TEMPO);
		expect(question.parameters?.tempoBpm).toBe(80);
		expect(question.parameters?.toleranceBeats).toBe(LONG_RHYTHM_DICTATION_TOLERANCE_BEATS);
		expect(question.parameters?.countInBeats).toBe(LONG_RHYTHM_DICTATION_COUNT_IN_BEATS);
		expect(question.parameters?.measures).toBe(12);
		expect(question.parameters?.segmentMeasures).toBe(2);
		expect(question.parameters?.segmentCount).toBe(6);
		expect(question.typeLabel).toEqual({
			object: 'long-rhythm-dictation',
			perception: 'hear',
			production: 'play',
			format: 'construct'
		});
		const object = objectOf(question);
		let cursor = 0;
		const expectedOnsets: number[] = [];
		for (const value of object.values) {
			expectedOnsets.push(cursor);
			cursor += value.value === 'half' ? 2 : 1;
		}
		expect(longRhythmDictationExpectedOnsets(question)).toEqual(expectedOnsets);
		expect(question.expectedAnswer.value).toEqual(expectedOnsets);
		expect(longRhythmDictationSegments(question)).toHaveLength(6);
	});
});

describe('long segmented rhythm measure-level evaluation', () => {
	it('accepts all onsets within tolerance and scores all 12 measures', () => {
		const question = instantiateQuestion(longRhythmTemplate('easy'), { seed: 3 });
		const onsets = longRhythmDictationExpectedOnsets(question);
		const exact = evaluateAnswer(question, onsets);
		expect(exact.status).toBe('correct');
		expect(exact.correct).toBe(true);
		expect(exact.parts).toHaveLength(12);
		expect(exact.parts.every((part) => part.correct)).toBe(true);
		const shifted = evaluateAnswer(
			question,
			onsets.map((onset) => onset + 0.2)
		);
		expect(shifted.correct).toBe(true);
		expect(evaluateLongRhythmDictation(question, onsets).partialScore).toBe(1);
		expect(evaluateLongRhythmDictation(question, onsets).scoreOn10).toBe(10);
		expect(evaluateAnswer(question, []).status).toBe('unanswered');
		expect(evaluateAnswer(question, undefined).status).toBe('unanswered');
	});

	it('fails only the measure whose expected onset is missed and scales the partial score', () => {
		const question = instantiateQuestion(longRhythmTemplate('medium'), { seed: 10 });
		const onsets = longRhythmDictationExpectedOnsets(question);
		const detail = evaluateLongRhythmDictation(question, onsets);
		const targetMeasure = 4;
		const failedOnset = detail.measures[targetMeasure]?.expectedOnsets[0];
		expect(failedOnset).toBeDefined();
		const taps = onsets.map((onset) => (onset === failedOnset ? onset + 0.6 : onset));
		const evaluation = evaluateAnswer(question, taps);
		expect(evaluation.correct).toBe(false);
		expect(evaluation.status).toBe('incorrect');
		expect(evaluation.partialScore).toBeCloseTo(11 / 12, 10);
		const result = evaluation as typeof detail;
		expect(result.successfulMeasures).toBe(11);
		expect(result.measures[targetMeasure]?.correct).toBe(false);
		expect(result.measures.filter((measure) => !measure.correct)).toHaveLength(1);
		expect(result.scoreOn10).toBe(9.2);
	});

	it('attributes an extra tap to the measure where it lands and leaves other measures passing', () => {
		const question = instantiateQuestion(longRhythmTemplate('hard'), { seed: 5 });
		const onsets = longRhythmDictationExpectedOnsets(question);
		const capacity = longRhythmDictationMeasureCapacityBeats(question);
		const landingBeat = 2 * capacity + 0.5;
		const evaluation = evaluateLongRhythmDictation(question, [...onsets, landingBeat]);
		expect(evaluation.correct).toBe(false);
		expect(evaluation.extraTaps).toEqual([landingBeat]);
		expect(evaluation.measures[2]?.correct).toBe(false);
		expect(evaluation.measures[2]?.extraTaps).toEqual([landingBeat]);
		expect(evaluation.successfulMeasures).toBe(11);
		expect(evaluation.measures.filter((measure) => !measure.correct)).toHaveLength(1);
	});

	it('accepts tolerance margins at the edges of measures and segments', () => {
		const question = instantiateQuestion(longRhythmTemplate('medium'), { seed: 7 });
		const onsets = longRhythmDictationExpectedOnsets(question);
		const early = onsets.map((onset) => onset - 0.2);
		const late = onsets.map((onset) => onset + 0.2);
		expect(evaluateAnswer(question, early).correct).toBe(true);
		expect(evaluateAnswer(question, late).correct).toBe(true);
		expect(
			evaluateAnswer(
				question,
				onsets.map((onset) => onset - 0.26)
			).correct
		).toBe(false);
	});

	it('threads partial first-attempt scoring through Quiz, retry, review and recording', () => {
		const [question, binary] = generateQuestions(longRhythmTemplate('easy'), {
			seed: 12,
			count: 2
		});
		const activity = {
			id: 'activity-long-dictation',
			topicId: 'note-names',
			layer: 'cultural' as const,
			requiresNotation: false,
			tutorial: { steps: [] },
			pool: { questions: [question] }
		};
		const onsets = longRhythmDictationExpectedOnsets(question);
		const detail = evaluateLongRhythmDictation(question, onsets);
		const failedOnset = detail.measures[0]?.expectedOnsets[0] ?? onsets[0] ?? 0;
		const partiallyWrong = onsets.map((onset) => (onset === failedOnset ? onset + 0.5 : onset));
		const allCorrect = onsets;
		let session = createQuizSession(activity, { seed: 1 });
		session = {
			...session,
			questions: [question],
			states: { [question.id]: session.states[question.id] }
		};
		session = submitQuizAnswer(session, partiallyWrong);
		expect(session.states[question.id]?.firstEvaluation?.correct).toBe(false);
		expect(session.states[question.id]?.firstEvaluation?.partialScore).toBeCloseTo(11 / 12, 10);
		expect(getQuestionScore(session, question.id)).toBeCloseTo((11 / 12) * 100, 8);
		expect(getQuizSessionScore(session).score).toBe(9.2);
		expect(getQuizSessionResults(session)[0]?.score).toBeCloseTo((11 / 12) * 100, 8);

		session = submitQuizAnswer(session, allCorrect);
		expect(session.states[question.id]?.evaluation.correct).toBe(true);
		expect(session.states[question.id]?.firstEvaluation?.correct).toBe(false);
		expect(getQuizSessionScore(session).score).toBe(9.2);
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
		const progress = recorded.topicProgress['note-names'];
		const lastSession = progress?.quiz.recentSessions.at(-1);
		expect(lastSession?.score).toBeCloseTo((11 / 12) * 100, 8);
		expect(binary).toBeDefined();
	});

	it('keeps binary questions scored 100 or 0', () => {
		const binary = instantiateQuestion(
			{
				id: 'tpl-binary-choice',
				generator: { kind: 'duration', constraints: { values: ['quarter'], tempos: [80] } },
				format: 'identify',
				perception: 'read',
				production: 'name',
				difficulty: 'easy',
				representations: ['keyboard'],
				answerControls: ['choice-selector']
			},
			{ seed: 1 }
		);
		const activity = {
			id: 'activity-binary',
			topicId: 'note-names',
			layer: 'cultural' as const,
			requiresNotation: false,
			tutorial: { steps: [] },
			pool: { questions: [binary] }
		};
		let session = createQuizSession(activity, { seed: 1 });
		session = {
			...session,
			questions: [binary],
			states: { [binary.id]: session.states[binary.id] }
		};
		session = submitQuizAnswer(session, String(binary.expectedAnswer.value));
		expect(getQuestionScore(session, binary.id)).toBe(100);
		expect(getQuizSessionScore(session).score).toBe(10);
	});
});
