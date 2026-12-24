import { describe, expect, it } from 'vitest';
import {
	RHYTHM_EXPLORER_BEATS,
	RHYTHM_MAX_TRACKS,
	addRhythmHit,
	addRhythmTrack,
	buildRhythmEventTimeline,
	createDefaultRhythmTracks,
	createPolyrhythm32Tracks,
	findNearestRhythmHit,
	getRhythmGridDivisions,
	getRhythmGridStepBeats,
	getRhythmGridStepSeconds,
	getRhythmHitToleranceBeats,
	getRhythmHitToleranceSeconds,
	isRhythmBeatOnGrid,
	isValidRhythmExplorer,
	isValidRhythmTrack,
	moveRhythmHit,
	removeRhythmHit,
	removeRhythmTrack,
	setRhythmTrackGrid,
	snapRhythmBeatToGrid,
	validateRhythmExplorer,
	validateRhythmTrack,
	type RhythmTrack
} from './index';

const LANE: RhythmTrack = {
	id: 'track-1',
	timbre: 'wood',
	grid: 'eighth',
	hits: [0, 0.5, 1],
	armed: true
};

describe('rhythm explorer grid and timing math', () => {
	it('exposes the four grid divisions and step durations', () => {
		expect(getRhythmGridDivisions('beat')).toBe(4);
		expect(getRhythmGridDivisions('eighth')).toBe(8);
		expect(getRhythmGridDivisions('sixteenth')).toBe(16);
		expect(getRhythmGridDivisions('triplet')).toBe(12);
		expect(getRhythmGridStepBeats('beat')).toBe(1);
		expect(getRhythmGridStepBeats('eighth')).toBe(0.5);
		expect(getRhythmGridStepBeats('sixteenth')).toBe(0.25);
		expect(getRhythmGridStepBeats('triplet')).toBeCloseTo(1 / 3, 10);
	});

	it('converts grid steps to seconds at a given tempo', () => {
		expect(getRhythmGridStepSeconds('eighth', 60)).toBe(0.5);
		expect(getRhythmGridStepSeconds('eighth', 120)).toBe(0.25);
		expect(getRhythmGridStepSeconds('triplet', 60)).toBeCloseTo(1 / 3, 10);
		expect(RHYTHM_EXPLORER_BEATS).toBe(4);
	});

	it('snaps a beat position to the lane grid within the four-beat measure', () => {
		expect(snapRhythmBeatToGrid(0.6, 'eighth')).toBe(0.5);
		expect(snapRhythmBeatToGrid(0.8, 'eighth')).toBe(1);
		expect(snapRhythmBeatToGrid(1.2, 'triplet')).toBeCloseTo(4 / 3, 10);
		expect(snapRhythmBeatToGrid(-1, 'eighth')).toBe(0);
		expect(snapRhythmBeatToGrid(9, 'eighth')).toBe(3.5);
		expect(isRhythmBeatOnGrid(1.5, 'eighth')).toBe(true);
		expect(isRhythmBeatOnGrid(1.2, 'eighth')).toBe(false);
		expect(isRhythmBeatOnGrid(4, 'eighth')).toBe(false);
	});

	it('derives half-step hit tolerance in beats and seconds', () => {
		expect(getRhythmHitToleranceBeats('eighth')).toBe(0.25);
		expect(getRhythmHitToleranceSeconds('eighth', 60)).toBe(0.25);
		expect(getRhythmHitToleranceSeconds('eighth', 120)).toBe(0.125);
		expect(findNearestRhythmHit(0.1, [0, 1, 2], 0.25)).toBe(0);
		expect(findNearestRhythmHit(0.4, [0, 1, 2], 0.25)).toBeNull();
		// Circular distance around the end of the measure.
		expect(findNearestRhythmHit(3.9, [0], 0.2, 4)).toBe(0);
	});
});

