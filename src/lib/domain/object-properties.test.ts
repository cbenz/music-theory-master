import { describe, expect, it } from 'vitest';
import {
	OBJECT_PROPERTIES,
	getAllowedAnswerControls,
	getAllowedDiscriminatePredicates,
	getAllowedQuestionFormats,
	getObjectProperties,
	type GeneratorKind
} from './index';

describe('OBJECT_PROPERTIES registry', () => {
	it('describes every Generator kind', () => {
		const kinds: GeneratorKind[] = [
			'note',
			'interval',
			'chord',
			'duration',
			'frequency',
			'note-dictation',
			'written-rhythm-dictation',
			'tapped-rhythm-dictation',
			'long-rhythm-dictation'
		];
		expect(Object.keys(OBJECT_PROPERTIES).sort()).toEqual([...kinds].sort());
		for (const kind of kinds) {
			expect(getObjectProperties(kind).kind).toBe(kind);
		}
	});

	it('marks chords as not comparable and keeps pitch, size and length comparisons on other kinds', () => {
		expect(OBJECT_PROPERTIES.note.comparable).toMatchObject({
			axis: 'pitch',
			predicates: ['highest', 'lowest']
		});
		expect(OBJECT_PROPERTIES.frequency.comparable).toMatchObject({
			axis: 'pitch',
			predicates: ['highest', 'lowest']
		});
		expect(OBJECT_PROPERTIES.interval.comparable).toMatchObject({
			axis: 'size',
			predicates: ['largest', 'smallest']
		});
		expect(OBJECT_PROPERTIES.duration.comparable).toMatchObject({
			axis: 'length',
			predicates: ['longest', 'shortest']
		});
		expect(OBJECT_PROPERTIES.chord.comparable).toBeNull();
	});

	it('marks intervals and chords invertible while a note stays a note', () => {
		expect(OBJECT_PROPERTIES.note.invertible).toBe(false);
		expect(OBJECT_PROPERTIES.interval.invertible).toBe(true);
		expect(OBJECT_PROPERTIES.chord.invertible).toBe(true);
		expect(OBJECT_PROPERTIES.duration.invertible).toBe(false);
		expect(OBJECT_PROPERTIES.frequency.invertible).toBe(false);
	});

	it('describes nameable, selectable, buildable and fixable capabilities', () => {
		for (const [kind, properties] of Object.entries(OBJECT_PROPERTIES)) {
			if (
				kind === 'note-dictation' ||
				kind === 'written-rhythm-dictation' ||
				kind === 'tapped-rhythm-dictation' ||
				kind === 'long-rhythm-dictation'
			) {
				expect(properties.nameable).toBe(false);
				expect(properties.fixable).toBe(false);
				expect(properties.selectable).toBe(false);
				expect(properties.buildable).toBe(true);
				continue;
			}
			expect(properties.nameable).toBe(true);
			expect(properties.fixable).toBe(true);
		}
		expect(OBJECT_PROPERTIES.note).toMatchObject({ selectable: true, buildable: true });
		expect(OBJECT_PROPERTIES.interval).toMatchObject({ selectable: true, buildable: true });
		expect(OBJECT_PROPERTIES.chord).toMatchObject({ selectable: true, buildable: true });
		expect(OBJECT_PROPERTIES.duration).toMatchObject({ selectable: false, buildable: false });
		expect(OBJECT_PROPERTIES.frequency).toMatchObject({ selectable: false, buildable: false });
	});

	it('derives allowed discriminate predicates per kind', () => {
		expect(getAllowedDiscriminatePredicates('note')).toEqual(['highest', 'lowest']);
		expect(getAllowedDiscriminatePredicates('frequency')).toEqual(['highest', 'lowest']);
		expect(getAllowedDiscriminatePredicates('interval')).toEqual(['largest', 'smallest']);
		expect(getAllowedDiscriminatePredicates('duration')).toEqual(['longest', 'shortest']);
		expect(getAllowedDiscriminatePredicates('chord')).toEqual([]);
	});

	it('derives allowed Question formats per kind', () => {
		expect(getAllowedQuestionFormats('note')).toEqual([
			'identify',
			'discriminate',
			'construct',
			'fix'
		]);
		expect(getAllowedQuestionFormats('interval')).toEqual([
			'identify',
			'discriminate',
			'construct',
			'fix'
		]);
		expect(getAllowedQuestionFormats('chord')).toEqual(['identify', 'construct', 'fix']);
		expect(getAllowedQuestionFormats('duration')).toEqual(['identify', 'discriminate', 'fix']);
		expect(getAllowedQuestionFormats('frequency')).toEqual(['identify', 'discriminate', 'fix']);
		expect(getAllowedQuestionFormats('note-dictation')).toEqual(['construct']);
		expect(getAllowedQuestionFormats('written-rhythm-dictation')).toEqual(['construct']);
		expect(getAllowedQuestionFormats('tapped-rhythm-dictation')).toEqual(['construct']);
		expect(getAllowedQuestionFormats('long-rhythm-dictation')).toEqual(['construct']);
	});

	it('derives Selector and Builder Answer controls from capabilities', () => {
		expect(getAllowedAnswerControls('note')).toEqual([
			'note-selector',
			'note-builder',
			'choice-selector'
		]);
		expect(getAllowedAnswerControls('interval')).toEqual([
			'interval-selector',
			'interval-builder',
			'choice-selector'
		]);
		expect(getAllowedAnswerControls('chord')).toEqual(['chord-selector', 'chord-builder']);
		expect(getAllowedAnswerControls('duration')).toEqual(['choice-selector']);
		expect(getAllowedAnswerControls('frequency')).toEqual(['choice-selector', 'number-input']);
		expect(getAllowedAnswerControls('note-dictation')).toEqual(['note-dictation']);
		expect(getAllowedAnswerControls('written-rhythm-dictation')).toEqual([
			'written-rhythm-dictation'
		]);
		expect(getAllowedAnswerControls('tapped-rhythm-dictation')).toEqual([
			'tapped-rhythm-dictation'
		]);
		expect(getAllowedAnswerControls('long-rhythm-dictation')).toEqual(['long-rhythm-dictation']);
	});
});
