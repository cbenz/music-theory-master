export const RHYTHM_NOTE_VALUES = ['whole', 'half', 'quarter', 'eighth', 'sixteenth'] as const;
export type RhythmNoteValue = (typeof RHYTHM_NOTE_VALUES)[number];

export const RHYTHM_BASE_BEATS: Record<RhythmNoteValue, number> = {
	whole: 4,
	half: 2,
	quarter: 1,
	eighth: 0.5,
	sixteenth: 0.25
};

export type RhythmValueSpec = {
	value: RhythmNoteValue;
	dots?: 0 | 1;
	triplet?: boolean;
};

const BEAT_EPSILON = 1e-9;

export const RHYTHM_TEMPO_MIN = 20;
export const RHYTHM_TEMPO_MAX = 400;

export const TIME_SIGNATURE_BEAT_UNITS = [1, 2, 4, 8, 16] as const;
export type TimeSignatureBeatUnit = (typeof TIME_SIGNATURE_BEAT_UNITS)[number];

export type TimeSignature = {
	beats: number;
	beatUnit: TimeSignatureBeatUnit;
};

export type RhythmValidationIssue = {
	code: string;
	message: string;
	path?: string;
};

export const RHYTHM_VALUE_LIBRARY: readonly RhythmValueSpec[] = [
	{ value: 'whole' },
	{ value: 'half', dots: 1 },
	{ value: 'half' },
	{ value: 'quarter', dots: 1 },
	{ value: 'quarter' },
	{ value: 'eighth', dots: 1 },
	{ value: 'eighth' },
	{ value: 'eighth', triplet: true },
	{ value: 'sixteenth' }
];

function isRhythmNoteValue(value: unknown): value is RhythmNoteValue {
	return typeof value === 'string' && (RHYTHM_NOTE_VALUES as readonly string[]).includes(value);
}

export function isValidRhythmValue(value: unknown): value is RhythmValueSpec {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
	return validateRhythmValue(value as RhythmValueSpec).length === 0;
}

export function rhythmValueBeats(spec: RhythmValueSpec): number {
	const base = RHYTHM_BASE_BEATS[spec.value] ?? 0;
	let beats = base;
	if (spec.dots === 1) beats *= 1.5;
	if (spec.triplet === true) beats *= 2 / 3;
	return beats;
}

export function secondsPerBeat(tempoBpm: number): number {
	if (!Number.isFinite(tempoBpm) || tempoBpm <= 0) {
		throw new RangeError(`Invalid tempo: ${String(tempoBpm)}`);
	}
	return 60 / tempoBpm;
}

export function rhythmValueSeconds(spec: RhythmValueSpec, tempoBpm: number): number {
	return rhythmValueBeats(spec) * secondsPerBeat(tempoBpm);
}

export function rhythmValueId(spec: RhythmValueSpec): string {
	const parts: string[] = [];
	if (spec.dots === 1) parts.push('dotted');
	if (spec.triplet === true) parts.push('triplet');
	parts.push(spec.value);
	return parts.join('-');
}

export function rhythmValueMessageKey(spec: RhythmValueSpec): string {
	const prefix = spec.triplet === true ? 'triplet' : spec.dots === 1 ? 'dotted' : '';
	return `rhythm_value_${prefix ? `${prefix}_` : ''}${spec.value}`;
}

const NOTATION_BASE: Record<RhythmNoteValue, string> = {
	whole: '𝅝',
	half: '𝅗𝅥',
	quarter: '♩',
	eighth: '♪',
	sixteenth: '𝅘𝅥𝅯'
};

export function rhythmValueNotation(spec: RhythmValueSpec): string {
	const base = NOTATION_BASE[spec.value] ?? '?';
	const dotted = spec.dots === 1 ? '·' : '';
	const triplet = spec.triplet === true ? '3' : '';
	return `${base}${dotted}${triplet}`;
}

export function validateRhythmValue(spec: RhythmValueSpec, path?: string): RhythmValidationIssue[] {
	const issues: RhythmValidationIssue[] = [];
	const candidate = spec as unknown as Record<string, unknown> | null;
	if (!candidate || typeof candidate !== 'object') {
		return [
			{
				code: 'invalid-rhythm-value',
				message: 'Rhythm value must be an object',
				...(path ? { path } : {})
			}
		];
	}
	if (!isRhythmNoteValue(candidate.value)) {
		issues.push({
			code: 'unknown-rhythm-value',
			message: `Unknown rhythm value: ${String(candidate.value)}`,
			...(path ? { path } : {})
		});
	}
	if (
		candidate.dots !== undefined &&
		candidate.dots !== null &&
		candidate.dots !== 0 &&
		candidate.dots !== 1
	) {
		issues.push({
			code: 'invalid-dots',
			message: 'Rhythm dots must be 0 or 1',
			...(path ? { path } : {})
		});
	}
	if (candidate.triplet !== undefined && typeof candidate.triplet !== 'boolean') {
		issues.push({
			code: 'invalid-triplet',
			message: 'Rhythm triplet flag must be a boolean',
			...(path ? { path } : {})
		});
	}
	if (candidate.dots === 1 && candidate.triplet === true) {
		issues.push({
			code: 'conflicting-rhythm-modifiers',
			message: 'A rhythm value cannot be both dotted and a triplet',
			...(path ? { path } : {})
		});
	}
	return issues;
}

