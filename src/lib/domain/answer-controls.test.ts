import { describe, expect, it } from 'vitest';
import {
	ANSWER_CONTROL_IDS,
	validateQuestionTemplate,
	getAnswerControlDefinition,
	type QuestionTemplate,
	getCompatibleAnswerControls,
	getCompatibleRepresentations,
	isAnswerControlCompatible,
	isAnswerControlId,
	resolveAnswerControlRepresentation,
	validateAnswerControlPair,
	type Question
} from './index';

describe('Answer control capability matrix', () => {
	it('exposes Selector and Builder Answer controls with their family and selection mode', () => {
		expect(ANSWER_CONTROL_IDS).toEqual([
			'note-selector',
			'interval-selector',
			'chord-selector',
			'note-builder',
			'interval-builder',
			'chord-builder',
			'choice-selector',
			'number-input',
			'note-dictation',
			'written-rhythm-dictation',
			'tapped-rhythm-dictation',
			'long-rhythm-dictation'
		]);
		expect(getAnswerControlDefinition('note-dictation')).toMatchObject({
			family: 'dictation',
			selection: 'multi',
			representations: ['piano-roll']
		});
		expect(getAnswerControlDefinition('written-rhythm-dictation')).toMatchObject({
			family: 'dictation',
			selection: 'multi',
			representations: ['piano-roll']
		});
		expect(getAnswerControlDefinition('tapped-rhythm-dictation')).toMatchObject({
			family: 'dictation',
			selection: 'multi',
			representations: ['audio', 'staff', 'piano-roll']
		});
		expect(getAnswerControlDefinition('long-rhythm-dictation')).toMatchObject({
			family: 'dictation',
			selection: 'multi',
			representations: ['audio', 'staff', 'piano-roll']
		});
		expect(getAnswerControlDefinition('note-selector')).toMatchObject({
			family: 'selector',
			selection: 'single'
		});
		expect(getAnswerControlDefinition('interval-selector')).toMatchObject({
			family: 'selector',
			selection: 'single'
		});
		expect(getAnswerControlDefinition('chord-selector')).toMatchObject({
			family: 'selector',
			selection: 'multi'
		});
		for (const builder of ['note-builder', 'interval-builder', 'chord-builder'] as const) {
			expect(getAnswerControlDefinition(builder).family).toBe('builder');
			expect(getCompatibleRepresentations(builder)).toEqual(['keyboard', 'piano-roll']);
		}
		expect(isAnswerControlId('note-selector')).toBe(true);
		expect(isAnswerControlId('interval-builder')).toBe(true);
		expect(isAnswerControlId('piano-roll-picker')).toBe(false);
	});

	it('keeps Selectors off the piano roll and Builders on keyboard and piano roll', () => {
		expect(isAnswerControlCompatible('note-selector', 'keyboard')).toBe(true);
		expect(isAnswerControlCompatible('note-selector', 'staff')).toBe(true);
		expect(isAnswerControlCompatible('note-selector', 'piano-roll')).toBe(false);
		expect(isAnswerControlCompatible('interval-selector', 'piano-roll')).toBe(false);
		expect(isAnswerControlCompatible('chord-selector', 'keyboard')).toBe(true);
		expect(isAnswerControlCompatible('chord-selector', 'staff')).toBe(true);
		expect(isAnswerControlCompatible('chord-selector', 'piano-roll')).toBe(false);
		expect(isAnswerControlCompatible('chord-selector', 'audio')).toBe(false);
		for (const builder of ['note-builder', 'interval-builder', 'chord-builder'] as const) {
			expect(isAnswerControlCompatible(builder, 'keyboard')).toBe(true);
			expect(isAnswerControlCompatible(builder, 'piano-roll')).toBe(true);
			expect(isAnswerControlCompatible(builder, 'staff')).toBe(false);
			expect(isAnswerControlCompatible(builder, 'audio')).toBe(false);
		}
	});

	it('derives compatible controls and representations from the same matrix', () => {
		expect(getCompatibleAnswerControls('keyboard')).toEqual([
			'note-selector',
			'interval-selector',
			'chord-selector',
			'note-builder',
			'interval-builder',
			'chord-builder',
			'choice-selector',
			'number-input'
		]);
		expect(getCompatibleAnswerControls('audio')).toContain('tapped-rhythm-dictation');
		expect(getCompatibleAnswerControls('piano-roll')).toEqual([
			'note-builder',
			'interval-builder',
			'chord-builder',
			'note-dictation',
			'written-rhythm-dictation',
			'tapped-rhythm-dictation',
			'long-rhythm-dictation'
		]);
		expect(getCompatibleRepresentations('note-selector')).toContain('keyboard');
		expect(getCompatibleRepresentations('note-selector')).not.toContain('piano-roll');
		expect(getCompatibleRepresentations('chord-selector')).not.toContain('piano-roll');
		expect(resolveAnswerControlRepresentation('chord-selector', ['audio', 'staff'])).toBe('staff');
		expect(resolveAnswerControlRepresentation('note-selector', ['piano-roll', 'audio'])).toBe(
			'audio'
		);
		expect(resolveAnswerControlRepresentation('note-selector', ['piano-roll'])).toBeUndefined();
		expect(resolveAnswerControlRepresentation('chord-builder', ['audio', 'piano-roll'])).toBe(
			'piano-roll'
		);
	});

	it('reports incompatible Answer control and Representation pairs', () => {
		expect(validateAnswerControlPair('note-selector', 'piano-roll')).toHaveLength(1);
		expect(validateAnswerControlPair('note-selector', 'keyboard')).toEqual([]);
		expect(validateAnswerControlPair('chord-selector', 'piano-roll')).toHaveLength(1);
		expect(validateAnswerControlPair('chord-builder', 'piano-roll')).toEqual([]);
		const issues = validateAnswerControlPair('chord-selector', 'audio');
		expect(issues).toHaveLength(1);
		expect(issues[0]?.code).toBe('incompatible-answer-control-representation');
	});
});

