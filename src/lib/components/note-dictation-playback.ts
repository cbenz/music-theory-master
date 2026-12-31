import { getAudioPort, type NotePitch, type Playback } from '#lib/audio/ports.ts';
import { NOTE_DICTATION_TEMPO } from '#lib/domain/index.ts';

let activePlayback: Playback | null = null;

export type NoteDictationPlaybackRequest = {
	pitches: readonly NotePitch[];
	beats: number;
	metronome?: boolean;
	onCompleted?: () => void;
};

export function stopNoteDictationPlayback(): void {
	const current = activePlayback;
	activePlayback = null;
	current?.stop();
}

export function playNoteDictationSequence(request: NoteDictationPlaybackRequest): boolean {
	stopNoteDictationPlayback();
	const { pitches } = request;
	if (pitches.length === 0) return false;
	const events = pitches.map((pitch, index) => ({
		pitch,
		startBeats: index,
		durationBeats: 1
	}));
	const playback = getAudioPort().playTimedNotes(events, {
		tempoBpm: NOTE_DICTATION_TEMPO,
		beats: Math.max(request.beats, pitches.length),
		beatsPerBar: 4,
		metronome: request.metronome === true
	});
	if (!playback.played) return false;
	activePlayback = playback;
	void playback.completed.then(() => {
		if (activePlayback !== playback) return;
		activePlayback = null;
		request.onCompleted?.();
	});
	return true;
}
