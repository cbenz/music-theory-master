import type { NoteInfo } from '#lib/domain/index.ts';

let sharedContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
	if (typeof window === 'undefined') return null;
	if (!sharedContext) {
		const AudioContextConstructor =
			window.AudioContext ??
			(window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
		if (!AudioContextConstructor) return null;
		sharedContext = new AudioContextConstructor();
	}
	if (sharedContext.state === 'suspended') void sharedContext.resume();
	return sharedContext;
}

export function playFrequencyHz(
	frequencyHz: number,
	options: { duration?: number; startDelay?: number; volume?: number } = {}
): boolean {
	const context = getAudioContext();
	if (!context) return false;
	const duration = options.duration ?? 0.55;
	const start = context.currentTime + (options.startDelay ?? 0.04);
	const volume = options.volume ?? 0.16;
	try {
		const oscillator = context.createOscillator();
		const gain = context.createGain();
		oscillator.type = 'sine';
		oscillator.frequency.value = frequencyHz;
		gain.gain.setValueAtTime(0.0001, start);
		gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
		gain.gain.setValueAtTime(volume, start + duration - 0.05);
		gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
		oscillator.connect(gain);
		gain.connect(context.destination);
		oscillator.start(start);
		oscillator.stop(start + duration + 0.02);
		oscillator.onended = () => {
			oscillator.disconnect();
			gain.disconnect();
		};
		return true;
	} catch {
		return false;
	}
}

export function playNoteInfo(note: NoteInfo): boolean {
	return playFrequencyHz(note.frequencyHz);
}

export function playFrequencySequence(frequencies: number[]): boolean {
	let played = false;
	frequencies.forEach((frequency, index) => {
		played =
			playFrequencyHz(frequency, {
				duration: 0.55,
				startDelay: 0.05 + index * 0.7
			}) || played;
	});
	return played;
}

export function playChordNotes(notes: Array<{ frequencyHz: number }>): boolean {
	if (notes.length === 0) return false;
	const volume = Math.min(0.16, 0.4 / notes.length);
	let played = false;
	for (const note of notes) {
		played =
			playFrequencyHz(note.frequencyHz, {
				duration: 0.9,
				startDelay: 0.04,
				volume
			}) || played;
	}
	return played;
}
