import { secondsPerBeat, validateTempo, type RhythmValidationIssue } from './rhythm';

export const RHYTHM_EXPLORER_BEATS = 4;
export const RHYTHM_MAX_TRACKS = 6;
export const RHYTHM_TRACK_TAP_KEYS = ['f', 'j', 'k', 'l', 'g', 'h'] as const;

export const RHYTHM_GRIDS = [
	{ id: 'beat', divisions: 4, labelKey: 'rhythm_grid_beat' },
	{ id: 'eighth', divisions: 8, labelKey: 'rhythm_grid_eighth' },
	{ id: 'sixteenth', divisions: 16, labelKey: 'rhythm_grid_sixteenth' },
	{ id: 'triplet', divisions: 12, labelKey: 'rhythm_grid_triplet' }
] as const;

export type RhythmGridId = (typeof RHYTHM_GRIDS)[number]['id'];

export const RHYTHM_TIMBRES = [
	{ id: 'wood', labelKey: 'rhythm_timbre_wood' },
	{ id: 'bell', labelKey: 'rhythm_timbre_bell' },
	{ id: 'kick', labelKey: 'rhythm_timbre_kick' },
	{ id: 'snare', labelKey: 'rhythm_timbre_snare' },
	{ id: 'hat', labelKey: 'rhythm_timbre_hat' }
] as const;

export type RhythmTimbreId = (typeof RHYTHM_TIMBRES)[number]['id'];

export type RhythmTrack = {
	id: string;
	timbre: RhythmTimbreId;
	grid: RhythmGridId;
	hits: number[];
	armed: boolean;
};

export type RhythmEvent = {
	trackId: string;
	timbre: RhythmTimbreId;
	beat: number;
	startSeconds: number;
};

const HIT_EPSILON = 1e-6;

export function isRhythmGridId(value: unknown): value is RhythmGridId {
	return typeof value === 'string' && RHYTHM_GRIDS.some((grid) => grid.id === value);
}

export function isRhythmTimbreId(value: unknown): value is RhythmTimbreId {
	return typeof value === 'string' && RHYTHM_TIMBRES.some((timbre) => timbre.id === value);
}

function gridDefinition(gridId: RhythmGridId) {
	return RHYTHM_GRIDS.find((grid) => grid.id === gridId) ?? RHYTHM_GRIDS[1];
}

export function getRhythmGridDivisions(gridId: RhythmGridId): number {
	return gridDefinition(gridId).divisions;
}

export function getRhythmGridStepBeats(
	gridId: RhythmGridId,
	beats: number = RHYTHM_EXPLORER_BEATS
): number {
	return beats / getRhythmGridDivisions(gridId);
}

export function getRhythmGridStepSeconds(
	gridId: RhythmGridId,
	tempoBpm: number,
	beats: number = RHYTHM_EXPLORER_BEATS
): number {
	return getRhythmGridStepBeats(gridId, beats) * secondsPerBeat(tempoBpm);
}

export function getRhythmGridPositions(
	gridId: RhythmGridId,
	beats: number = RHYTHM_EXPLORER_BEATS
): number[] {
	const step = getRhythmGridStepBeats(gridId, beats);
	const count = getRhythmGridDivisions(gridId);
	return Array.from({ length: count }, (_, index) => index * step);
}

export function snapRhythmBeatToGrid(
	positionBeats: number,
	gridId: RhythmGridId,
	beats: number = RHYTHM_EXPLORER_BEATS
): number {
	const step = getRhythmGridStepBeats(gridId, beats);
	const max = Math.max(0, beats - step);
	const position = Number.isFinite(positionBeats) ? positionBeats : 0;
	const clamped = Math.min(max, Math.max(0, position));
	return Math.round(clamped / step) * step;
}

export function isRhythmBeatOnGrid(
	beat: number,
	gridId: RhythmGridId,
	beats: number = RHYTHM_EXPLORER_BEATS
): boolean {
	if (!Number.isFinite(beat) || beat < 0 || beat >= beats) return false;
	const step = getRhythmGridStepBeats(gridId, beats);
	const ratio = beat / step;
	return Math.abs(ratio - Math.round(ratio)) < HIT_EPSILON;
}

