import { describe, expect, it } from 'vitest';
import { createFakeAudioPort, createFakeClock } from '#lib/testing/ports.ts';
import { LongRhythmDictationEngine } from './long-rhythm-dictation-engine.svelte.ts';

describe('LongRhythmDictationEngine with injected ports', () => {
	it('runs one four-beat countdown and continuous segments without restarting', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const values = [
			{ value: 'quarter' as const },
			{ value: 'quarter' as const },
			{ value: 'quarter' as const },
			{ value: 'quarter' as const },
			{ value: 'quarter' as const },
			{ value: 'quarter' as const },
			{ value: 'quarter' as const },
			{ value: 'quarter' as const }
		];
		const engine = new LongRhythmDictationEngine({
			audio,
			clock,
			values,
			beats: 8,
			segments: [
				{ index: 0, startBeat: 0, beats: 4 },
				{ index: 1, startBeat: 4, beats: 4 }
			]
		});

		engine.start();
		expect(engine.playing).toBe(true);
		expect(engine.phase).toBe(-4);
		expect(engine.activeSegmentIndex).toBe(0);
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
		const rhythmCallsAfterStart = audio.calls.filter(
			(call) => call.method === 'playRhythmPattern'
		).length;
		expect(rhythmCallsAfterStart).toBe(1);

		clock.advance(2400);
		expect(engine.phase).toBeGreaterThan(4);
		expect(engine.activeSegmentIndex).toBe(1);
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern').length).toBe(
			rhythmCallsAfterStart
		);
		expect(engine.phase).toBeGreaterThan(0);

		clock.advance(4000);
		expect(engine.playing).toBe(false);
		expect(engine.finished).toBe(true);
		expect(engine.phase).toBe(8.25);
		expect(clock.pendingFrames).toBe(0);

		engine.tap();
		expect(engine.taps).toHaveLength(1);
	});

	it('ignores taps before the tolerance margin and accepts taps at both margins', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const engine = new LongRhythmDictationEngine({
			audio,
			clock,
			values: [{ value: 'quarter' }],
			beats: 1
		});

		engine.start();
		clock.advance(2600);
		engine.tap();
		expect(engine.taps).toEqual([]);

		clock.advance(250);
		expect(engine.phase).toBeCloseTo(-0.2, 1);
		engine.tap();
		expect(engine.taps).toHaveLength(1);

		engine.stop();
		expect(engine.playing).toBe(false);
		expect(clock.pendingFrames).toBe(0);
		engine.dispose();
	});
});

describe('LongRhythmDictationEngine memory timing per segment', () => {
	const values = Array.from({ length: 8 }, () => ({ value: 'quarter' as const }));
	const segments = [
		{ index: 0, startBeat: 0, beats: 4, values: values.slice(0, 4) },
		{ index: 1, startBeat: 4, beats: 4, values: values.slice(4) }
	];

	it('runs presentation, countdown and tapping for each segment before starting the next', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const engine = new LongRhythmDictationEngine({
			audio,
			clock,
			values,
			beats: 8,
			segments,
			timing: 'memory'
		});

		engine.start();
		expect(engine.playing).toBe(true);
		expect(engine.presenting).toBe(true);
		expect(engine.activeSegmentIndex).toBe(0);
		expect(engine.phase).toBe(-8);
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(1);
		expect(audio.calls.filter((call) => call.method === 'playMetronomeClick')).toHaveLength(0);
		expect(audio.calls.find((call) => call.method === 'playRhythmPattern')?.args[0]).toEqual(
			values.slice(0, 4)
		);

		engine.tap();
		expect(engine.taps).toEqual([]);

		clock.advance(3010);
		expect(engine.presenting).toBe(false);
		expect(engine.phase).toBeLessThan(0);
		expect(audio.calls.filter((call) => call.method === 'playMetronomeClick')).toHaveLength(1);

		clock.advance(3010);
		expect(engine.phase).toBeGreaterThanOrEqual(0);
		expect(engine.taps).toEqual([]);
		engine.tap();
		expect(engine.taps).toHaveLength(1);
		expect(engine.taps[0]).toBeGreaterThanOrEqual(0);
		expect(engine.taps[0]).toBeLessThan(4);

		clock.advance(3300);
		expect(engine.presenting).toBe(true);
		expect(engine.activeSegmentIndex).toBe(1);
		expect(engine.phase - segments[1].startBeat).toBeCloseTo(engine.cyclePhase, 6);
		expect(audio.calls.filter((call) => call.method === 'playRhythmPattern')).toHaveLength(2);
		expect(audio.calls.at(-1)?.args[0]).toEqual(values.slice(4));
		const clicksAfterSegmentZero = audio.calls.filter(
			(call) => call.method === 'playMetronomeClick'
		).length;
		expect(clicksAfterSegmentZero).toBe(4);

		clock.advance(6010);
		expect(engine.presenting).toBe(false);
		expect(engine.phase).toBeGreaterThanOrEqual(4);
		expect(engine.phase - segments[1].startBeat).toBeCloseTo(engine.cyclePhase, 6);
		engine.tap();
		expect(engine.taps).toHaveLength(2);
		expect(engine.taps[1]).toBeGreaterThanOrEqual(4);

		clock.advance(4000);
		expect(engine.playing).toBe(false);
		expect(engine.finished).toBe(true);
		expect(engine.phase).toBeCloseTo(8.25, 1);
		expect(clock.pendingFrames).toBe(0);
	});

	it('accepts an early margin tap at the end of a segment countdown', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const engine = new LongRhythmDictationEngine({
			audio,
			clock,
			values,
			beats: 8,
			segments,
			timing: 'memory'
		});
		engine.start();
		clock.advance(5850);
		expect(engine.presenting).toBe(false);
		expect(engine.phase).toBeCloseTo(-0.2, 1);
		engine.tap();
		expect(engine.taps).toHaveLength(1);
		expect(engine.taps[0]).toBeCloseTo(-0.2, 1);
	});
});
