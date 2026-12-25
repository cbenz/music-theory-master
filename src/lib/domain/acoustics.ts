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

export type Envelope = {
	/** Attack duration in seconds (horizontal). */
	attack: number;
	/** Decay duration in seconds (horizontal). */
	decay: number;
	/** Sustain level between 0 and 1 (vertical), not a duration. */
	sustain: number;
	/** Release duration in seconds (horizontal). */
	release: number;
};

export type EnvelopePresetId = 'percussion' | 'organ' | 'piano' | 'pad';

export type EnvelopePreset = {
	id: EnvelopePresetId;
	labelKey: string;
	envelope: Envelope;
};

/** Fixed sustain stage duration used by the visualisation and the synth. */
export const ENVELOPE_HOLD_SECONDS = 0.5;
/** Silent gap between two looped envelope cycles. */
export const ENVELOPE_LOOP_PAUSE_MS = 300;
export const ENVELOPE_MAX_SEGMENT_SECONDS = 10;

export const DEFAULT_ENVELOPE: Envelope = {
	attack: 0.08,
	decay: 0.2,
	sustain: 0.6,
	release: 0.4
};

export const ENVELOPE_PRESETS: readonly EnvelopePreset[] = [
	{
		id: 'percussion',
		labelKey: 'envelope_preset_percussion',
		envelope: { attack: 0.01, decay: 0.12, sustain: 0, release: 0.08 }
	},
	{
		id: 'organ',
		labelKey: 'envelope_preset_organ',
		envelope: { attack: 0.02, decay: 0.02, sustain: 1, release: 0.15 }
	},
	{
		id: 'piano',
		labelKey: 'envelope_preset_piano',
		envelope: { attack: 0.01, decay: 0.35, sustain: 0.25, release: 0.5 }
	},
	{
		id: 'pad',
		labelKey: 'envelope_preset_pad',
		envelope: { attack: 0.45, decay: 0.25, sustain: 0.65, release: 1.1 }
	}
];

export function isEnvelopePresetId(value: unknown): value is EnvelopePresetId {
	return typeof value === 'string' && ENVELOPE_PRESETS.some((preset) => preset.id === value);
}

export function envelopePreset(id: EnvelopePresetId): Envelope {
	const preset = ENVELOPE_PRESETS.find((item) => item.id === id);
	return { ...(preset ? preset.envelope : DEFAULT_ENVELOPE) };
}

function clampEnvelopeDuration(value: number, fallback: number): number {
	if (!Number.isFinite(value)) return fallback;
	return Math.min(ENVELOPE_MAX_SEGMENT_SECONDS, Math.max(0, value));
}

/** Builds a safe envelope, clamping each parameter into its valid range. */
export function createEnvelope(partial: Partial<Envelope> = {}): Envelope {
	const sustain = partial.sustain;
	return {
		attack: clampEnvelopeDuration(
			partial.attack ?? DEFAULT_ENVELOPE.attack,
			DEFAULT_ENVELOPE.attack
		),
		decay: clampEnvelopeDuration(partial.decay ?? DEFAULT_ENVELOPE.decay, DEFAULT_ENVELOPE.decay),
		sustain: Number.isFinite(sustain)
			? Math.min(1, Math.max(0, sustain as number))
			: DEFAULT_ENVELOPE.sustain,
		release: clampEnvelopeDuration(
			partial.release ?? DEFAULT_ENVELOPE.release,
			DEFAULT_ENVELOPE.release
		)
	};
}

export function validateEnvelope(input: Partial<Envelope>): string[] {
	const issues: string[] = [];
	const durationKeys = ['attack', 'decay', 'release'] as const;
	for (const key of durationKeys) {
		const value = input[key];
		if (value === undefined) continue;
		if (
			typeof value !== 'number' ||
			!Number.isFinite(value) ||
			value < 0 ||
			value > ENVELOPE_MAX_SEGMENT_SECONDS
		) {
			issues.push(`invalid-envelope-${key}`);
		}
	}
	const sustain = input.sustain;
	if (
		sustain !== undefined &&
		(typeof sustain !== 'number' || !Number.isFinite(sustain) || sustain < 0 || sustain > 1)
	) {
		issues.push('invalid-envelope-sustain');
	}
	return issues;
}

/** Total duration of one envelope cycle, including the fixed sustain hold. */
export function envelopeDuration(env: Envelope): number {
	const attack = Number.isFinite(env.attack) ? Math.max(0, env.attack) : 0;
	const decay = Number.isFinite(env.decay) ? Math.max(0, env.decay) : 0;
	const release = Number.isFinite(env.release) ? Math.max(0, env.release) : 0;
	return attack + decay + ENVELOPE_HOLD_SECONDS + release;
}

/**
 * Samples the envelope level (0..1) at a time in seconds. Zero attack,
 * decay or release are valid edge cases and never divide by zero.
 */
export function envelopeLevelAt(env: Envelope, timeSeconds: number): number {
	if (!Number.isFinite(timeSeconds) || timeSeconds <= 0) return 0;
	const attack = Number.isFinite(env.attack) ? Math.max(0, env.attack) : 0;
	const decay = Number.isFinite(env.decay) ? Math.max(0, env.decay) : 0;
	const release = Number.isFinite(env.release) ? Math.max(0, env.release) : 0;
	const sustain = Number.isFinite(env.sustain) ? Math.min(1, Math.max(0, env.sustain)) : 0;
	const duration = attack + decay + ENVELOPE_HOLD_SECONDS + release;
	if (timeSeconds >= duration) return 0;
	if (timeSeconds < attack) return timeSeconds / attack;
	const afterAttack = timeSeconds - attack;
	if (afterAttack < decay) {
		return 1 - (1 - sustain) * (afterAttack / decay);
	}
	const afterDecay = afterAttack - decay;
	if (afterDecay < ENVELOPE_HOLD_SECONDS) return sustain;
	const afterHold = afterDecay - ENVELOPE_HOLD_SECONDS;
	if (release <= 0) return 0;
	const releaseLevel = sustain * (1 - afterHold / release);
	return releaseLevel <= 1e-9 ? 0 : Math.max(0, Math.min(1, releaseLevel));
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
