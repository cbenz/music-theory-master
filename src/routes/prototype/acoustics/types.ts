export type Waveform = 'sine' | 'square' | 'sawtooth' | 'triangle';

export interface Oscillator {
	id: number;
	frequency: number;
	amplitude: number;
	waveform: Waveform;
}

export interface Envelope {
	attack: number;
	decay: number;
	sustain: number;
	release: number;
}

export type LabView = 'waveform' | 'spectrum' | 'spectrogram';

export interface ReadoutState {
	frequency: number;
	amplitude: number;
	oscillators: Oscillator[];
	envelope: Envelope;
	view: string;
	playing: boolean;
	loop?: boolean;
}

export const WAVEFORMS: Array<{ value: Waveform; label: string }> = [
	{ value: 'sine', label: 'Sinusoïde' },
	{ value: 'square', label: 'Carrée' },
	{ value: 'sawtooth', label: 'Dent de scie' },
	{ value: 'triangle', label: 'Triangle' }
];

export const OSC_COLORS = ['#2563eb', '#dc2626', '#059669', '#d97706'];

export const FREQ_MIN = 10;
export const FREQ_MAX = 30000;
export const AUDIBLE_MIN = 20;
export const AUDIBLE_MAX = 20000;

export const MIN_OSCILLATORS = 1;
export const MAX_OSCILLATORS = 4;

export type FrequencyRegion = 'infrason' | 'audible' | 'ultrason';

export function frequencyRegion(frequency: number): FrequencyRegion {
	if (frequency < AUDIBLE_MIN) return 'infrason';
	if (frequency > AUDIBLE_MAX) return 'ultrason';
	return 'audible';
}

export function frequencyLabel(region: FrequencyRegion): string {
	if (region === 'infrason') return 'Infrasons (< 20 Hz)';
	if (region === 'ultrason') return 'Ultrasons (> 20 kHz)';
	return 'Plage audible (20 Hz – 20 kHz)';
}

export function isAudible(frequency: number): boolean {
	return frequency >= AUDIBLE_MIN && frequency <= AUDIBLE_MAX;
}

export function sliderToFrequency(value: number): number {
	const ratio = Math.log(FREQ_MAX / FREQ_MIN);
	const frequency = FREQ_MIN * Math.exp(value * ratio);
	return Math.round(frequency * 10) / 10;
}

export function frequencyToSlider(frequency: number): number {
	const clamped = Math.min(FREQ_MAX, Math.max(FREQ_MIN, frequency));
	return Math.log(clamped / FREQ_MIN) / Math.log(FREQ_MAX / FREQ_MIN);
}

export function formatHz(frequency: number): string {
	if (frequency >= 1000) {
		const khz = frequency / 1000;
		return `${khz.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} kHz`;
	}
	const rounded = Math.round(frequency * 10) / 10;
	return `${rounded.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Hz`;
}

export function formatSeconds(seconds: number): string {
	return `${seconds.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} s`;
}

export function formatPercent(value: number): string {
	return `${Math.round(value * 100)} %`;
}

export interface EnvelopePreset {
	name: string;
	env: Envelope;
}

export const ENVELOPE_PRESETS: EnvelopePreset[] = [
	{ name: 'Percussion', env: { attack: 0.01, decay: 0.12, sustain: 0, release: 0.08 } },
	{ name: 'Orgue', env: { attack: 0.02, decay: 0.02, sustain: 1, release: 0.15 } },
	{ name: 'Piano', env: { attack: 0.01, decay: 0.35, sustain: 0.25, release: 0.5 } },
	{ name: 'Nappe', env: { attack: 0.45, decay: 0.25, sustain: 0.65, release: 1.1 } }
];

export const ENVELOPE_HOLD_SECONDS = 0.5;
export const ENVELOPE_LOOP_PAUSE_MS = 300;

export function envelopeDuration(env: Envelope): number {
	return env.attack + env.decay + ENVELOPE_HOLD_SECONDS + env.release;
}

// Simplified harmonic amplitudes for each waveform, used for the prototype spectrum.
export function harmonicAmplitude(waveform: Waveform, harmonic: number): number {
	if (harmonic < 1) return 0;
	if (waveform === 'sine') return harmonic === 1 ? 1 : 0;
	if (waveform === 'square') return harmonic % 2 === 1 ? 1 / harmonic : 0;
	if (waveform === 'sawtooth') return 1 / harmonic;
	return harmonic % 2 === 1 ? 1 / (harmonic * harmonic) : 0;
}

export function waveformSample(waveform: Waveform, phase: number): number {
	const wrapped = phase % (Math.PI * 2);
	if (waveform === 'sine') return Math.sin(wrapped);
	if (waveform === 'square') return wrapped < Math.PI ? 1 : -1;
	if (waveform === 'sawtooth') return (wrapped / Math.PI - 1) * -1;
	// triangle
	if (wrapped < Math.PI / 2) return wrapped / (Math.PI / 2);
	if (wrapped < (3 * Math.PI) / 2) return 2 - wrapped / (Math.PI / 2);
	return -4 + wrapped / (Math.PI / 2);
}

export function waveLabel(waveform: Waveform): string {
	return WAVEFORMS.find((item) => item.value === waveform)?.label ?? waveform;
}
