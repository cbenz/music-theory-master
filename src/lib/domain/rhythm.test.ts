import { describe, expect, it } from 'vitest';
import {
	RHYTHM_NOTE_VALUES,
	buildRhythmTimeline,
	getMeasureCapacityBeats,
	getRhythmPatternDurationSeconds,
	isValidMeasure,
	isValidRhythmValue,
	rhythmValueBeats,
	rhythmValueId,
	rhythmValueMessageKey,
	rhythmValueNotation,
	rhythmValueSeconds,
	secondsPerBeat,
	sumRhythmBeats,
	validateMeasure,
	validateRhythmPattern,
	validateRhythmValue,
	validateTempo,
	validateTimeSignature,
	type RhythmValueSpec,
	type TimeSignature
} from './index';

const QUARTER: RhythmValueSpec = { value: 'quarter' };
const HALF: RhythmValueSpec = { value: 'half' };
const EIGHTH: RhythmValueSpec = { value: 'eighth' };
const DOTTED_HALF: RhythmValueSpec = { value: 'half', dots: 1 };
const DOTTED_QUARTER: RhythmValueSpec = { value: 'quarter', dots: 1 };
const TRIPLET_EIGHTH: RhythmValueSpec = { value: 'eighth', triplet: true };

describe('rhythm value durations', () => {
	it('expresses base values in quarter-note beats', () => {
		expect(RHYTHM_NOTE_VALUES).toEqual(['whole', 'half', 'quarter', 'eighth', 'sixteenth']);
		expect(rhythmValueBeats({ value: 'whole' })).toBe(4);
		expect(rhythmValueBeats(HALF)).toBe(2);
		expect(rhythmValueBeats(QUARTER)).toBe(1);
		expect(rhythmValueBeats(EIGHTH)).toBe(0.5);
		expect(rhythmValueBeats({ value: 'sixteenth' })).toBe(0.25);
	});

	it('applies dots and triplets to the base duration', () => {
		expect(rhythmValueBeats(DOTTED_HALF)).toBe(3);
		expect(rhythmValueBeats(DOTTED_QUARTER)).toBe(1.5);
		expect(rhythmValueBeats(TRIPLET_EIGHTH)).toBeCloseTo(1 / 3, 10);
		expect(rhythmValueBeats({ value: 'quarter', triplet: true })).toBeCloseTo(2 / 3, 10);
	});

	it('converts beats to seconds with 60 BPM meaning one beat per second', () => {
		expect(secondsPerBeat(60)).toBe(1);
		expect(secondsPerBeat(120)).toBe(0.5);
		expect(rhythmValueSeconds(QUARTER, 60)).toBe(1);
		expect(rhythmValueSeconds(HALF, 120)).toBe(1);
		expect(rhythmValueSeconds(EIGHTH, 60)).toBe(0.5);
		expect(rhythmValueSeconds(DOTTED_QUARTER, 60)).toBe(1.5);
	});

	it('gives stable ids, message keys and notation symbols', () => {
		expect(rhythmValueId(QUARTER)).toBe('quarter');
		expect(rhythmValueId(DOTTED_HALF)).toBe('dotted-half');
		expect(rhythmValueId(TRIPLET_EIGHTH)).toBe('triplet-eighth');
		expect(rhythmValueMessageKey(QUARTER)).toBe('rhythm_value_quarter');
		expect(rhythmValueMessageKey(DOTTED_HALF)).toBe('rhythm_value_dotted_half');
		expect(rhythmValueMessageKey(TRIPLET_EIGHTH)).toBe('rhythm_value_triplet_eighth');
		expect(rhythmValueNotation(QUARTER)).toBe('♩');
		expect(rhythmValueNotation(EIGHTH)).toBe('♪');
		expect(rhythmValueNotation(DOTTED_HALF)).toContain('·');
		expect(rhythmValueNotation(TRIPLET_EIGHTH)).toContain('3');
	});
});

describe('rhythm value and tempo validation', () => {
	it('accepts valid base, dotted and triplet values', () => {
		const validSpecs: RhythmValueSpec[] = [
			QUARTER,
			DOTTED_HALF,
			DOTTED_QUARTER,
			TRIPLET_EIGHTH,
			{ value: 'sixteenth' }
		];
		for (const spec of validSpecs) {
			expect(validateRhythmValue(spec)).toEqual([]);
			expect(isValidRhythmValue(spec)).toBe(true);
		}
	});

	it('rejects unknown values, invalid dots and conflicting modifiers', () => {
		expect(validateRhythmValue({ value: 'breve' as never }).map((issue) => issue.code)).toContain(
			'unknown-rhythm-value'
		);
		expect(
			validateRhythmValue({ value: 'quarter', dots: 2 as never }).map((issue) => issue.code)
		).toContain('invalid-dots');
		expect(
			validateRhythmValue({ value: 'quarter', dots: 1, triplet: true }).map((issue) => issue.code)
		).toContain('conflicting-rhythm-modifiers');
		expect(isValidRhythmValue({ value: 'quarter', dots: 1, triplet: true })).toBe(false);
	});

	it('validates tempo bounds', () => {
		expect(validateTempo(60)).toEqual([]);
		expect(validateTempo(40)).toEqual([]);
		expect(validateTempo(200)).toEqual([]);
		expect(validateTempo(0).map((issue) => issue.code)).toContain('invalid-tempo');
		expect(validateTempo(Number.NaN).map((issue) => issue.code)).toContain('invalid-tempo');
		expect(validateTempo(1000).map((issue) => issue.code)).toContain('invalid-tempo');
	});
});

