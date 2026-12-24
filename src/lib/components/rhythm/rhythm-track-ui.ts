import {
	RHYTHM_GRIDS,
	RHYTHM_TIMBRES,
	type RhythmGridId,
	type RhythmTimbreId
} from '#lib/domain/index.ts';
import { messageTextWith } from '#lib/i18n/labels.ts';

export const TIMBRE_CLASSES: Record<RhythmTimbreId, { text: string; bg: string }> = {
	wood: { text: 'text-primary', bg: 'bg-primary' },
	bell: { text: 'text-amber-500', bg: 'bg-amber-500' },
	kick: { text: 'text-emerald-600', bg: 'bg-emerald-600' },
	snare: { text: 'text-destructive', bg: 'bg-destructive' },
	hat: { text: 'text-sky-600', bg: 'bg-sky-600' }
};

export function timbreLabel(timbre: RhythmTimbreId): string {
	const definition = RHYTHM_TIMBRES.find((item) => item.id === timbre);
	return messageTextWith(definition?.labelKey) ?? timbre;
}

export function gridLabel(grid: RhythmGridId): string {
	const definition = RHYTHM_GRIDS.find((item) => item.id === grid);
	return messageTextWith(definition?.labelKey) ?? grid;
}

export function formatBeatNumber(beat: number): string {
	return Number(beat.toFixed(2)).toString();
}
