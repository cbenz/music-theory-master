import { describe, expect, it } from 'vitest';
import {
	QUESTION_FORMATS,
	QuestionGenerationError,
	evaluateAnswer,
	findDiscriminateMatches,
	generateQuestions,
	instantiateQuestion,
	validateQuestionTemplate,
	type GeneratorSpec,
	type QuestionTemplate
} from './index';

function template(overrides: Partial<QuestionTemplate> = {}): QuestionTemplate {
	return {
		id: 'tpl-note-identify',
		topicId: 'note-names',
		generator: {
			kind: 'note',
			constraints: { letters: ['C', 'D', 'E'], accidentals: [0], octaves: [4] }
		},
		format: 'identify',
		perception: 'read',
		production: 'name',
		difficulty: 'easy',
		representations: ['keyboard', 'staff'],
		answerControls: ['note-selector'],
		...overrides
	};
}

const OBJECT_KINDS: GeneratorSpec[] = [
	{ kind: 'note' },
	{ kind: 'interval' },
	{
		kind: 'chord',
		constraints: { roots: ['C', 'D', 'E'], types: ['major', 'minor'], inversions: [0] }
	},
	{ kind: 'duration' },
	{ kind: 'frequency' }
];

describe('Question template validation', () => {
	it('accepts coherent templates for every format and object kind', () => {
		const valid: QuestionTemplate[] = [
			template(),
			template({
				id: 'tpl-note-discriminate',
				format: 'discriminate',
				production: 'designate',
				answerControls: ['choice-selector'],
				discriminate: { candidateCount: 3, predicate: 'highest' }
			}),
			template({
				id: 'tpl-note-construct',
				format: 'construct',
				production: 'play'
			}),
			template({
				id: 'tpl-note-fix',
				format: 'fix',
				production: 'play'
			})
		];
		for (const candidate of valid) {
			expect(validateQuestionTemplate(candidate), candidate.id).toEqual([]);
		}
	});

	it('removes compare and requires discriminate to designate', () => {
		expect(QUESTION_FORMATS).toEqual(['identify', 'discriminate', 'construct', 'fix']);
		const compareCodes = validateQuestionTemplate(template({ format: 'compare' as never })).map(
			(issue) => issue.code
		);
		expect(compareCodes).toContain('invalid-question-format');

		const discriminateAsName = validateQuestionTemplate(
			template({ format: 'discriminate', production: 'name' })
		).map((issue) => issue.code);
		expect(discriminateAsName).toContain('incoherent-classification');

		const designateAsIdentify = validateQuestionTemplate(
			template({ format: 'identify', production: 'designate' })
		).map((issue) => issue.code);
		expect(designateAsIdentify).toContain('incoherent-classification');
	});

	it('rejects incoherent representation, answer control and generator combinations', () => {
		const codesFor = (overrides: Partial<QuestionTemplate>) =>
			validateQuestionTemplate(template(overrides)).map((issue) => issue.code);

		expect(codesFor({ representations: [] })).toContain('invalid-representation-list');
		expect(codesFor({ representations: ['keyboard', 'keyboard'] })).toContain(
			'duplicate-representation'
		);
		expect(codesFor({ representations: ['audio'], perception: 'read' })).toContain(
			'invalid-representation-combination'
		);
		expect(codesFor({ representations: ['keyboard'], production: 'write' })).toContain(
			'invalid-representation-combination'
		);
		expect(codesFor({ answerControls: ['piano-roll-picker' as never] })).toContain(
			'invalid-answer-control'
		);
		expect(
			codesFor({ representations: ['piano-roll'], answerControls: ['note-selector'] })
		).toContain('incompatible-answer-control-representation');
		expect(
			codesFor({
				generator: {
					kind: 'chord',
					constraints: { roots: ['C'], types: ['major'], inversions: [3] }
				}
			})
		).toContain('empty-generator-subset');
		expect(
			codesFor({
				format: 'discriminate',
				production: 'designate',
				discriminate: { candidateCount: 1, predicate: 'highest' }
			})
		).toContain('invalid-discriminate-candidates');
		expect(
			codesFor({
				format: 'discriminate',
				production: 'designate',
				discriminate: { candidateCount: 3, predicate: 'largest' }
			})
		).toContain('invalid-discriminate-predicate');
		expect(codesFor({ generator: { kind: 'note', constraints: { letters: [] } } })).toContain(
			'empty-constraint-list'
		);
		expect(codesFor({ difficulty: 'impossible' as never })).toContain('invalid-difficulty');
	});

	it('rejects discriminate templates whose generator cannot supply enough distinct candidates', () => {
		const issues = validateQuestionTemplate(
			template({
				generator: {
					kind: 'interval',
					constraints: { roots: ['C4'], natures: ['major-third'] }
				},
				format: 'discriminate',
				production: 'designate',
				representations: ['keyboard'],
				discriminate: { candidateCount: 3, predicate: 'largest' }
			})
		);
		expect(issues.map((issue) => issue.code)).toContain('insufficient-discriminate-candidates');
	});
});

