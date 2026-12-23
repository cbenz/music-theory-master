// Throwaway prototype helpers for the Rhythm & meter UI exploration.
// Everything is in memory; no persistence, no production domain coupling.

export const BEATS = 4;
export const SLOTS = 8;
export const SLOT_BEATS = BEATS / SLOTS;

export type Segment = {
	id: string;
	start: number;
	length: number;
	startSlot: number;
	endSlot: number;
	index: number;
};

export type TimbreId = 'wood' | 'bell' | 'kick' | 'snare' | 'hat';

export type LanePoint = {
	hit: number;
	colorClass?: string;
};

export type LaneView = {
	id: string;
	label: string;
	timbre: TimbreId;
	hits: number[];
	editable?: boolean;
	points?: LanePoint[];
	toleranceBeats?: number;
};

export type Timbre = {
	id: TimbreId;
	label: string;
	textClass: string;
	bgClass: string;
	borderClass: string;
};

export const TIMBRES: readonly Timbre[] = [
	{
		id: 'wood',
		label: 'Bois',
		textClass: 'text-primary',
		bgClass: 'bg-primary',
		borderClass: 'border-primary'
	},
	{
		id: 'bell',
		label: 'Cloche',
		textClass: 'text-amber-500',
		bgClass: 'bg-amber-500',
		borderClass: 'border-amber-500'
	},
	{
		id: 'kick',
		label: 'Grosse caisse',
		textClass: 'text-emerald-600',
		bgClass: 'bg-emerald-600',
		borderClass: 'border-emerald-600'
	},
	{
		id: 'snare',
		label: 'Caisse claire',
		textClass: 'text-destructive',
		bgClass: 'bg-destructive',
		borderClass: 'border-destructive'
	},
	{
		id: 'hat',
		label: 'Charley',
		textClass: 'text-sky-600',
		bgClass: 'bg-sky-600',
		borderClass: 'border-sky-600'
	}
] as const;

export function timbreById(id: TimbreId): Timbre {
	return TIMBRES.find((timbre) => timbre.id === id) ?? TIMBRES[0];
}

export const QUANTIZATIONS = [
	{ id: 'beat', label: 'Temps', divisions: BEATS },
	{ id: 'eighth', label: 'Croches', divisions: SLOTS },
	{ id: 'sixteenth', label: 'Doubles croches', divisions: SLOTS * 2 },
	{ id: 'triplet', label: 'Triolets', divisions: 12 }
] as const;

export type QuantizationId = (typeof QUANTIZATIONS)[number]['id'];

export function quantizationDivisions(id: QuantizationId): number {
	return QUANTIZATIONS.find((quantization) => quantization.id === id)?.divisions ?? SLOTS;
}

// 3:2 over one 4-beat measure: two pulses on beats 0 and 2, three evenly
// spaced pulses at 0, 4/3 and 8/3 beats. Both layers meet again on beat 4.
export const POLYRHYTHM = {
	two: [0, 2],
	three: [0, BEATS / 3, (BEATS * 2) / 3]
} as const;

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

export function layerActiveLabel(two: boolean, three: boolean): string {
	if (two && three) return '3:2 actif';
	if (two) return 'piste 2 seule';
	if (three) return 'piste 3 seule';
	return 'aucune';
}

export function snapToGrid(position: number, divisions: number): number {
	const step = BEATS / divisions;
	const clamped = Math.min(BEATS - step, Math.max(0, position));
	return Math.round(clamped / step) * step;
}
