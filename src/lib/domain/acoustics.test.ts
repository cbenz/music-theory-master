import { describe, expect, it } from 'vitest';
import {
	DEFAULT_ENVELOPE,
	ENVELOPE_HOLD_SECONDS,
	ENVELOPE_LOOP_PAUSE_MS,
	ENVELOPE_PRESETS,
	HEARING_MAX_HZ,
	HEARING_MIN_HZ,
	MAX_OSCILLATORS,
	beatFrequency,
	beatPeriodSeconds,
	classifyFrequency,
	combinedWaveSample,
	createEnvelope,
	createOscillatorConfig,
	createSeparateClickPlan,
	envelopeDuration,
	envelopeLevelAt,
	envelopePreset,
	getPlayableFrequency,
	harmonicAmplitude,
	harmonicSeries,
	isAudibleFrequency,
	isEnvelopePresetId,
	oscillatorLabPreset,
	planAudibleOscillators,
	stoppedStringFrequency,
	stringHarmonicFrequency,
	validateEnvelope,
	validateOscillatorConfig,
	waveformSample
} from './acoustics';

describe('hearing range boundaries', () => {
	it('labels infrasound, audible and ultrasound regions around 20 Hz and 20 kHz', () => {
		expect(HEARING_MIN_HZ).toBe(20);
		expect(HEARING_MAX_HZ).toBe(20000);
		expect(classifyFrequency(10)).toBe('infrasound');
		expect(classifyFrequency(19.99)).toBe('infrasound');
		expect(classifyFrequency(20)).toBe('audible');
		expect(classifyFrequency(440)).toBe('audible');
		expect(classifyFrequency(20000)).toBe('audible');
		expect(classifyFrequency(20000.01)).toBe('ultrasound');
		expect(classifyFrequency(21000)).toBe('ultrasound');
	});

	it('never returns a playable frequency for infrasound or ultrasound', () => {
		expect(isAudibleFrequency(19)).toBe(false);
		expect(isAudibleFrequency(20001)).toBe(false);
		expect(isAudibleFrequency(Number.NaN)).toBe(false);
		expect(getPlayableFrequency(10)).toBeNull();
		expect(getPlayableFrequency(21000)).toBeNull();
		expect(getPlayableFrequency(440)).toBe(440);
		expect(getPlayableFrequency(20)).toBe(20);
		expect(getPlayableFrequency(20000)).toBe(20000);
	});

	it('splits oscillator settings into playable and silenced voices', () => {
		const oscillators = [
			createOscillatorConfig({ id: 'a', frequency: 440 }),
			createOscillatorConfig({ id: 'b', frequency: 10 }),
			createOscillatorConfig({ id: 'c', frequency: 21000 })
		];
		const plan = planAudibleOscillators(oscillators);
		expect(plan.playable.map((oscillator) => oscillator.id)).toEqual(['a']);
		expect(plan.silenced.map((oscillator) => oscillator.id)).toEqual(['b', 'c']);
	});

	it('plans separate audible clicks for low-frequency boundaries instead of a low tone', () => {
		const clicks = createSeparateClickPlan(4, 120);
		expect(clicks).toHaveLength(4);
		for (const click of clicks) {
			expect(click.frequencyHz).toBeGreaterThanOrEqual(HEARING_MIN_HZ);
			expect(click.frequencyHz).toBeLessThanOrEqual(HEARING_MAX_HZ);
			expect(click.durationMs).toBeLessThan(40);
		}
		expect(clicks.map((click) => click.atMs)).toEqual([0, 120, 240, 360]);
	});
});