describe('Question generation', () => {
	it('is deterministic for a seed and chooses coherent classification, representation and Answer control', () => {
		const tpl = template();
		const first = generateQuestions(tpl, { seed: 42, count: 4 });
		const second = generateQuestions(tpl, { seed: 42, count: 4 });
		expect(first).toHaveLength(4);
		expect(JSON.stringify(first)).toBe(JSON.stringify(second));
		expect(new Set(first.map((question) => question.id)).size).toBeGreaterThan(0);

		for (const question of first) {
			expect(question.format).toBe('identify');
			expect(question.perception).toBe('read');
			expect(question.production).toBe('name');
			expect(question.difficulty).toBe('easy');
			expect(question.typeLabel).toEqual({
				object: 'note',
				perception: 'read',
				production: 'name',
				format: 'identify'
			});
			expect(question.representations).toHaveLength(1);
			expect(['keyboard', 'staff']).toContain(question.representations[0]);
			expect(question.answerControl).toBe('note-selector');
			expect(question.statement.messageKey).toBeTruthy();
			expect(question.generated?.object.kind).toBe('note');
		}
	});

	it('generates every allowed format and object kind with a readable type label', () => {
		const allowedFormatsByKind: Record<
			GeneratorSpec['kind'],
			Array<(typeof QUESTION_FORMATS)[number]>
		> = {
			note: ['identify', 'discriminate', 'construct', 'fix'],
			interval: ['identify', 'discriminate', 'construct', 'fix'],
			chord: ['identify', 'construct', 'fix'],
			duration: ['identify', 'discriminate', 'fix'],
			frequency: ['identify', 'discriminate', 'fix'],
			'note-dictation': ['construct'],
			'written-rhythm-dictation': ['construct'],
			'tapped-rhythm-dictation': ['construct'],
			'long-rhythm-dictation': ['construct']
		};
		const controlsFor = (
			kind: GeneratorSpec['kind'],
			format: (typeof QUESTION_FORMATS)[number]
		): QuestionTemplate['answerControls'] => {
			if (format === 'discriminate') return ['choice-selector'];
			if (kind === 'duration') return ['choice-selector'];
			if (kind === 'frequency') return ['number-input'];
			const selectorByKind: Partial<
				Record<GeneratorSpec['kind'], QuestionTemplate['answerControls']>
			> = {
				note: ['note-selector'],
				interval: ['interval-selector'],
				chord: ['chord-selector']
			};
			return selectorByKind[kind] ?? [];
		};
		for (const generator of OBJECT_KINDS) {
			for (const format of allowedFormatsByKind[generator.kind]) {
				const production =
					format === 'discriminate'
						? 'designate'
						: format === 'construct' || format === 'fix'
							? 'play'
							: 'name';
				const tpl = template({
					id: `tpl-${generator.kind}-${format}`,
					generator,
					format,
					production,
					representations: generator.kind === 'chord' ? ['keyboard'] : ['keyboard', 'staff'],
					answerControls: controlsFor(generator.kind, format),
					discriminate:
						format === 'discriminate'
							? {
									candidateCount: 3,
									predicate:
										generator.kind === 'interval'
											? 'largest'
											: generator.kind === 'duration'
												? 'longest'
												: 'highest'
								}
							: undefined
				});
				const questions = generateQuestions(tpl, { seed: 7, count: 2 });
				expect(questions, `${generator.kind}/${format}`).toHaveLength(2);
				for (const question of questions) {
					expect(question.typeLabel).toEqual({
						object: generator.kind,
						perception: 'read',
						production,
						format
					});
					expect(question.statement.messageKey).toBeTruthy();
					const controls = controlsFor(generator.kind, format);
					expect(question.answerControl).toBeDefined();
					expect(controls).toContain(question.answerControl);
				}
			}
		}
	});

	it('rejects formats and Answer controls the object properties disallow', () => {
		const chordDiscriminate = validateQuestionTemplate(
			template({
				generator: { kind: 'chord' },
				format: 'discriminate',
				production: 'designate',
				representations: ['keyboard'],
				answerControls: ['chord-selector'],
				discriminate: { candidateCount: 3, predicate: 'highest' }
			})
		).map((issue) => issue.code);
		expect(chordDiscriminate).toContain('invalid-discriminate-predicate');
		expect(chordDiscriminate).toContain('incompatible-question-format');

		const durationConstruct = validateQuestionTemplate(
			template({
				generator: { kind: 'duration' },
				format: 'construct',
				production: 'play',
				representations: ['keyboard'],
				answerControls: []
			})
		).map((issue) => issue.code);
		expect(durationConstruct).toContain('incompatible-question-format');

		const wrongSelector = validateQuestionTemplate(
			template({
				generator: { kind: 'note' },
				answerControls: ['chord-selector'],
				representations: ['keyboard']
			})
		).map((issue) => issue.code);
		expect(wrongSelector).toContain('incompatible-answer-control');

		const builderTemplate = validateQuestionTemplate(
			template({
				generator: { kind: 'note' },
				format: 'construct',
				production: 'play',
				representations: ['piano-roll'],
				answerControls: ['note-builder']
			})
		);
		expect(builderTemplate).toEqual([]);
	});

	it('guarantees a unique matching object for discriminate', () => {
		const tpl = template({
			id: 'tpl-interval-discriminate',
			generator: {
				kind: 'interval',
				constraints: { roots: ['C4'], numbers: [2, 3, 4, 5] }
			},
			format: 'discriminate',
			perception: 'hear',
			production: 'designate',
			difficulty: 'medium',
			representations: ['keyboard'],
			answerControls: ['choice-selector'],
			discriminate: { candidateCount: 3, predicate: 'largest' }
		});

		for (let seed = 1; seed <= 12; seed += 1) {
			const question = generateQuestions(tpl, { seed, count: 1 })[0];
			const candidates = question.generated?.candidates ?? [];
			expect(candidates).toHaveLength(3);
			const matches = findDiscriminateMatches(candidates, 'largest');
			expect(matches).toHaveLength(1);
			expect(question.expectedAnswer.type).toBe('choice');
			expect(question.expectedAnswer.value).toBe(matches[0]?.id);
			expect(question.generated?.object.id).toBe(matches[0]?.id);
			const optionIds = (question.parameters?.options as Array<{ id: string }>).map(
				(option) => option.id
			);
			expect(optionIds.sort()).toEqual(candidates.map((candidate) => candidate.id).sort());
		}
	});

	it('generates selector-compatible interval answers and never throws on discriminate answers', () => {
		const identify = template({
			id: 'tpl-interval-identify',
			generator: { kind: 'interval', constraints: { roots: ['C4'], numbers: [3, 5] } },
			format: 'identify',
			perception: 'hear',
			production: 'name',
			representations: ['keyboard'],
			answerControls: ['interval-selector']
		});
		const identifyQuestion = generateQuestions(identify, { seed: 2, count: 1 })[0];
		expect(identifyQuestion).toBeDefined();
		if (!identifyQuestion) throw new Error('expected interval question');
		expect(identifyQuestion.answerControl).toBe('interval-selector');
		expect(identifyQuestion.expectedAnswer.type).toBe('choice');
		expect(() => evaluateAnswer(identifyQuestion, { number: 3, quality: 'major' })).not.toThrow();

		const discriminate = template({
			id: 'tpl-interval-discriminate-choice',
			generator: { kind: 'interval', constraints: { roots: ['C4'], numbers: [2, 3, 4, 5] } },
			format: 'discriminate',
			perception: 'hear',
			production: 'designate',
			representations: ['keyboard'],
			answerControls: ['choice-selector'],
			discriminate: { candidateCount: 3, predicate: 'largest' }
		});
		const question = generateQuestions(discriminate, { seed: 2, count: 1 })[0];
		expect(question).toBeDefined();
		if (!question) throw new Error('expected discriminate question');
		expect(question.answerControl).toBe('choice-selector');
		expect(question.expectedAnswer.type).toBe('choice');
		expect(evaluateAnswer(question, question.expectedAnswer.value)).toMatchObject({
			status: 'correct',
			correct: true
		});
		expect(() => evaluateAnswer(question, 'wrong')).not.toThrow();
	});

	it('rejects insufficient or incoherent combinations with typed errors', () => {
		const insufficient = template({
			generator: {
				kind: 'interval',
				constraints: { roots: ['C4'], natures: ['major-third'] }
			},
			format: 'discriminate',
			production: 'designate',
			representations: ['keyboard'],
			answerControls: ['choice-selector'],
			discriminate: { candidateCount: 3, predicate: 'largest' }
		});
		expect(() => generateQuestions(insufficient, { seed: 1, count: 1 })).toThrow(
			QuestionGenerationError
		);
		try {
			generateQuestions(insufficient, { seed: 1, count: 1 });
		} catch (error) {
			expect(error).toBeInstanceOf(QuestionGenerationError);
			expect((error as QuestionGenerationError).issues.map((issue) => issue.code)).toContain(
				'insufficient-discriminate-candidates'
			);
		}

		const incoherent = template({ format: 'discriminate', production: 'name' });
		expect(() => instantiateQuestion(incoherent)).toThrow(QuestionGenerationError);
	});
});

describe('Generated note answer parameters', () => {
	it('hides accidental controls when only natural notes are generated', () => {
		const natural = generateQuestions(template(), { seed: 1, count: 1 })[0];
		expect(natural?.parameters?.allowAccidentals).toBe(false);

		const withAccidentals = generateQuestions(
			template({
				generator: {
					kind: 'note',
					constraints: { letters: ['C', 'D'], accidentals: [-1, 0, 1], octaves: [4] }
				}
			}),
			{ seed: 1, count: 1 }
		)[0];
		expect(withAccidentals?.parameters?.allowAccidentals).toBe(true);
	});
});
