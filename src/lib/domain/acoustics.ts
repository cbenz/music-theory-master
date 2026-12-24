/**
 * Pure acoustic helpers shared by the Sound & acoustics content, the audio
 * engine and the visualisations. Everything here is deterministic and free of
 * Web Audio so it can be tested without audio hardware.
 */

export const HEARING_MIN_HZ = 20;
export const HEARING_MAX_HZ = 20000;
export const MIN_OSCILLATORS = 1;
export const MAX_OSCILLATORS = 6;

export type AcousticWaveform = 'sine' | 'square' | 'sawtooth' | 'triangle' | 'noise';
export type FrequencyRegion = 'infrasound' | 'audible' | 'ultrasound';
export type LabWaveformView = 'waveform' | 'spectrum' | 'spectrogram';
export type LabPresetId = 'single' | 'interference' | 'harmonics' | 'chord' | 'noise';

export type OscillatorConfig = {
	id: string;
	frequency: number;
	amplitude: number;
	waveform: AcousticWaveform;
	/** Phase in radians. */
	phase: number;
};

export type SeparateClick = {
	atMs: number;
	frequencyHz: number;
	durationMs: number;
};

export const ACOUSTIC_WAVEFORMS: readonly AcousticWaveform[] = [
	'sine',
	'square',
	'sawtooth',
	'triangle',
	'noise'
];

export function classifyFrequency(hz: number): FrequencyRegion {
	if (!Number.isFinite(hz) || hz < HEARING_MIN_HZ) return 'infrasound';
	if (hz > HEARING_MAX_HZ) return 'ultrasound';
	return 'audible';
}

export function isAudibleFrequency(hz: number): boolean {
	return Number.isFinite(hz) && hz >= HEARING_MIN_HZ && hz <= HEARING_MAX_HZ;
}

/** Returns the frequency only when it may be synthesised as a tone. */
export function getPlayableFrequency(hz: number): number | null {
	return isAudibleFrequency(hz) ? hz : null;
}

export function planAudibleOscillators(oscillators: readonly OscillatorConfig[]): {
	playable: OscillatorConfig[];
	silenced: OscillatorConfig[];
} {
	const playable: OscillatorConfig[] = [];
	const silenced: OscillatorConfig[] = [];
	for (const oscillator of oscillators) {
		if (isAudibleFrequency(oscillator.frequency)) playable.push(oscillator);
		else silenced.push(oscillator);
	}
	return { playable, silenced };
}

/**
 * Below 20 Hz the ear perceives separate events rather than a continuous low
 * pitch. These clicks use a short audible carrier, never a low-frequency tone.
 */
export function createSeparateClickPlan(
	count = 4,
	intervalMs = 120,
	clickHz = 900
): SeparateClick[] {
	const safeCount = Math.max(1, Math.floor(count));
	const safeInterval = Math.max(20, intervalMs);
	const carrier = isAudibleFrequency(clickHz) ? clickHz : 900;
	return Array.from({ length: safeCount }, (_, index) => ({
		atMs: index * safeInterval,
		frequencyHz: carrier,
		durationMs: 18
	}));
}

