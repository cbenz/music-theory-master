import { describe, expect, it } from 'vitest';
import {
	evaluateAnswer,
	evaluateBuilderQuestionAnswer,
	evaluateBuilderSelection,
	getBuilderCardinality,
	selectBuilderNote,
	validateBuilderAnswer,
	type Question
} from './index';

describe('Builder cardinality and selection', () => {
	it('exposes fixed Note and Interval cardinality and configurable Chord cardinality', () => {
		expect(getBuilderCardinality('note-builder')).toBe(1);
		expect(getBuilderCardinality('interval-builder')).toBe(2);
		expect(getBuilderCardinality('chord-builder')).toBe(3);
		expect(getBuilderCardinality('chord-builder', { chordCardinality: 4 })).toBe(4);
		expect(getBuilderCardinality('chord-builder', { chordCardinality: 0 })).toBe(3);
	});

	it('keeps one note in NoteBuilder, replacing the previous selection', () => {
		expect(selectBuilderNote('note-builder', [], 'C4')).toEqual(['C4']);
		expect(selectBuilderNote('note-builder', ['C4'], 'E4')).toEqual(['E4']);
		expect(selectBuilderNote('note-builder', ['C4'], 'C4')).toEqual([]);
	});

	it('stops IntervalBuilder at two notes and ignores a third until one is removed', () => {
		expect(selectBuilderNote('interval-builder', [], 'C4')).toEqual(['C4']);
		expect(selectBuilderNote('interval-builder', ['C4'], 'E4')).toEqual(['C4', 'E4']);
		expect(selectBuilderNote('interval-builder', ['C4', 'E4'], 'G4')).toEqual(['C4', 'E4']);
		expect(selectBuilderNote('interval-builder', ['C4', 'E4'], 'C4')).toEqual(['E4']);
		expect(selectBuilderNote('interval-builder', ['E4'], 'G4')).toEqual(['E4', 'G4']);
	});

	it('caps ChordBuilder at its cardinality, defaulting to a triad', () => {
		expect(selectBuilderNote('chord-builder', ['C4', 'E4'], 'G4')).toEqual(['C4', 'E4', 'G4']);
		expect(selectBuilderNote('chord-builder', ['C4', 'E4', 'G4'], 'B4')).toEqual([
			'C4',
			'E4',
			'G4'
		]);
		expect(
			selectBuilderNote('chord-builder', ['C4', 'E4', 'G4'], 'B4', { chordCardinality: 4 })
		).toEqual(['C4', 'E4', 'G4', 'B4']);
	});
});

