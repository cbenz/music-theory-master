import type { RhythmGridId, RhythmTimbreId } from '#lib/domain/index.ts';
import { m } from '#lib/paraglide/messages.js';

export const TIMBRE_CLASSES: Record<RhythmTimbreId, { text: string; bg: string }> = {
	wood: { text: 'text-primary', bg: 'bg-primary' },
	bell: { text: 'text-amber-500', bg: 'bg-amber-500' },
	kick: { text: 'text-emerald-600', bg: 'bg-emerald-600' },
	snare: { text: 'text-destructive', bg: 'bg-destructive' },
	hat: { text: 'text-sky-600', bg: 'bg-sky-600' }
};

export function timbreLabel(timbre: RhythmTimbreId): string {
	switch (timbre) {
		case 'wood':
			return m.rhythm_timbre_wood();
		case 'bell':
			return m.rhythm_timbre_bell();
		case 'kick':
			return m.rhythm_timbre_kick();
		case 'snare':
			return m.rhythm_timbre_snare();
		case 'hat':
			return m.rhythm_timbre_hat();
	}
}

export function gridLabel(grid: RhythmGridId): string {
	switch (grid) {
		case 'beat':
			return m.rhythm_grid_beat();
		case 'eighth':
			return m.rhythm_grid_eighth();
		case 'sixteenth':
			return m.rhythm_grid_sixteenth();
		case 'triplet':
			return m.rhythm_grid_triplet();
	}
}

export function formatBeatNumber(beat: number): string {
	return Number(beat.toFixed(2)).toString();
}
