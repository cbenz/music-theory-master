import { getAudioPort, type NotePitch, type Playback } from '#lib/audio/ports.ts';

let activePlayback: Playback | null = null;

export function stopNoteDictationPlayback(): void {
	const current = activePlayback;
	activePlayback = null;
	current?.stop();
}

export function playNoteDictationSequence(
	pitches: readonly NotePitch[],
	onCompleted?: () => void
): boolean {
	stopNoteDictationPlayback();
	if (pitches.length === 0) return false;
	const playback = getAudioPort().playPitchSequence([...pitches]);
	if (!playback.played) return false;
	activePlayback = playback;
	void playback.completed.then(() => {
		if (activePlayback !== playback) return;
		activePlayback = null;
		onCompleted?.();
	});
	return true;
}