describe('waveform, harmonics and beating', () => {
	it('samples the four periodic waveforms within [-1, 1]', () => {
		for (const waveform of ['sine', 'square', 'sawtooth', 'triangle'] as const) {
			for (let index = 0; index <= 24; index += 1) {
				const value = waveformSample(waveform, (index / 24) * Math.PI * 2);
				expect(value).toBeGreaterThanOrEqual(-1.0001);
				expect(value).toBeLessThanOrEqual(1.0001);
			}
		}
		expect(waveformSample('sine', Math.PI / 2)).toBeCloseTo(1);
		expect(waveformSample('square', Math.PI / 2)).toBe(1);
	});

	it('describes harmonic amplitudes and whole-number series', () => {
		expect(harmonicAmplitude('sine', 2)).toBe(0);
		expect(harmonicAmplitude('sawtooth', 3)).toBeCloseTo(1 / 3);
		expect(harmonicAmplitude('square', 2)).toBe(0);
		expect(harmonicAmplitude('square', 3)).toBeCloseTo(1 / 3);
		expect(harmonicSeries(220, 4)).toEqual([220, 440, 660, 880]);
		expect(() => harmonicSeries(0, 4)).toThrow();
	});

	it('computes beat frequency, period and combined samples with phase', () => {
		expect(beatFrequency(440, 444)).toBe(4);
		expect(beatPeriodSeconds(440, 444)).toBeCloseTo(0.25);
		expect(beatPeriodSeconds(440, 440)).toBe(Infinity);

		const oscillators = [
			createOscillatorConfig({ frequency: 440, amplitude: 1, waveform: 'sine', phase: 0 }),
			createOscillatorConfig({ frequency: 440, amplitude: 1, waveform: 'sine', phase: Math.PI })
		];
		expect(Math.abs(combinedWaveSample(oscillators, 0.01))).toBeLessThan(1e-9);
		expect(combinedWaveSample([oscillators[0]], 0)).toBeCloseTo(0);
	});
});

describe('string experiments', () => {
	it('raises frequency when the string is stopped at a fraction of its length', () => {
		expect(stoppedStringFrequency(220, 1)).toBeCloseTo(220);
		expect(stoppedStringFrequency(220, 1 / 2)).toBeCloseTo(440);
		expect(stoppedStringFrequency(220, 1 / 3)).toBeCloseTo(660);
		expect(stoppedStringFrequency(220, 1 / 4)).toBeCloseTo(880);
		expect(() => stoppedStringFrequency(220, 0)).toThrow();
		expect(() => stoppedStringFrequency(-1, 0.5)).toThrow();
	});

	it('builds harmonic frequencies above a string fundamental', () => {
		expect(stringHarmonicFrequency(110, 1)).toBe(110);
		expect(stringHarmonicFrequency(110, 2)).toBe(220);
		expect(() => stringHarmonicFrequency(110, 0)).toThrow();
		expect(() => stringHarmonicFrequency(110, 1.5)).toThrow();
	});
});