export function getRhythmHitToleranceBeats(
	gridId: RhythmGridId,
	beats: number = RHYTHM_EXPLORER_BEATS
): number {
	return getRhythmGridStepBeats(gridId, beats) / 2;
}

export function getRhythmHitToleranceSeconds(
	gridId: RhythmGridId,
	tempoBpm: number,
	beats: number = RHYTHM_EXPLORER_BEATS
): number {
	return getRhythmHitToleranceBeats(gridId, beats) * secondsPerBeat(tempoBpm);
}

export function isRhythmHitWithinTolerance(
	actualSeconds: number,
	targetSeconds: number,
	toleranceSeconds: number
): boolean {
	return Math.abs(actualSeconds - targetSeconds) <= toleranceSeconds + 1e-9;
}

export function findNearestRhythmHit(
	beat: number,
	hits: readonly number[],
	toleranceBeats: number,
	beats: number = RHYTHM_EXPLORER_BEATS
): number | null {
	let best: number | null = null;
	let bestDistance = toleranceBeats + 1e-9;
	for (const hit of hits) {
		const direct = Math.abs(beat - hit);
		const distance = Math.min(direct, beats - direct);
		if (distance <= bestDistance) {
			best = hit;
			bestDistance = distance;
		}
	}
	return best;
}

