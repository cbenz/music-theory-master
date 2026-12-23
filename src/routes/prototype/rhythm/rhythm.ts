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

export const SOLFEGE = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'] as const;
export const NOTE_FREQUENCIES = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88] as const;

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

export function segmentsFromPattern(pattern: Pattern): Segment[] {
	// Each active cell is a note onset; a note lasts until the next onset, or
	// until the end of the measure for the last note.
	const onsets: number[] = [];
	for (let slot = 0; slot < pattern.length; slot += 1) {
		if (pattern[slot]) onsets.push(slot);
	}

	return onsets.map((startSlot, index) => {
		const endSlot = index + 1 < onsets.length ? onsets[index + 1] : pattern.length;
		return {
			id: `seg-${startSlot}`,
			start: startSlot * SLOT_BEATS,
			length: (endSlot - startSlot) * SLOT_BEATS,
			startSlot,
			endSlot,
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

export function patternDurationsLabel(pattern: Pattern): string {
	const segments = segmentsFromPattern(pattern);
	if (segments.length === 0) return 'aucune note';
	return segments.map((segment) => formatBeats(segment.length)).join(' · ');
}

export function patternSlotsLabel(pattern: Pattern): string {
	return pattern.map((active) => (active ? 'X' : '·')).join(' ');
}

export function noteForSegment(segment: Segment): string {
	return SOLFEGE[segment.index % SOLFEGE.length];
}

export function frequencyForSegment(segment: Segment): number {
	return NOTE_FREQUENCIES[segment.index % NOTE_FREQUENCIES.length];
}

export function layerActiveLabel(two: boolean, three: boolean): string {
	if (two && three) return '3:2 actif';
	if (two) return 'couche 2 seule';
	if (three) return 'couche 3 seule';
	return 'aucune';
}
