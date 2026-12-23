import { getSharedAudioContext } from '#lib/audio/note-player.ts';
import type { Envelope, Waveform } from './types.ts';

export interface VoiceHandle {
	update: (frequency: number, amplitude: number, waveform: Waveform) => void;
	stop: () => void;
}

export function createVoice(
	frequency: number,
	amplitude: number,
	waveform: Waveform,
	scale = 0.16
): VoiceHandle | null {
	const context = getSharedAudioContext();
	if (!context) return null;
	try {
		if (context.state === 'suspended') void context.resume();
		const oscillator = context.createOscillator();
		const gain = context.createGain();
		oscillator.type = waveform;
		oscillator.frequency.value = frequency;
		gain.gain.value = Math.max(0.0001, amplitude * scale);
		oscillator.connect(gain);
		gain.connect(context.destination);
		oscillator.start();
		let stopped = false;
		return {
			update(nextFrequency, nextAmplitude, nextWaveform) {
				if (stopped) return;
				const now = context.currentTime;
				oscillator.type = nextWaveform;
				oscillator.frequency.setTargetAtTime(Math.max(20, nextFrequency), now, 0.02);
				gain.gain.setTargetAtTime(Math.max(0.0001, nextAmplitude * scale), now, 0.02);
			},
			stop() {
				if (stopped) return;
				stopped = true;
				try {
					oscillator.stop();
					oscillator.disconnect();
					gain.disconnect();
				} catch {
					// Prototype audio is best effort: the node may already be gone.
				}
			}
		};
	} catch {
		return null;
	}
}

export function playAdsrEnvelope(env: Envelope, frequency = 330): number {
	const hold = 0.5;
	const duration = env.attack + env.decay + hold + env.release;
	const context = getSharedAudioContext();
	if (!context) return duration;
	try {
		if (context.state === 'suspended') void context.resume();
		const attack = Math.max(0.005, env.attack);
		const decay = Math.max(0.005, env.decay);
		const release = Math.max(0.02, env.release);
		const sustain = Math.min(1, Math.max(0, env.sustain));
		const start = context.currentTime + 0.03;
		const peak = 0.2;
		const sustainLevel = Math.max(0.0001, peak * sustain);
		const oscillator = context.createOscillator();
		const gain = context.createGain();
		oscillator.type = 'triangle';
		oscillator.frequency.value = frequency;
		gain.gain.setValueAtTime(0.0001, start);
		gain.gain.linearRampToValueAtTime(peak, start + attack);
		gain.gain.linearRampToValueAtTime(sustainLevel, start + attack + decay);
		const releaseStart = start + attack + decay + hold;
		gain.gain.setValueAtTime(sustainLevel, releaseStart);
		gain.gain.linearRampToValueAtTime(0.0001, releaseStart + release);
		oscillator.connect(gain);
		gain.connect(context.destination);
		oscillator.start(start);
		oscillator.stop(releaseStart + release + 0.05);
		oscillator.onended = () => {
			try {
				oscillator.disconnect();
				gain.disconnect();
			} catch {
				// Already disconnected.
			}
		};
	} catch {
		// Audio is optional; the visual envelope still plays.
	}
	return duration;
}

/** Separate short clicks, not a low-frequency tone: below 20 Hz the ear hears events, not pitch. */
export function playSeparateClicks(count = 4, interval = 0.12): void {
	const context = getSharedAudioContext();
	if (!context) return;
	try {
		if (context.state === 'suspended') void context.resume();
		const start = context.currentTime + 0.03;
		for (let index = 0; index < count; index += 1) {
			const at = start + index * interval;
			const oscillator = context.createOscillator();
			const gain = context.createGain();
			oscillator.type = 'square';
			oscillator.frequency.value = 900;
			gain.gain.setValueAtTime(0.0001, at);
			gain.gain.linearRampToValueAtTime(0.16, at + 0.002);
			gain.gain.linearRampToValueAtTime(0.0001, at + 0.015);
			oscillator.connect(gain);
			gain.connect(context.destination);
			oscillator.start(at);
			oscillator.stop(at + 0.03);
			oscillator.onended = () => {
				try {
					oscillator.disconnect();
					gain.disconnect();
				} catch {
					// Already disconnected.
				}
			};
		}
	} catch {
		// Audio is optional.
	}
}
