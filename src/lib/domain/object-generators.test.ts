import { describe, expect, it } from 'vitest';
import {
	enumerateGeneratorObjects,
	validateGenerator,
	type GeneratorSpec,
	type MusicalObject
} from './index';

describe('constrained musical object Generators', () => {
	it('narrows note objects with letter, accidental and octave constraints', () => {
		const generator: GeneratorSpec = {
			kind: 'note',
			constraints: { letters: ['C', 'E'], accidentals: [0, 1], octaves: [4] }
		};
		const objects = enumerateGeneratorObjects(generator);
		expect(objects).toHaveLength(4);
		for (const object of objects) {
			expect(object.kind).toBe('note');
			if (object.kind !== 'note') continue;
			expect(['C', 'E']).toContain(object.note.letter);
			expect([0, 1]).toContain(object.note.accidental);
			expect(object.note.octave).toBe(4);
		}
		expect(validateGenerator(generator)).toEqual([]);
	});

	it('narrows interval objects to selected natures and roots', () => {
		const all = enumerateGeneratorObjects({ kind: 'interval' });
		const constrained = enumerateGeneratorObjects({
			kind: 'interval',
			constraints: { roots: ['C4'], natures: ['major-third', 'minor-third'] }
		});
		expect(constrained).toHaveLength(2);
		expect(constrained.length).toBeLessThan(all.length);
		for (const object of constrained) {
			expect(object.kind).toBe('interval');
			if (object.kind !== 'interval') continue;
			expect(['major-third', 'minor-third']).toContain(object.natureId);
			expect(object.root.id).toBe('C4');
		}
		expect(
			constrained.map((object) => (object.kind === 'interval' ? object.second.id : ''))
		).toEqual(['E4', 'Eb4']);
	});

	it('narrows chord objects to selected qualities, roots and inversions', () => {
		const generator: GeneratorSpec = {
			kind: 'chord',
			constraints: { roots: ['C'], types: ['major', 'minor'], inversions: [0, 1] }
		};
		const objects = enumerateGeneratorObjects(generator);
		expect(objects).toHaveLength(4);
		for (const object of objects) {
			expect(object.kind).toBe('chord');
			if (object.kind !== 'chord') continue;
			expect(['major', 'minor']).toContain(object.chord.type);
			expect([0, 1]).toContain(object.chord.inversion);
		}
		expect(validateGenerator(generator)).toEqual([]);
	});

	it('narrows duration objects to selected values, modifiers and tempos', () => {
		const generator: GeneratorSpec = {
			kind: 'duration',
			constraints: { values: ['quarter', 'eighth'], modifiers: ['plain', 'dotted'], tempos: [60] }
		};
		const objects = enumerateGeneratorObjects(generator);
		expect(objects).toHaveLength(4);
		for (const object of objects) {
			expect(object.kind).toBe('duration');
			if (object.kind !== 'duration') continue;
			expect(['quarter', 'eighth']).toContain(object.value.value);
			expect(object.tempoBpm).toBe(60);
		}
		const tied = enumerateGeneratorObjects({
			kind: 'duration',
			constraints: { values: ['quarter'], modifiers: ['plain', 'dotted'], tempos: [60] }
		});
		expect(tied.map((object) => (object.kind === 'duration' ? object.seconds : 0))).toEqual([
			1, 1.5
		]);
	});

	it('narrows frequency objects to a range or note ids', () => {
		const range = enumerateGeneratorObjects({
			kind: 'frequency',
			constraints: { minHz: 220, maxHz: 660, stepHz: 220 }
		});
		expect(range.map((object) => (object.kind === 'frequency' ? object.frequencyHz : 0))).toEqual([
			220, 440, 660
		]);

		const notes = enumerateGeneratorObjects({
			kind: 'frequency',
			constraints: { noteIds: ['A4'] }
		});
		expect(notes).toHaveLength(1);
		expect(notes[0]).toMatchObject({ kind: 'frequency', frequencyHz: 440 });
	});

	it('rejects invalid constraints and empty subsets', () => {
		const invalidSpecs: GeneratorSpec[] = [
			{ kind: 'note', constraints: { letters: [] } },
			{ kind: 'note', constraints: { letters: ['H' as never] } },
			{ kind: 'interval', constraints: { natures: ['strange-third'] } },
			{ kind: 'chord', constraints: { roots: ['H'] } },
			{ kind: 'chord', constraints: { roots: ['C'], types: ['major'], inversions: [3] } },
			{ kind: 'duration', constraints: { tempos: [0] } },
			{ kind: 'frequency', constraints: { minHz: 880, maxHz: 220 } }
		];
		for (const spec of invalidSpecs) {
			expect(validateGenerator(spec).length, JSON.stringify(spec)).toBeGreaterThan(0);
		}
	});

	it('keeps every generated object unique and stable', () => {
		const specs: GeneratorSpec[] = [
			{ kind: 'note' },
			{ kind: 'interval' },
			{ kind: 'chord' },
			{ kind: 'duration' },
			{ kind: 'frequency' }
		];
		for (const spec of specs) {
			const first = enumerateGeneratorObjects(spec);
			const second = enumerateGeneratorObjects(spec);
			const objects: MusicalObject[] = first;
			expect(objects.length).toBeGreaterThan(1);
			expect(new Set(objects.map((object) => object.id)).size).toBe(objects.length);
			expect(JSON.stringify(first)).toBe(JSON.stringify(second));
		}
	});
});
