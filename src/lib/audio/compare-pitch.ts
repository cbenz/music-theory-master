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

export function playComparePitch(context: AudioContext, payload: ComparePitchPayload): void {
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
}
