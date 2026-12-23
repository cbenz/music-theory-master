// Best-effort WebAudio clicks and tones for the rhythm prototype.
// A missing or blocked AudioContext never prevents tapping or playback.

let audioContext: AudioContext | null = null;

function ensureAudioContext(): AudioContext | null {
	if (typeof window === 'undefined') return null;
	try {
		if (!audioContext) {
			const Constructor =
				window.AudioContext ??
				(window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
			if (!Constructor) return null;
			audioContext = new Constructor();
		}
		if (audioContext.state === 'suspended') void audioContext.resume();
		return audioContext;
	} catch {
		return null;
	}
}

export function playTone(
	frequency: number,
	options: { duration?: number; volume?: number; waveform?: OscillatorType } = {}
): void {
	const context = ensureAudioContext();
	if (!context) return;
	try {
		const start = context.currentTime;
		const duration = options.duration ?? 0.18;
		const volume = options.volume ?? 0.1;
		const oscillator = context.createOscillator();
		const gain = context.createGain();

		oscillator.type = options.waveform ?? 'sine';
		oscillator.frequency.value = frequency;
		gain.gain.setValueAtTime(0.0001, start);
		gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.012);
		gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

		oscillator.connect(gain);
		gain.connect(context.destination);
		oscillator.start(start);
		oscillator.stop(start + duration + 0.02);
		oscillator.onended = () => {
			oscillator.disconnect();
			gain.disconnect();
		};
	} catch {
		// Audio feedback is best effort.
	}
}

export function playTick(accent = false): void {
	playTone(accent ? 1320 : 880, {
		duration: 0.045,
		volume: accent ? 0.09 : 0.06,
		waveform: 'triangle'
	});
}