describe('measure and pattern validation', () => {
	it('computes time-signature capacity and validates signatures', () => {
		expect(getMeasureCapacityBeats({ beats: 4, beatUnit: 4 })).toBe(4);
		expect(getMeasureCapacityBeats({ beats: 3, beatUnit: 4 })).toBe(3);
		expect(getMeasureCapacityBeats({ beats: 6, beatUnit: 8 })).toBe(3);
		expect(validateTimeSignature({ beats: 3, beatUnit: 4 })).toEqual([]);
		expect(validateTimeSignature({ beats: 0, beatUnit: 4 }).map((issue) => issue.code)).toContain(
			'invalid-time-signature'
		);
		expect(
			validateTimeSignature({ beats: 4, beatUnit: 5 as never }).map((issue) => issue.code)
		).toContain('invalid-time-signature');
	});

	it('accepts measures exactly filled by valid values', () => {
		const fourFour: TimeSignature = { beats: 4, beatUnit: 4 };
		const threeFour: TimeSignature = { beats: 3, beatUnit: 4 };
		expect(validateMeasure({ timeSignature: fourFour, values: [QUARTER, QUARTER, HALF] })).toEqual(
			[]
		);
		expect(
			validateMeasure({ timeSignature: threeFour, values: [QUARTER, QUARTER, QUARTER] })
		).toEqual([]);
		expect(validateMeasure({ timeSignature: threeFour, values: [DOTTED_HALF] })).toEqual([]);
		expect(isValidMeasure({ timeSignature: fourFour, values: [HALF, HALF] })).toBe(true);
	});

	it('rejects underfull, overfull, empty and invalid measures', () => {
		const fourFour: TimeSignature = { beats: 4, beatUnit: 4 };
		expect(
			validateMeasure({ timeSignature: fourFour, values: [QUARTER, QUARTER] }).map(
				(issue) => issue.code
			)
		).toContain('measure-underfull');
		expect(
			validateMeasure({ timeSignature: fourFour, values: [HALF, HALF, QUARTER] }).map(
				(issue) => issue.code
			)
		).toContain('measure-overfull');
		expect(
			validateMeasure({ timeSignature: fourFour, values: [] }).map((issue) => issue.code)
		).toContain('empty-measure');
		expect(
			validateMeasure({
				timeSignature: fourFour,
				values: [QUARTER, { value: 'unknown' as never }]
			}).map((issue) => issue.code)
		).toContain('unknown-rhythm-value');
		expect(isValidMeasure({ timeSignature: fourFour, values: [QUARTER] })).toBe(false);
	});

	it('validates rhythmic patterns independently from a measure', () => {
		expect(validateRhythmPattern([QUARTER, DOTTED_QUARTER, TRIPLET_EIGHTH])).toEqual([]);
		expect(validateRhythmPattern([]).map((issue) => issue.code)).toContain('empty-rhythm-pattern');
		expect(
			validateRhythmPattern([QUARTER, { value: 'quarter', dots: 1, triplet: true }]).map(
				(issue) => issue.code
			)
		).toContain('conflicting-rhythm-modifiers');
		expect(sumRhythmBeats([QUARTER, QUARTER, HALF])).toBe(4);
	});
});

describe('rhythm timeline', () => {
	it('builds sequential segments with start and duration in seconds', () => {
		const timeline = buildRhythmTimeline([HALF, QUARTER, EIGHTH, EIGHTH], 60);
		expect(timeline).toHaveLength(4);
		expect(timeline[0]).toMatchObject({ index: 0, startBeats: 0, durationBeats: 2 });
		expect(timeline[0].startSeconds).toBe(0);
		expect(timeline[0].durationSeconds).toBe(2);
		expect(timeline[1]).toMatchObject({ index: 1, startBeats: 2, durationBeats: 1 });
		expect(timeline[1].startSeconds).toBe(2);
		expect(timeline[2]).toMatchObject({ index: 2, startBeats: 3, durationBeats: 0.5 });
		expect(timeline[2].startSeconds).toBe(3);
		expect(timeline[2].durationSeconds).toBe(0.5);
		expect(timeline[3].startSeconds).toBe(3.5);
		expect(getRhythmPatternDurationSeconds([QUARTER, QUARTER, QUARTER, QUARTER], 60)).toBe(4);
		expect(getRhythmPatternDurationSeconds([QUARTER, QUARTER, QUARTER, QUARTER], 120)).toBe(2);
	});

	it('rejects an invalid tempo when building a timeline', () => {
		expect(() => buildRhythmTimeline([QUARTER], 0)).toThrow();
	});
});