describe('rhythm explorer lane validation', () => {
	it('accepts a valid lane and explorer configuration', () => {
		expect(validateRhythmTrack(LANE)).toEqual([]);
		expect(isValidRhythmTrack(LANE)).toBe(true);
		expect(validateRhythmExplorer({ tracks: createDefaultRhythmTracks(), tempo: 96 })).toEqual([]);
		expect(isValidRhythmExplorer({ tracks: createPolyrhythm32Tracks(), tempo: 120 })).toBe(true);
	});

	it('rejects invalid grid, timbre, hits and duplicates on a lane', () => {
		const codes = (track: RhythmTrack) => validateRhythmTrack(track).map((issue) => issue.code);
		expect(codes({ ...LANE, id: ' ' })).toContain('invalid-track-id');
		expect(codes({ ...LANE, timbre: 'triangle' as never })).toContain('invalid-timbre');
		expect(codes({ ...LANE, grid: 'thirtysecond' as never })).toContain('invalid-grid');
		expect(codes({ ...LANE, hits: [0, 0] })).toContain('duplicate-hit');
		expect(codes({ ...LANE, hits: [0, 4] })).toContain('hit-out-of-range');
		expect(codes({ ...LANE, hits: [0, 0.3] })).toContain('hit-off-grid');
		expect(codes({ ...LANE, hits: [Number.NaN] })).toContain('invalid-hit');
		expect(codes({ ...LANE, armed: 'yes' as never })).toContain('invalid-armed');
	});

	it('limits the explorer to six lanes with unique ids', () => {
		let tracks = createDefaultRhythmTracks();
		for (let index = tracks.length; index < RHYTHM_MAX_TRACKS; index += 1) {
			tracks = addRhythmTrack(tracks);
			expect(tracks).toHaveLength(index + 1);
		}
		const full = Array.from({ length: RHYTHM_MAX_TRACKS }, (_, index) => ({
			...LANE,
			id: `track-${index + 1}`
		}));
		expect(addRhythmTrack(full)).toHaveLength(RHYTHM_MAX_TRACKS);
		const codes = validateRhythmExplorer({ tracks: full, tempo: 96 }).map((issue) => issue.code);
		expect(codes).not.toContain('too-many-rhythm-tracks');
		const tooMany = validateRhythmExplorer({
			tracks: [...full, { ...LANE, id: 'track-7' }],
			tempo: 96
		});
		expect(tooMany.map((issue) => issue.code)).toContain('too-many-rhythm-tracks');
		expect(
			validateRhythmExplorer({
				tracks: [LANE, { ...LANE }],
				tempo: 96
			}).map((issue) => issue.code)
		).toContain('duplicate-track-id');
		expect(validateRhythmExplorer({ tracks: [], tempo: 96 }).map((issue) => issue.code)).toContain(
			'empty-rhythm-tracks'
		);
		expect(
			validateRhythmExplorer({ tracks: [LANE], tempo: 0 }).map((issue) => issue.code)
		).toContain('invalid-tempo');
	});
});

describe('rhythm explorer editing and polyrhythm timing', () => {
	it('edits hits snapped to the lane grid without duplicating them', () => {
		const empty: RhythmTrack = { ...LANE, hits: [] };
		const added = addRhythmHit(empty, 0.6);
		expect(added.hits).toEqual([0.5]);
		expect(addRhythmHit(added, 0.55)).toBe(added);
		expect(addRhythmHit(empty, 4)).toBe(empty);
		expect(removeRhythmHit(added, 0.5).hits).toEqual([]);
	});

	it('moves hits on grid and refuses to stack two hits', () => {
		const two: RhythmTrack = { ...LANE, hits: [0, 1] };
		const moved = moveRhythmHit(two, 0, 1.6);
		expect(moved.hits).toEqual([1, 1.5]);
		expect(moveRhythmHit(two, 0, 1.1)).toBe(two);
		expect(moveRhythmHit(two, 2, 3)).toBe(two);
	});

	it('re-snaps hits when changing the lane grid', () => {
		const triplet: RhythmTrack = {
			...LANE,
			grid: 'triplet',
			hits: [0, 4 / 3, 8 / 3]
		};
		const onBeat = setRhythmTrackGrid(triplet, 'beat');
		expect(onBeat.grid).toBe('beat');
		expect(onBeat.hits).toEqual([0, 1, 3]);
		expect(validateRhythmTrack(onBeat)).toEqual([]);
	});

	it('keeps at least one lane and adds unique tracks up to six', () => {
		const first = addRhythmTrack([], { id: 'track-1' });
		expect(first).toHaveLength(1);
		expect(removeRhythmTrack(first, 'track-1')).toHaveLength(1);
		const added = addRhythmTrack(first);
		expect(added.map((track) => track.id)).toEqual(['track-1', 'track-2']);
	});

	it('builds the 3:2 polyrhythm as two editable lanes and orders layered events by time', () => {
		const tracks = createPolyrhythm32Tracks();
		expect(tracks).toHaveLength(2);
		expect(tracks[0].hits).toEqual([0, 2]);
		expect(tracks[1].hits).toHaveLength(3);
		expect(tracks[1].hits[1]).toBeCloseTo(4 / 3, 10);
		expect(tracks[1].hits[2]).toBeCloseTo(8 / 3, 10);
		expect(validateRhythmExplorer({ tracks, tempo: 60 })).toEqual([]);

		const timeline = buildRhythmEventTimeline(tracks, 60);
		expect(timeline).toHaveLength(5);
		expect(timeline.map((event) => event.startSeconds)).toEqual([0, 0, 4 / 3, 2, 8 / 3]);
		expect(timeline.map((event) => event.trackId)).toEqual([
			'track-1',
			'track-2',
			'track-2',
			'track-1',
			'track-2'
		]);
	});
});
