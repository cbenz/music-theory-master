import type { Question } from '#lib/domain/index.ts';

export type ComparePitchPayload = {
	kind: 'compare-pitch';
	firstFrequencyHz: number;
	secondFrequencyHz: number;
};

export function getComparePitchPayload(
	question: Question | undefined
): ComparePitchPayload | undefined {
	if (!question) return undefined;
	const payload = question.statement.payload as Partial<ComparePitchPayload> | undefined;
	if (
		payload?.kind === 'compare-pitch' &&
		typeof payload.firstFrequencyHz === 'number' &&
		typeof payload.secondFrequencyHz === 'number'
	) {
		return payload as ComparePitchPayload;
	}
	return undefined;
}

export type PitchPlayer = {
	playQuestion(question: Question | undefined): void;
	playPayload(payload: ComparePitchPayload): void;
	dispose(): void;
};

export function createPitchPlayer(): PitchPlayer {
	let audioContext: AudioContext | null = null;
	let playbackTimer: ReturnType<typeof setTimeout> | undefined;

	function getAudioContext(): AudioContext {
		if (!audioContext) {
			const AudioContextConstructor =
				window.AudioContext ??
				(window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
			if (!AudioContextConstructor) throw new Error('Web Audio is not available');
			audioContext = new AudioContextConstructor();
		}
		return audioContext;
	}

	function playPayload(payload: ComparePitchPayload) {
		try {
			const context = getAudioContext();
			if (context.state === 'suspended') void context.resume();
			const noteDuration = 0.55;
			const gap = 0.15;
			const start = context.currentTime + 0.05;
			for (const [index, frequency] of [
				payload.firstFrequencyHz,
				payload.secondFrequencyHz
			].entries()) {
				const noteStart = start + index * (noteDuration + gap);
				const oscillator = context.createOscillator();
				const gain = context.createGain();
				oscillator.type = 'sine';
				oscillator.frequency.value = frequency;
				gain.gain.setValueAtTime(0.0001, noteStart);
				gain.gain.exponentialRampToValueAtTime(0.16, noteStart + 0.02);
				gain.gain.setValueAtTime(0.16, noteStart + noteDuration - 0.05);
				gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + noteDuration);
				oscillator.connect(gain);
				gain.connect(context.destination);
				oscillator.start(noteStart);
				oscillator.stop(noteStart + noteDuration + 0.02);
				oscillator.onended = () => {
					oscillator.disconnect();
					gain.disconnect();
				};
			}
			if (playbackTimer !== undefined) clearTimeout(playbackTimer);
			playbackTimer = setTimeout(
				() => {
					playbackTimer = undefined;
				},
				(noteDuration * 2 + gap + 0.1) * 1000
			);
		} catch {
			// Audio is best effort; questions still work without sound.
		}
	}

	return {
		playPayload,
		playQuestion(question) {
			const payload = getComparePitchPayload(question);
			if (payload) playPayload(payload);
		},
		dispose() {
			if (playbackTimer !== undefined) clearTimeout(playbackTimer);
			playbackTimer = undefined;
			if (audioContext) {
				void audioContext.close();
				audioContext = null;
			}
		}
	};
}