describe('Question Answer control validation', () => {
	function noteQuestion(overrides: Partial<Question> = {}): Question {
		return {
			id: 'q-note',
			topicId: 'note-names',
			layer: 'cultural',
			perception: 'read',
			production: 'name',
			format: 'identify',
			statement: { text: 'Name this note' },
			expectedAnswer: { type: 'note', value: { name: 'C', accidental: 0 } },
			representations: ['keyboard'],
			...overrides
		};
	}

	async function catalogWithQuestion(question: Question) {
		const { contentCatalog } = await import('./index');
		return {
			...contentCatalog,
			topics: contentCatalog.topics.map((topic) =>
				topic.id === 'note-names'
					? {
							...topic,
							activity: {
								...topic.activity,
								pool: {
									...topic.activity.pool,
									questions: [question, ...topic.activity.pool.questions]
								}
							}
						}
					: topic
			)
		};
	}

	it('accepts a compatible Answer control declaration', async () => {
		const { validateCatalog } = await import('./index');
		const catalog = await catalogWithQuestion(noteQuestion({ answerControl: 'note-selector' }));
		expect(validateCatalog(catalog)).toEqual([]);
	});

	it('rejects a Question whose representations do not support its Answer control', async () => {
		const { validateCatalog } = await import('./index');
		const catalog = await catalogWithQuestion(
			noteQuestion({ representations: ['piano-roll'], answerControl: 'note-selector' })
		);
		const codes = validateCatalog(catalog).map((issue) => issue.code);
		expect(codes).toContain('incompatible-answer-control-representation');
	});

	it('requires an explicit Answer control on v3 authored Questions and rejects invalid shapes', async () => {
		const { validateCatalog } = await import('./index');
		const missing = noteQuestion({
			id: 'q-missing-control',
			production: 'designate',
			format: 'discriminate',
			expectedAnswer: { type: 'note-relation', value: 'higher' },
			representations: ['keyboard'],
			parameters: {
				kind: 'visual-comparison',
				referenceNoteId: 'C4',
				surface: 'buttons',
				options: [
					{ id: 'C4', messageKey: 'content_opt_c4_aaa025b3' },
					{ id: 'A4', messageKey: 'content_opt_a4_de69a629' }
				]
			}
		});
		expect(
			validateCatalog(await catalogWithQuestion(missing)).map((issue) => issue.code)
		).toContain('missing-answer-control');

		const invalidBuilder = noteQuestion({
			id: 'q-invalid-builder',
			format: 'construct',
			production: 'play',
			expectedAnswer: { type: 'chord', value: { root: 'C', quality: 'major' } },
			answerControl: 'note-builder'
		});
		const invalidCodes = validateCatalog(await catalogWithQuestion(invalidBuilder)).map(
			(issue) => issue.code
		);
		expect(invalidCodes).toContain('invalid-builder-answer');

		const wrongObjectKind = noteQuestion({
			id: 'q-wrong-kind-builder',
			format: 'construct',
			production: 'play',
			expectedAnswer: { type: 'chord', value: { root: 'C', quality: 'major' } },
			representations: ['keyboard'],
			parameters: { kind: 'chord' },
			answerControl: 'note-builder'
		});
		expect(
			validateCatalog(await catalogWithQuestion(wrongObjectKind)).map((issue) => issue.code)
		).toContain('incompatible-answer-control');
	});

	it('rejects empty template Answer control lists and format mismatches', () => {
		const base: QuestionTemplate = {
			id: 'tpl-duration',
			topicId: 'note-length',
			generator: { kind: 'duration' as const },
			format: 'identify' as const,
			perception: 'read' as const,
			production: 'name' as const,
			difficulty: 'easy' as const,
			representations: ['keyboard'],
			answerControls: []
		};
		expect(validateQuestionTemplate(base).map((issue) => issue.code)).toContain(
			'invalid-answer-control-list'
		);
		expect(
			validateQuestionTemplate({
				...base,
				id: 'tpl-note-discriminate-wrong-control',
				generator: {
					kind: 'note',
					constraints: { letters: ['C'], accidentals: [0], octaves: [4] }
				},
				format: 'discriminate',
				production: 'designate',
				answerControls: ['note-selector'],
				discriminate: { candidateCount: 3, predicate: 'highest' }
			}).map((issue) => issue.code)
		).toContain('incompatible-answer-control');
	});
});