export function validateTempo(tempoBpm: number, path?: string): RhythmValidationIssue[] {
	if (
		typeof tempoBpm !== 'number' ||
		!Number.isFinite(tempoBpm) ||
		tempoBpm < RHYTHM_TEMPO_MIN ||
		tempoBpm > RHYTHM_TEMPO_MAX
	) {
		return [
			{
				code: 'invalid-tempo',
				message: `Tempo must be between ${RHYTHM_TEMPO_MIN} and ${RHYTHM_TEMPO_MAX} BPM`,
				...(path ? { path } : {})
			}
		];
	}
	return [];
}

export function validateTimeSignature(
	timeSignature: TimeSignature,
	path?: string
): RhythmValidationIssue[] {
	const candidate = timeSignature as unknown as Record<string, unknown> | null;
	const validBeats =
		!!candidate &&
		typeof candidate.beats === 'number' &&
		Number.isInteger(candidate.beats) &&
		candidate.beats >= 1 &&
		candidate.beats <= 16;
	const validUnit =
		!!candidate &&
		typeof candidate.beatUnit === 'number' &&
		(TIME_SIGNATURE_BEAT_UNITS as readonly number[]).includes(candidate.beatUnit);
	if (!validBeats || !validUnit) {
		return [
			{
				code: 'invalid-time-signature',
				message: 'Time signature has an invalid beat count or beat unit',
				...(path ? { path } : {})
			}
		];
	}
	return [];
}

export function getMeasureCapacityBeats(timeSignature: TimeSignature): number {
	return timeSignature.beats * (4 / timeSignature.beatUnit);
}

export function sumRhythmBeats(values: readonly RhythmValueSpec[]): number {
	return values.reduce((total, spec) => total + rhythmValueBeats(spec), 0);
}

export function validateRhythmPattern(
	values: readonly RhythmValueSpec[],
	options: { path?: string; allowEmpty?: boolean } = {}
): RhythmValidationIssue[] {
	const issues: RhythmValidationIssue[] = [];
	if (!Array.isArray(values)) {
		return [
			{
				code: 'invalid-rhythm-pattern',
				message: 'Rhythm pattern must be an array',
				...(options.path ? { path: options.path } : {})
			}
		];
	}
	const list = values as readonly RhythmValueSpec[];
	if (list.length === 0 && options.allowEmpty !== true) {
		issues.push({
			code: 'empty-rhythm-pattern',
			message: 'Rhythm pattern must contain at least one value',
			...(options.path ? { path: options.path } : {})
		});
	}
	for (const [index, spec] of list.entries()) {
		issues.push(
			...validateRhythmValue(spec, options.path ? `${options.path}[${index}]` : `[${index}]`)
		);
	}
	return issues;
}

export function validateMeasure(input: {
	timeSignature: TimeSignature;
	values: readonly RhythmValueSpec[];
	path?: string;
}): RhythmValidationIssue[] {
	const issues = validateTimeSignature(
		input.timeSignature,
		input.path ? `${input.path}.timeSignature` : 'timeSignature'
	);
	if (issues.length > 0) return issues;
	if (!Array.isArray(input.values) || input.values.length === 0) {
		return [
			{
				code: 'empty-measure',
				message: 'A measure must contain at least one rhythm value',
				...(input.path ? { path: input.path } : {})
			}
		];
	}
	const valueIssues = validateRhythmPattern(input.values, {
		allowEmpty: true,
		...(input.path ? { path: input.path } : {})
	});
	if (valueIssues.length > 0) return valueIssues;
	const capacity = getMeasureCapacityBeats(input.timeSignature);
	const total = sumRhythmBeats(input.values);
	if (total < capacity - BEAT_EPSILON) {
		issues.push({
			code: 'measure-underfull',
			message: `Measure is short by ${capacity - total} beats`,
			...(input.path ? { path: input.path } : {})
		});
	} else if (total > capacity + BEAT_EPSILON) {
		issues.push({
			code: 'measure-overfull',
			message: `Measure exceeds capacity by ${total - capacity} beats`,
			...(input.path ? { path: input.path } : {})
		});
	}
	return issues;
}

export function isValidMeasure(input: {
	timeSignature: TimeSignature;
	values: readonly RhythmValueSpec[];
}): boolean {
	return validateMeasure(input).length === 0;
}

export type RhythmTimelineSegment = {
	index: number;
	value: RhythmValueSpec;
	startBeats: number;
	durationBeats: number;
	startSeconds: number;
	durationSeconds: number;
};

export function buildRhythmTimeline(
	values: readonly RhythmValueSpec[],
	tempoBpm: number
): RhythmTimelineSegment[] {
	const beatSeconds = secondsPerBeat(tempoBpm);
	let cursorBeats = 0;
	return values.map((value, index) => {
		const durationBeats = rhythmValueBeats(value);
		const segment: RhythmTimelineSegment = {
			index,
			value,
			startBeats: cursorBeats,
			durationBeats,
			startSeconds: cursorBeats * beatSeconds,
			durationSeconds: durationBeats * beatSeconds
		};
		cursorBeats += durationBeats;
		return segment;
	});
}

export function getRhythmPatternDurationSeconds(
	values: readonly RhythmValueSpec[],
	tempoBpm: number
): number {
	return buildRhythmTimeline(values, tempoBpm).reduce(
		(total, segment) => total + segment.durationSeconds,
		0
	);
}
