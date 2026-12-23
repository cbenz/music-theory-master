// Throwaway prototype helpers for the Rhythm & meter UI exploration.
// Everything is in memory; no persistence, no production domain coupling.

export const BEATS = 4;
export const SLOTS = 8;
export const SLOT_BEATS = BEATS / SLOTS;

export type Pattern = boolean[];

export type Segment = {
	id: string;
	start: number;
	length: number;
	startSlot: number;
	endSlot: number;
	index: number;
};

export type TimbreId = 'wood' | 'bell' | 'kick' | 'snare' | 'hat';

export type LaneView = {
	id: string;
	label: string;
	timbre: TimbreId;
	hits: number[];
};

export type Timbre = {
	id: TimbreId;
	label: string;
	textClass: string;
	bgClass: string;
	softBgClass: string;
	strongBgClass: string;
	borderClass: string;
};

export const TIMBRES: readonly Timbre[] = [
	{
		id: 'wood',
		label: 'Bois',
		textClass: 'text-primary',
		bgClass: 'bg-primary',
		softBgClass: 'bg-primary/25',
		strongBgClass: 'bg-primary/45',
		borderClass: 'border-primary'
	},
	{
		id: 'bell',
		label: 'Cloche',
		textClass: 'text-amber-500',
		bgClass: 'bg-amber-500',
		softBgClass: 'bg-amber-500/25',
		strongBgClass: 'bg-amber-500/45',
		borderClass: 'border-amber-500'
	},
	{
		id: 'kick',
		label: 'Grosse caisse',
		textClass: 'text-emerald-600',
		bgClass: 'bg-emerald-600',
		softBgClass: 'bg-emerald-600/25',
		strongBgClass: 'bg-emerald-600/45',
		borderClass: 'border-emerald-600'
	},
	{
		id: 'snare',
		label: 'Caisse claire',
		textClass: 'text-destructive',
		bgClass: 'bg-destructive',
		softBgClass: 'bg-destructive/25',
		strongBgClass: 'bg-destructive/45',
		borderClass: 'border-destructive'
	},
	{
		id: 'hat',
		label: 'Charley',
		textClass: 'text-sky-600',
		bgClass: 'bg-sky-600',
		softBgClass: 'bg-sky-600/25',
		strongBgClass: 'bg-sky-600/45',
		borderClass: 'border-sky-600'
	}
] as const;

export function timbreById(id: TimbreId): Timbre {
	return TIMBRES.find((timbre) => timbre.id === id) ?? TIMBRES[0];
}

export const QUANTIZATIONS = [
	{ id: 'beat', label: 'Temps', divisions: BEATS },
	{ id: 'eighth', label: 'Croches', divisions: SLOTS },
	{ id: 'sixteenth', label: 'Doubles croches', divisions: SLOTS * 2 }
] as const;

export type QuantizationId = (typeof QUANTIZATIONS)[number]['id'];

export function quantizationDivisions(id: QuantizationId): number {
	return QUANTIZATIONS.find((quantization) => quantization.id === id)?.divisions ?? SLOTS;
}

export const PRESETS = {
	regular: [true, false, true, false, true, false, true, false],
	varied: [true, true, false, true, false, true, true, true],
	empty: [false, false, false, false, false, false, false, false]
} as const;

// 3:2 over one 4-beat measure: two pulses on beats 0 and 2, three evenly
// spaced pulses at 0, 4/3 and 8/3 beats. Both layers meet again on beat 4.
export const POLYRHYTHM = {
	two: [0, 2],
	three: [0, BEATS / 3, (BEATS * 2) / 3]
} as const;

export function hitsFromPattern(pattern: Pattern): number[] {
	const hits: number[] = [];
	for (let slot = 0; slot < pattern.length; slot += 1) {
		if (pattern[slot]) hits.push(slot * SLOT_BEATS);
	}
	return hits;
}

export function segmentsFromHits(hits: readonly number[]): Segment[] {
	const sorted = [...new Set(hits)].filter((hit) => hit >= 0 && hit < BEATS).sort((a, b) => a - b);

	return sorted.map((start, index) => {
		const end = index + 1 < sorted.length ? sorted[index + 1] : BEATS;
		return {
			id: `h-${start}`,
			start,
			length: end - start,
			startSlot: Math.round(start / SLOT_BEATS),
			endSlot: Math.round(end / SLOT_BEATS),
			index
		};
	});
}

export function segmentsFromPattern(pattern: Pattern): Segment[] {
	return segmentsFromHits(hitsFromPattern(pattern));
}

export function formatBeats(beats: number): string {
	if (Math.abs(beats - 0.5) < 0.001) return '½ temps';
	if (Math.abs(beats - Math.round(beats)) < 0.001) return `${Math.round(beats)} temps`;
	return `${beats
		.toFixed(2)
		.replace(/\.?0+$/, '')
		.replace('.', ',')} temps`;
}

export function formatSeconds(seconds: number): string {
	return `${seconds.toFixed(2).replace('.', ',')} s`;
}

export function formatTempoSeconds(tempo: number): string {
	return formatSeconds((BEATS * 60) / tempo);
}

export function formatBeatDuration(tempo: number): string {
	return formatSeconds(60 / tempo);
}

export function patternDurationsLabel(pattern: Pattern): string {
	const segments = segmentsFromPattern(pattern);
	if (segments.length === 0) return 'aucune note';
	return segments.map((segment) => formatBeats(segment.length)).join(' · ');
}

export function patternSlotsLabel(pattern: Pattern): string {
	return pattern.map((active) => (active ? 'X' : '·')).join(' ');
}

export function patternSummary(pattern: Pattern): string {
	return `[${patternSlotsLabel(pattern)}] · durées ${patternDurationsLabel(pattern)}`;
}

export function layerActiveLabel(two: boolean, three: boolean): string {
	if (two && three) return '3:2 actif';
	if (two) return 'couche 2 seule';
	if (three) return 'couche 3 seule';
	return 'aucune';
}

export function snapToGrid(position: number, divisions: number): number {
	const step = BEATS / divisions;
	const clamped = Math.min(BEATS - step, Math.max(0, position));
	return Math.round(clamped / step) * step;
}