describe('Selector answer shape validation', () => {
	async function catalogWithQuestion(question: Question) {
		const { contentCatalog } = await import('./index');
		return {
			...contentCatalog,
			topics: contentCatalog.topics.map((topic) =>
				topic.id === 'note-names'
					? {
							...topic,
							activity: {
								...topic.activity,
								pool: {
									...topic.activity.pool,
									questions: [question, ...topic.activity.pool.questions]
								}
							}
						}
					: topic
			)
		};
	}

	function selectorQuestion(overrides: Partial<Question> = {}): Question {
		return {
			id: 'q-selector-shape',
			topicId: 'note-names',
			layer: 'cultural',
			perception: 'read',
			production: 'name',
			format: 'identify',
			statement: { text: 'Answer this.' },
			expectedAnswer: { type: 'note', value: { name: 'C', accidental: 0 } },
			representations: ['keyboard'],
			...overrides
		};
	}

	it('accepts selector-shaped expected answers for the three Selector controls', async () => {
		const { validateCatalog } = await import('./index');
		const variants: Question[] = [
			selectorQuestion({
				answerControl: 'note-selector',
				expectedAnswer: { type: 'note', value: { name: 'F', accidental: 1 } }
			}),
			selectorQuestion({
				answerControl: 'interval-selector',
				expectedAnswer: { type: 'interval', value: { number: 5, quality: 'perfect' } }
			}),
			selectorQuestion({
				answerControl: 'chord-selector',
				expectedAnswer: { type: 'chord', value: { root: 'Bb', quality: 'major' } }
			})
		];
		for (const variant of variants) {
			expect(validateCatalog(await catalogWithQuestion(variant))).toEqual([]);
		}
	});

	it('rejects an invalid interval number-quality combination', async () => {
		const { validateCatalog } = await import('./index');
		const catalog = await catalogWithQuestion(
			selectorQuestion({
				answerControl: 'interval-selector',
				expectedAnswer: { type: 'interval', value: { number: 3, quality: 'perfect' } }
			})
		);
		expect(validateCatalog(catalog).map((issue) => issue.code)).toContain(
			'invalid-selector-answer'
		);
	});

	it('rejects an expected answer shape that does not match its selector', async () => {
		const { validateCatalog } = await import('./index');
		const catalog = await catalogWithQuestion(
			selectorQuestion({
				answerControl: 'chord-selector',
				expectedAnswer: { type: 'note', value: { name: 'C', accidental: 0 } }
			})
		);
		expect(validateCatalog(catalog).map((issue) => issue.code)).toContain(
			'invalid-selector-answer'
		);
	});

	it('rejects invalid selector component lists', async () => {
		const { validateCatalog } = await import('./index');
		const catalog = await catalogWithQuestion(
			selectorQuestion({
				answerControl: 'note-selector',
				expectedAnswer: { type: 'note', value: { name: 'C', accidental: 0 } },
				parameters: { kind: 'note', components: ['letter', 'unknown'] }
			})
		);
		expect(validateCatalog(catalog).map((issue) => issue.code)).toContain(
			'invalid-selector-components'
		);
	});
});