describe('ADSR envelope', () => {
	it('provides default and named presets with a fixed hold and short loop pause', () => {
		expect(ENVELOPE_HOLD_SECONDS).toBe(0.5);
		expect(ENVELOPE_LOOP_PAUSE_MS).toBe(300);
		expect(validateEnvelope(DEFAULT_ENVELOPE)).toEqual([]);
		expect(ENVELOPE_PRESETS.map((preset) => preset.id)).toEqual([
			'percussion',
			'organ',
			'piano',
			'pad'
		]);
		expect(isEnvelopePresetId('piano')).toBe(true);
		expect(isEnvelopePresetId('unknown')).toBe(false);
		expect(envelopePreset('percussion')).toEqual({
			attack: 0.01,
			decay: 0.12,
			sustain: 0,
			release: 0.08
		});
		expect(envelopePreset('pad')).toMatchObject({ sustain: 0.65, release: 1.1 });
	});

	it('validates attack, decay, sustain and release parameters', () => {
		expect(validateEnvelope({ attack: 0.1, decay: 0, sustain: 0.5, release: 0.4 })).toEqual([]);
		expect(validateEnvelope({ attack: -0.1 })).toContain('invalid-envelope-attack');
		expect(validateEnvelope({ decay: Number.NaN })).toContain('invalid-envelope-decay');
		expect(validateEnvelope({ sustain: 1.5 })).toContain('invalid-envelope-sustain');
		expect(validateEnvelope({ sustain: -0.1 })).toContain('invalid-envelope-sustain');
		expect(validateEnvelope({ release: Number.POSITIVE_INFINITY })).toContain(
			'invalid-envelope-release'
		);
		expect(validateEnvelope({ attack: 11, decay: 11, release: 11 })).toEqual(
			expect.arrayContaining([
				'invalid-envelope-attack',
				'invalid-envelope-decay',
				'invalid-envelope-release'
			])
		);
	});

	it('samples the envelope stages and total duration including the fixed hold', () => {
		const env = { attack: 0.1, decay: 0.2, sustain: 0.5, release: 0.4 };
		expect(envelopeDuration(env)).toBeCloseTo(1.2);
		expect(envelopeLevelAt(env, 0)).toBe(0);
		expect(envelopeLevelAt(env, 0.05)).toBeCloseTo(0.5);
		expect(envelopeLevelAt(env, 0.1)).toBeCloseTo(1);
		expect(envelopeLevelAt(env, 0.2)).toBeCloseTo(0.75);
		expect(envelopeLevelAt(env, 0.3)).toBeCloseTo(0.5);
		expect(envelopeLevelAt(env, 0.7)).toBeCloseTo(0.5);
		expect(envelopeLevelAt(env, 0.9)).toBeCloseTo(0.375);
		expect(envelopeLevelAt(env, 1.2)).toBe(0);
		expect(envelopeLevelAt(env, -1)).toBe(0);
		expect(envelopeLevelAt(env, Number.NaN)).toBe(0);
	});

	it('handles zero decay and zero attack safely without division by zero', () => {
		const instant = { attack: 0, decay: 0, sustain: 0.5, release: 0 };
		expect(envelopeDuration(instant)).toBeCloseTo(ENVELOPE_HOLD_SECONDS);
		expect(envelopeLevelAt(instant, 0)).toBe(0);
		expect(envelopeLevelAt(instant, 0.1)).toBeCloseTo(0.5);
		expect(envelopeLevelAt(instant, ENVELOPE_HOLD_SECONDS)).toBe(0);
		for (const time of [0, 0.001, 0.1, 0.5, 1]) {
			const level = envelopeLevelAt(instant, time);
			expect(Number.isFinite(level)).toBe(true);
			expect(level).toBeGreaterThanOrEqual(0);
			expect(level).toBeLessThanOrEqual(1);
		}

		const zeroDecay = createEnvelope({ attack: 0.05, decay: 0, sustain: 0.4, release: 0.2 });
		expect(envelopeLevelAt(zeroDecay, 0.04)).toBeCloseTo(0.8);
		expect(envelopeLevelAt(zeroDecay, 0.05)).toBeCloseTo(0.4);
		expect(envelopeLevelAt(zeroDecay, 0.06)).toBeCloseTo(0.4);
	});
});

describe('sound lab oscillator configuration', () => {
	it('creates clamped oscillator configs and validates them', () => {
		const config = createOscillatorConfig({
			id: 'osc-1',
			frequency: 440,
			amplitude: 0.5,
			waveform: 'sine',
			phase: 0
		});
		expect(config).toMatchObject({ id: 'osc-1', frequency: 440, amplitude: 0.5, waveform: 'sine' });
		expect(validateOscillatorConfig(config)).toEqual([]);
		expect(validateOscillatorConfig({ ...config, frequency: 0 })).not.toEqual([]);
		expect(validateOscillatorConfig({ ...config, amplitude: 2 })).not.toEqual([]);
		expect(validateOscillatorConfig({ ...config, waveform: 'noise', phase: 0 })).toEqual([]);
	});

	it('provides an interference preset with two close oscillators and enforces lab size limits', () => {
		expect(MAX_OSCILLATORS).toBeGreaterThanOrEqual(4);
		const interference = oscillatorLabPreset('interference');
		expect(interference).toHaveLength(2);
		expect(beatFrequency(interference[0].frequency, interference[1].frequency)).toBe(4);
		expect(
			oscillatorLabPreset('harmonics').some((oscillator) => oscillator.waveform !== 'sine')
		).toBe(true);
	});
});