export function waveformSample(waveform: AcousticWaveform, phase: number): number {
	if (waveform === 'noise') {
		const raw = Math.sin(phase * 12.9898 + 78.233) * 43758.5453;
		return (raw - Math.floor(raw)) * 2 - 1;
	}
	const wrapped = ((phase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
	if (waveform === 'sine') return Math.sin(wrapped);
	if (waveform === 'square') return wrapped < Math.PI ? 1 : -1;
	if (waveform === 'sawtooth') return (wrapped / Math.PI - 1) * -1;
	// triangle
	if (wrapped < Math.PI / 2) return wrapped / (Math.PI / 2);
	if (wrapped < (3 * Math.PI) / 2) return 2 - wrapped / (Math.PI / 2);
	return -4 + wrapped / (Math.PI / 2);
}

export function harmonicAmplitude(waveform: AcousticWaveform, harmonic: number): number {
	if (!Number.isInteger(harmonic) || harmonic < 1) return 0;
	if (waveform === 'noise') return 0;
	if (waveform === 'sine') return harmonic === 1 ? 1 : 0;
	if (waveform === 'square') return harmonic % 2 === 1 ? 1 / harmonic : 0;
	if (waveform === 'sawtooth') return 1 / harmonic;
	return harmonic % 2 === 1 ? 1 / (harmonic * harmonic) : 0;
}

export function harmonicSeries(fundamentalHz: number, count: number): number[] {
	if (!Number.isFinite(fundamentalHz) || fundamentalHz <= 0) {
		throw new Error('Fundamental frequency must be positive');
	}
	const safeCount = Math.floor(count);
	if (safeCount < 1) throw new Error('Harmonic count must be at least 1');
	return Array.from({ length: safeCount }, (_, index) => fundamentalHz * (index + 1));
}

export function beatFrequency(firstHz: number, secondHz: number): number {
	if (!Number.isFinite(firstHz) || !Number.isFinite(secondHz)) return 0;
	return Math.abs(firstHz - secondHz);
}

export function beatPeriodSeconds(firstHz: number, secondHz: number): number {
	const delta = beatFrequency(firstHz, secondHz);
	return delta === 0 ? Infinity : 1 / delta;
}

export function combinedWaveSample(
	oscillators: readonly Pick<OscillatorConfig, 'frequency' | 'amplitude' | 'waveform' | 'phase'>[],
	timeSeconds: number
): number {
	let sum = 0;
	for (const oscillator of oscillators) {
		if (!isAudibleFrequency(oscillator.frequency)) continue;
		const angle = 2 * Math.PI * oscillator.frequency * timeSeconds + oscillator.phase;
		sum += oscillator.amplitude * waveformSample(oscillator.waveform, angle);
	}
	return sum;
}

/** Stopping a string at a fraction of its length divides its wavelength. */
export function stoppedStringFrequency(openHz: number, stopFraction: number): number {
	if (!Number.isFinite(openHz) || openHz <= 0) {
		throw new Error('Open string frequency must be positive');
	}
	if (!Number.isFinite(stopFraction) || stopFraction <= 0 || stopFraction > 1) {
		throw new Error('Stop fraction must be greater than 0 and at most 1');
	}
	return openHz / stopFraction;
}

export function stringHarmonicFrequency(fundamentalHz: number, harmonic: number): number {
	if (!Number.isFinite(fundamentalHz) || fundamentalHz <= 0) {
		throw new Error('Fundamental frequency must be positive');
	}
	if (!Number.isInteger(harmonic) || harmonic < 1) {
		throw new Error('Harmonic must be a positive integer');
	}
	return fundamentalHz * harmonic;
}

export const STRING_STOP_FRACTIONS = [
	{ id: 'open', numerator: 1, denominator: 1, ratioLabel: '1/1' },
	{ id: 'half', numerator: 1, denominator: 2, ratioLabel: '1/2' },
	{ id: 'third', numerator: 1, denominator: 3, ratioLabel: '1/3' },
	{ id: 'quarter', numerator: 1, denominator: 4, ratioLabel: '1/4' }
] as const;

export function createOscillatorConfig(partial: Partial<OscillatorConfig> = {}): OscillatorConfig {
	const amplitude = partial.amplitude ?? 0.5;
	return {
		id: partial.id ?? 'osc-1',
		frequency: partial.frequency ?? 440,
		amplitude: Math.min(1, Math.max(0, Number.isFinite(amplitude) ? amplitude : 0.5)),
		waveform: partial.waveform ?? 'sine',
		phase: Number.isFinite(partial.phase) ? (partial.phase as number) : 0
	};
}

export function validateOscillatorConfig(config: Partial<OscillatorConfig>): string[] {
	const issues: string[] = [];
	if (typeof config.id !== 'string' || config.id.trim().length === 0) {
		issues.push('invalid-oscillator-id');
	}
	if (
		typeof config.frequency !== 'number' ||
		!Number.isFinite(config.frequency) ||
		config.frequency <= 0
	) {
		issues.push('invalid-oscillator-frequency');
	}
	if (
		typeof config.amplitude !== 'number' ||
		!Number.isFinite(config.amplitude) ||
		config.amplitude < 0 ||
		config.amplitude > 1
	) {
		issues.push('invalid-oscillator-amplitude');
	}
	if (!config.waveform || !(ACOUSTIC_WAVEFORMS as readonly string[]).includes(config.waveform)) {
		issues.push('invalid-oscillator-waveform');
	}
	if (typeof config.phase !== 'number' || !Number.isFinite(config.phase)) {
		issues.push('invalid-oscillator-phase');
	}
	return issues;
}

export function oscillatorLabPreset(preset: LabPresetId): OscillatorConfig[] {
	switch (preset) {
		case 'interference':
			return [
				createOscillatorConfig({
					id: 'a',
					frequency: 440,
					amplitude: 0.5,
					waveform: 'sine',
					phase: 0
				}),
				createOscillatorConfig({
					id: 'b',
					frequency: 444,
					amplitude: 0.5,
					waveform: 'sine',
					phase: 0
				})
			];
		case 'harmonics':
			return [
				createOscillatorConfig({
					id: 'a',
					frequency: 220,
					amplitude: 0.45,
					waveform: 'sawtooth',
					phase: 0
				}),
				createOscillatorConfig({
					id: 'b',
					frequency: 440,
					amplitude: 0.25,
					waveform: 'sine',
					phase: 0
				})
			];
		case 'chord':
			return [
				createOscillatorConfig({
					id: 'a',
					frequency: 261.63,
					amplitude: 0.3,
					waveform: 'triangle',
					phase: 0
				}),
				createOscillatorConfig({
					id: 'b',
					frequency: 329.63,
					amplitude: 0.3,
					waveform: 'triangle',
					phase: 0
				}),
				createOscillatorConfig({
					id: 'c',
					frequency: 392,
					amplitude: 0.3,
					waveform: 'triangle',
					phase: 0
				})
			];
		case 'noise':
			return [
				createOscillatorConfig({
					id: 'a',
					frequency: 440,
					amplitude: 0.35,
					waveform: 'noise',
					phase: 0
				}),
				createOscillatorConfig({
					id: 'b',
					frequency: 440,
					amplitude: 0.35,
					waveform: 'sine',
					phase: 0
				})
			];
		case 'single':
		default:
			return [
				createOscillatorConfig({
					id: 'a',
					frequency: 440,
					amplitude: 0.5,
					waveform: 'sine',
					phase: 0
				})
			];
	}
}