describe('Builder answer validation and evaluation', () => {
	it('validates complete pitched note ids and cardinality per Builder', () => {
		expect(validateBuilderAnswer('note-builder', ['C4'])).toEqual([]);
		expect(validateBuilderAnswer('note-builder', 'C4')).toEqual([]);
		expect(validateBuilderAnswer('interval-builder', ['C4', 'E4'])).toEqual([]);
		expect(validateBuilderAnswer('chord-builder', ['C4', 'E4', 'G4'])).toEqual([]);
		expect(
			validateBuilderAnswer('chord-builder', ['C4', 'E4', 'G4', 'B4'], { chordCardinality: 4 })
		).toEqual([]);

		const codes = (issues: ReturnType<typeof validateBuilderAnswer>) =>
			issues.map((issue) => issue.code);
		expect(codes(validateBuilderAnswer('note-builder', ['C']))).toContain('invalid-builder-note');
		expect(codes(validateBuilderAnswer('interval-builder', ['C4']))).toContain(
			'invalid-builder-cardinality'
		);
		expect(codes(validateBuilderAnswer('interval-builder', ['C4', 'C4']))).toContain(
			'duplicate-builder-note'
		);
		expect(codes(validateBuilderAnswer('chord-builder', []))).toContain('empty-builder-answer');
		expect(codes(validateBuilderAnswer('chord-builder', ['C4', 'E4', 'G4', 'B4']))).toContain(
			'invalid-builder-cardinality'
		);
		expect(codes(validateBuilderAnswer('note-builder', 42))).toContain('invalid-builder-answer');
	});

	it('evaluates complete pitched Builder answers against expected notes', () => {
		expect(evaluateBuilderSelection('note-builder', ['C4'], ['C4'])).toMatchObject({
			status: 'correct',
			correct: true
		});
		expect(evaluateBuilderSelection('note-builder', ['C5'], ['C4'])).toMatchObject({
			status: 'incorrect',
			correct: false
		});
		expect(evaluateBuilderSelection('note-builder', ['D4'], ['C4']).correct).toBe(false);
		expect(evaluateBuilderSelection('note-builder', [], ['C4']).status).toBe('unanswered');
		expect(evaluateBuilderSelection('interval-builder', ['E4', 'C4'], ['C4', 'E4']).correct).toBe(
			true
		);
		expect(
			evaluateBuilderSelection('chord-builder', ['G4', 'C4', 'E4'], ['C4', 'E4', 'G4']).correct
		).toBe(true);
		expect(
			evaluateBuilderSelection('chord-builder', ['C4', 'E4', 'G4', 'B4'], ['C4', 'E4', 'G4'], {
				chordCardinality: 4
			}).correct
		).toBe(false);
	});

	it('evaluates Builder answers through the Question evaluator with pitched octave checks', () => {
		const base = {
			topicId: 'note-pitch',
			layer: 'cultural' as const,
			perception: 'read' as const,
			production: 'play' as const,
			format: 'construct' as const,
			statement: { text: 'Build it' }
		};
		const noteQuestion: Question = {
			...base,
			id: 'q-note-builder',
			expectedAnswer: { type: 'note', value: { name: 'C', accidental: 0 } },
			representations: ['keyboard'],
			answerControl: 'note-builder',
			generated: {
				templateId: 'tpl',
				object: {
					kind: 'note',
					id: 'C4',
					note: {
						id: 'C4',
						name: 'C',
						letter: 'C',
						accidental: 0,
						octave: 4,
						pitchClass: 0,
						midi: 60,
						frequencyHz: 261.63,
						degree: 1,
						solfege: 'do'
					}
				}
			}
		};
		expect(evaluateAnswer(noteQuestion, ['C4']).correct).toBe(true);
		expect(evaluateAnswer(noteQuestion, ['C5']).correct).toBe(false);
		expect(
			evaluateBuilderQuestionAnswer({ ...noteQuestion, generated: undefined }, ['C4'])?.correct
		).toBe(true);
		expect(
			evaluateBuilderQuestionAnswer({ ...noteQuestion, generated: undefined }, ['D4'])?.correct
		).toBe(false);
		expect(evaluateAnswer(noteQuestion, []).status).toBe('unanswered');
		expect(evaluateAnswer(noteQuestion, { name: 'C', accidental: 0 }).status).toBe('unanswered');

		const intervalQuestion: Question = {
			...base,
			id: 'q-interval-builder',
			expectedAnswer: { type: 'choice', value: 'major-third' },
			representations: ['keyboard'],
			answerControl: 'interval-builder'
		};
		expect(evaluateAnswer(intervalQuestion, ['C4', 'E4']).correct).toBe(true);
		expect(evaluateAnswer(intervalQuestion, ['E4', 'C4']).correct).toBe(true);
		expect(evaluateAnswer(intervalQuestion, ['C4', 'F4']).correct).toBe(false);
		expect(evaluateAnswer(intervalQuestion, ['C4']).status).toBe('unanswered');

		const chordQuestion: Question = {
			...base,
			id: 'q-chord-builder',
			expectedAnswer: { type: 'chord', value: { root: 'C', quality: 'major' } },
			representations: ['keyboard'],
			answerControl: 'chord-builder'
		};
		expect(evaluateAnswer(chordQuestion, ['C4', 'E4', 'G4']).correct).toBe(true);
		expect(evaluateAnswer(chordQuestion, ['E4', 'G4', 'C5']).correct).toBe(true);
		expect(evaluateAnswer(chordQuestion, ['C4', 'E4', 'G#4']).correct).toBe(false);
		expect(evaluateAnswer(chordQuestion, ['C4', 'E4']).status).toBe('unanswered');
	});
});
