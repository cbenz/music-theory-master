import { createSpelledNote, rhythmValueBeats, type RhythmValueSpec } from '#lib/domain/index.ts';
import type { PianoRollEvent } from '#lib/components/representations/piano-layout.ts';
import type { StaffAdapterNote } from '#lib/representation/staff-adapter.ts';

/** Read-only rhythm-mode staff notes, one per rhythm value, ignoring pitch. */
export function rhythmStaffNotes(values: readonly RhythmValueSpec[]): StaffAdapterNote[] {
	return values.map((value, index) => ({
		id: `rhythm-onset-${index}`,
		name: 'C',
		octave: 4,
		duration: value.value === 'half' ? 'half' : 'quarter'
	}));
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