function issue(code: string, message: string, path?: string): RhythmValidationIssue {
	return { code, message, ...(path ? { path } : {}) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateRhythmTrack(
	track: RhythmTrack,
	options: { path?: string; beats?: number } = {}
): RhythmValidationIssue[] {
	const beats = options.beats ?? RHYTHM_EXPLORER_BEATS;
	const path = options.path;
	const issues: RhythmValidationIssue[] = [];
	if (!isRecord(track)) {
		return [issue('invalid-rhythm-track', 'Rhythm track must be an object', path)];
	}
	if (typeof track.id !== 'string' || track.id.trim().length === 0) {
		issues.push(issue('invalid-track-id', 'Rhythm track id must be a non-empty string', path));
	}
	if (!isRhythmTimbreId(track.timbre)) {
		issues.push(issue('invalid-timbre', `Unknown rhythm timbre: ${String(track.timbre)}`, path));
	}
	if (!isRhythmGridId(track.grid)) {
		issues.push(issue('invalid-grid', `Unknown rhythm grid: ${String(track.grid)}`, path));
	}
	if (typeof track.armed !== 'boolean') {
		issues.push(issue('invalid-armed', 'Rhythm track armed flag must be a boolean', path));
	}
	if (!Array.isArray(track.hits)) {
		issues.push(issue('invalid-hits', 'Rhythm track hits must be an array', path));
		return issues;
	}
	const seen: number[] = [];
	for (const [index, hit] of track.hits.entries()) {
		const hitPath = path ? `${path}.hits[${index}]` : `hits[${index}]`;
		if (typeof hit !== 'number' || !Number.isFinite(hit)) {
			issues.push(issue('invalid-hit', 'Rhythm hit must be a finite number', hitPath));
			continue;
		}
		if (hit < 0 || hit >= beats) {
			issues.push(
				issue('hit-out-of-range', `Rhythm hit ${hit} is outside 0–${beats} beats`, hitPath)
			);
			continue;
		}
		if (isRhythmGridId(track.grid) && !isRhythmBeatOnGrid(hit, track.grid, beats)) {
			issues.push(
				issue(
					'hit-off-grid',
					`Rhythm hit ${hit} is not aligned with the ${track.grid} grid`,
					hitPath
				)
			);
		}
		if (seen.some((existing) => Math.abs(existing - hit) < HIT_EPSILON)) {
			issues.push(issue('duplicate-hit', `Duplicate rhythm hit at ${hit} beats`, hitPath));
		} else {
			seen.push(hit);
		}
	}
	return issues;
}

export function isValidRhythmTrack(track: RhythmTrack): boolean {
	return validateRhythmTrack(track).length === 0;
}

export function validateRhythmExplorer(
	input: { tracks: readonly RhythmTrack[]; tempo?: number; beats?: number },
	path?: string
): RhythmValidationIssue[] {
	if (!isRecord(input)) {
		return [issue('invalid-rhythm-explorer', 'Rhythm explorer must be an object', path)];
	}
	const issues: RhythmValidationIssue[] = [];
	const beats = input.beats ?? RHYTHM_EXPLORER_BEATS;
	if (!Number.isInteger(beats) || beats < 1 || beats > 16) {
		issues.push(
			issue('invalid-beats', 'Rhythm explorer measure must have between 1 and 16 beats', path)
		);
	}
	if (input.tempo !== undefined) {
		issues.push(...validateTempo(input.tempo, path ? `${path}.tempo` : 'tempo'));
	}
	const tracksCandidate: unknown = input.tracks;
	if (!Array.isArray(tracksCandidate)) {
		issues.push(issue('invalid-rhythm-tracks', 'Rhythm tracks must be an array', path));
		return issues;
	}
	const tracks = tracksCandidate as readonly RhythmTrack[];
	if (tracks.length === 0) {
		issues.push(issue('empty-rhythm-tracks', 'Rhythm explorer needs at least one track', path));
	}
	if (tracks.length > RHYTHM_MAX_TRACKS) {
		issues.push(
			issue(
				'too-many-rhythm-tracks',
				`Rhythm explorer allows at most ${RHYTHM_MAX_TRACKS} tracks`,
				path
			)
		);
	}
	const ids = new Set<string>();
	tracks.forEach((track, index) => {
		const trackPath = path ? `${path}.tracks[${index}]` : `tracks[${index}]`;
		const candidate: unknown = track;
		if (isRecord(candidate) && typeof candidate.id === 'string') {
			if (ids.has(candidate.id)) {
				issues.push(
					issue('duplicate-track-id', `Duplicate rhythm track id: ${candidate.id}`, trackPath)
				);
			} else {
				ids.add(candidate.id);
			}
		}
		issues.push(...validateRhythmTrack(track, { path: trackPath, beats }));
	});
	return issues;
}

export function isValidRhythmExplorer(input: {
	tracks: readonly RhythmTrack[];
	tempo?: number;
	beats?: number;
}): boolean {
	return validateRhythmExplorer(input).length === 0;
}

export function createRhythmTrack(
	input: Partial<RhythmTrack> & { timbre: RhythmTimbreId },
	beats: number = RHYTHM_EXPLORER_BEATS
): RhythmTrack {
	const hits = Array.isArray(input.hits)
		? [
				...new Set(input.hits.filter((hit) => Number.isFinite(hit) && hit >= 0 && hit < beats))
			].sort((a, b) => a - b)
		: [];
	return {
		id: input.id ?? 'track-1',
		timbre: input.timbre,
		grid: input.grid ?? 'eighth',
		hits,
		armed: input.armed ?? true
	};
}

export function addRhythmHit(
	track: RhythmTrack,
	positionBeats: number,
	beats: number = RHYTHM_EXPLORER_BEATS
): RhythmTrack {
	if (!Number.isFinite(positionBeats) || positionBeats < 0 || positionBeats >= beats) return track;
	const snapped = snapRhythmBeatToGrid(positionBeats, track.grid, beats);
	if (track.hits.some((hit) => Math.abs(hit - snapped) < HIT_EPSILON)) return track;
	return {
		...track,
		hits: [...track.hits, snapped].sort((a, b) => a - b)
	};
}

export function removeRhythmHit(track: RhythmTrack, positionBeats: number): RhythmTrack {
	const remaining = track.hits.filter((hit) => Math.abs(hit - positionBeats) >= HIT_EPSILON);
	if (remaining.length === track.hits.length) return track;
	return { ...track, hits: remaining };
}

export function moveRhythmHit(
	track: RhythmTrack,
	fromBeats: number,
	toBeats: number,
	beats: number = RHYTHM_EXPLORER_BEATS
): RhythmTrack {
	const index = track.hits.findIndex((hit) => Math.abs(hit - fromBeats) < HIT_EPSILON);
	if (index < 0) return track;
	const snapped = snapRhythmBeatToGrid(toBeats, track.grid, beats);
	if (Math.abs(snapped - fromBeats) < HIT_EPSILON) return track;
	const occupied = track.hits.some(
		(hit, hitIndex) => hitIndex !== index && Math.abs(hit - snapped) < HIT_EPSILON
	);
	if (occupied) return track;
	const hits = track.hits.map((hit, hitIndex) => (hitIndex === index ? snapped : hit));
	hits.sort((a, b) => a - b);
	return { ...track, hits };
}

export function setRhythmTrackGrid(
	track: RhythmTrack,
	grid: RhythmGridId,
	beats: number = RHYTHM_EXPLORER_BEATS
): RhythmTrack {
	if (!isRhythmGridId(grid) || track.grid === grid) return track;
	const snapped: number[] = [];
	for (const hit of track.hits) {
		const next = snapRhythmBeatToGrid(hit, grid, beats);
		if (!snapped.some((existing) => Math.abs(existing - next) < HIT_EPSILON)) snapped.push(next);
	}
	snapped.sort((a, b) => a - b);
	return { ...track, grid, hits: snapped };
}

function nextTrackId(tracks: readonly RhythmTrack[]): string {
	const highest = tracks.reduce((max, track) => {
		const match = /^track-(\d+)$/.exec(track.id);
		return Math.max(max, match ? Number(match[1]) : 0);
	}, 0);
	let next = highest + 1;
	let candidate = `track-${next}`;
	while (tracks.some((track) => track.id === candidate)) {
		next += 1;
		candidate = `track-${next}`;
	}
	return candidate;
}

export function addRhythmTrack(
	tracks: readonly RhythmTrack[],
	options: Partial<RhythmTrack> = {}
): RhythmTrack[] {
	if (tracks.length >= RHYTHM_MAX_TRACKS) return [...tracks];
	const idTaken = options.id !== undefined && tracks.some((track) => track.id === options.id);
	const id = options.id !== undefined && !idTaken ? options.id : nextTrackId(tracks);
	const timbre = options.timbre ?? RHYTHM_TIMBRES[tracks.length % RHYTHM_TIMBRES.length].id;
	return [
		...tracks,
		{
			id,
			timbre,
			grid: options.grid ?? 'eighth',
			hits: options.hits ? [...options.hits] : [],
			armed: options.armed ?? true
		}
	];
}

export function removeRhythmTrack(tracks: readonly RhythmTrack[], trackId: string): RhythmTrack[] {
	if (tracks.length <= 1) return [...tracks];
	if (!tracks.some((track) => track.id === trackId)) return [...tracks];
	return tracks.filter((track) => track.id !== trackId);
}

export function createDefaultRhythmTracks(): RhythmTrack[] {
	return [
		{
			id: 'track-1',
			timbre: 'wood',
			grid: 'eighth',
			hits: [0, 1, 2, 3],
			armed: true
		},
		{
			id: 'track-2',
			timbre: 'kick',
			grid: 'beat',
			hits: [0, 2],
			armed: true
		},
		{
			id: 'track-3',
			timbre: 'snare',
			grid: 'triplet',
			hits: [0, RHYTHM_EXPLORER_BEATS / 3, (RHYTHM_EXPLORER_BEATS * 2) / 3],
			armed: true
		}
	];
}

export function createPolyrhythm32Tracks(): RhythmTrack[] {
	return [
		{
			id: 'track-1',
			timbre: 'kick',
			grid: 'beat',
			hits: [0, RHYTHM_EXPLORER_BEATS / 2],
			armed: true
		},
		{
			id: 'track-2',
			timbre: 'hat',
			grid: 'triplet',
			hits: [0, RHYTHM_EXPLORER_BEATS / 3, (RHYTHM_EXPLORER_BEATS * 2) / 3],
			armed: true
		}
	];
}

export function buildRhythmEventTimeline(
	tracks: readonly RhythmTrack[],
	tempoBpm: number,
	beats: number = RHYTHM_EXPLORER_BEATS
): RhythmEvent[] {
	const beatSeconds = secondsPerBeat(tempoBpm);
	return tracks
		.flatMap((track, trackIndex) =>
			[...track.hits]
				.filter((beat) => Number.isFinite(beat) && beat >= 0 && beat < beats)
				.map((beat, hitIndex) => ({
					trackId: track.id,
					timbre: track.timbre,
					beat,
					startSeconds: beat * beatSeconds,
					trackIndex,
					hitIndex
				}))
		)
		.sort(
			(a, b) =>
				a.startSeconds - b.startSeconds ||
				a.beat - b.beat ||
				a.trackIndex - b.trackIndex ||
				a.hitIndex - b.hitIndex
		)
		.map(({ trackId, timbre, beat, startSeconds }) => ({
			trackId,
			timbre,
			beat,
			startSeconds
		}));
}
