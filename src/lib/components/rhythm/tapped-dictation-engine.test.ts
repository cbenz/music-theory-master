import { describe, expect, it } from 'vitest';
import { createFakeAudioPort, createFakeClock } from '#lib/testing/ports.ts';
import { TappedDictationEngine } from './tapped-dictation-engine.svelte.ts';

describe('TappedDictationEngine with injected ports', () => {
	it('runs a four-beat countdown, plays the prompt while tapping and accepts taps in the tolerance margins', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const engine = new TappedDictationEngine({
			audio,
			clock,
			values: [{ value: 'quarter' }, { value: 'quarter' }, { value: 'half' }],
			beats: 4
		});

		engine.start();
		expect(engine.playing).toBe(true);
		expect(engine.phase).toBe(-4);
		expect(engine.taps).toEqual([]);
		expect(audio.calls.filter((call) => call.method === 'playMetronomeClick')).toHaveLength(1);

		clock.advance(2880);
		expect(engine.phase).toBeLessThan(0);
		expect(engine.phase).toBeGreaterThan(-0.25);
		engine.tap();
		expect(engine.taps).toHaveLength(1);
		expect(engine.taps[0]).toBeLessThan(0);

		clock.advance(1000);
		expect(engine.phase).toBeGreaterThan(0);
		expect(
			audio.calls.some((call) => call.method === 'playRhythmPattern' && call.args[1] === 80)
		).toBe(true);

		clock.advance(4000);
		expect(engine.playing).toBe(false);
		expect(engine.finished).toBe(true);
		expect(engine.phase).toBe(4.25);
		expect(clock.pendingFrames).toBe(0);

		engine.tap();
		expect(engine.taps).toHaveLength(1);
	});

	it('keeps the countdown and tapping window while skipping prompt audio on a silent visual prompt', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const engine = new TappedDictationEngine({
			audio,
			clock,
			values: [{ value: 'quarter' }, { value: 'quarter' }, { value: 'half' }],
			beats: 4,
			playPromptAudio: false
		});

		engine.start();
		clock.advance(3010);
		expect(engine.phase).toBeGreaterThanOrEqual(0);
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(0);
		engine.tap();
		expect(engine.taps).toHaveLength(1);
		clock.advance(4000);
		expect(engine.finished).toBe(true);
	});

	it('ignores taps before the tolerance margin during the countdown and stops deterministically', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const engine = new TappedDictationEngine({ audio, clock, beats: 4 });

		engine.start();
		clock.advance(1000);
		engine.tap();
		expect(engine.taps).toEqual([]);

		engine.stop();
		expect(engine.playing).toBe(false);
		expect(clock.pendingFrames).toBe(0);
		engine.dispose();
	});

	it('presents the prompt first, hides it before the countdown, then opens a silent memory tapping window', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const engine = new TappedDictationEngine({
			audio,
			clock,
			values: [{ value: 'quarter' }, { value: 'quarter' }, { value: 'half' }],
			beats: 4,
			timing: 'memory'
		});

		engine.start();
		expect(engine.playing).toBe(true);
		expect(engine.presenting).toBe(true);
		expect(engine.phase).toBe(-8);
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(1);
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')[0]?.args[1]).toBe(80);
		engine.tap();
		expect(engine.taps).toEqual([]);

		clock.advance(2990);
		expect(engine.presenting).toBe(true);
		expect(engine.phase).toBeLessThan(-4);

		clock.advance(20);
		expect(engine.presenting).toBe(false);
		expect(engine.phase).toBeGreaterThanOrEqual(-4);
		expect(engine.phase).toBeLessThan(-3.9);
		expect(audio.calls.filter((call) => call.method === 'playMetronomeClick')).toHaveLength(1);
		engine.tap();
		expect(engine.taps).toEqual([]);

		clock.advance(2970);
		expect(engine.phase).toBeLessThan(0);
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(1);
		clock.advance(50);
		expect(engine.phase).toBeGreaterThanOrEqual(0);
		expect(engine.taps).toEqual([]);
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(1);
		engine.tap();
		expect(engine.taps).toHaveLength(1);
		expect(engine.taps[0]).toBeGreaterThanOrEqual(0);

		clock.advance(4000);
		expect(engine.finished).toBe(true);
		expect(engine.playing).toBe(false);
		expect(engine.presenting).toBe(false);
		expect(clock.pendingFrames).toBe(0);
	});
});
