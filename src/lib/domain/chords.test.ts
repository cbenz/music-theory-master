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
