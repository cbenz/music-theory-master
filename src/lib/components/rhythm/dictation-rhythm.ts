import { createSpelledNote, rhythmValueBeats, type RhythmValueSpec } from '#lib/domain/index.ts';
import type { PianoRollEvent } from '#lib/components/representations/piano-layout.ts';
import type { StaffAdapterNote } from '#lib/representation/staff-adapter.ts';

const RHYTHM_STAFF_DURATIONS: Record<string, StaffAdapterNote['duration']> = {
	whole: 'whole',
	half: 'half',
	quarter: 'quarter',
	eighth: 'eighth',
	sixteenth: 'sixteenth'
};

/**
 * Read-only rhythm-mode staff notes, one per rhythm value, ignoring pitch.
 * Start and duration in beats let the staff adapter split values across
 * internal measure barlines and tie the resulting fragments.
 */
export function rhythmStaffNotes(values: readonly RhythmValueSpec[]): StaffAdapterNote[] {
	let startBeat = 0;
	return values.map((value, index) => {
		const beats = rhythmValueBeats(value);
		const note: StaffAdapterNote = {
			id: `rhythm-onset-${index}`,
			name: 'C',
			octave: 4,
			duration: RHYTHM_STAFF_DURATIONS[value.value] ?? 'quarter',
			startBeat,
			durationBeats: beats
		};
		startBeat += beats;
		return note;
	});
}

/** Read-only staff line for one multi-measure rhythm segment. */
export function rhythmStaffSegmentNotes(
	values: readonly RhythmValueSpec[],
	options: {
		startBeat?: number;
		durationBeats?: number;
		idPrefix?: string;
	} = {}
): StaffAdapterNote[] {
	let startBeat = options.startBeat ?? 0;
	const idPrefix = options.idPrefix ?? 'rhythm-onset';
	return values.map((value, index) => {
		const beats = rhythmValueBeats(value);
		const note: StaffAdapterNote = {
			id: `${idPrefix}-${index}`,
			name: 'C',
			octave: 4,
			duration: RHYTHM_STAFF_DURATIONS[value.value] ?? 'quarter',
			startBeat,
			durationBeats: beats
		};
		startBeat += beats;
		return note;
	});
}

/** Read-only rhythm-mode piano-roll events aligned on the beat grid. */
export function rhythmPianoRollEvents(
	values: readonly RhythmValueSpec[],
	note = createSpelledNote('C', 0, 4)
): PianoRollEvent[] {
	let start = 0;
	return values.map((value, index) => {
		const duration = rhythmValueBeats(value);
		const event: PianoRollEvent = {
			id: `rhythm-onset-${index}`,
			note,
			start,
			duration,
			readonly: true
		};
		start += duration;
		return event;
	});
}
