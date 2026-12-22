let context: AudioContext | null = null;

/** Best-effort sine tone for the prototype; silently ignores unavailable audio. */
export function playSine(frequency: number) {
	if (typeof window === 'undefined') return;
	try {
		context ??= new AudioContext();
		if (context.state === 'suspended') void context.resume();
		const now = context.currentTime;
		const oscillator = context.createOscillator();
		const gain = context.createGain();
		oscillator.type = 'sine';
		oscillator.frequency.setValueAtTime(frequency, now);
		gain.gain.setValueAtTime(0.0001, now);
		gain.gain.exponentialRampToValueAtTime(0.16, now + 0.02);
		gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
		oscillator.connect(gain).connect(context.destination);
		oscillator.start(now);
		oscillator.stop(now + 0.48);
		oscillator.onended = () => {
			oscillator.disconnect();
			gain.disconnect();
		};
	} catch {
		// Audio is a nice-to-have in this prototype.
	}
}
