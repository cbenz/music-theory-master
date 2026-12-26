import { describe, expect, it } from 'vitest';
import { createFakeAudioPort, createFakeClock } from '#lib/testing/ports.ts';
import { TappingEngine } from './tapping-engine.svelte.ts';

describe('TappingEngine with injected ports', () => {
	it('runs a deterministic countdown, scores a tap on the beat and records the run', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const engine = new TappingEngine({ audio, clock });
		engine.setTempo(60);
		engine.setTolerance('normal');
		engine.setAttemptsLimit(1);

		engine.start();
		expect(engine.playing).toBe(true);
		expect(engine.phase).toBe(-4);
		expect(engine.lastTap).toEqual({ kind: 'countdown' });
		expect(audio.calls.filter((call) => call.method === 'playMetronomeClick')).toHaveLength(1);

		clock.advance(4000);
		expect(engine.phase).toBeCloseTo(0, 6);

		engine.tap();
		expect(engine.attempts[0]).toMatchObject({ status: 'hit', score: 100 });
		expect(engine.attempts[0]?.tap).toBeCloseTo(0, 9);
		expect(engine.lastTap).toMatchObject({ kind: 'scored', status: 'hit', score: 100 });

		clock.advance(4000);
		expect(engine.finished).toBe(true);
		expect(engine.playing).toBe(false);
		expect(engine.runs).toHaveLength(1);
		expect(engine.runs[0]?.score).toBe(20);
		expect(engine.runs[0]?.inWindowCount).toBe(1);
		expect(engine.sessionComplete).toBe(true);
		expect(clock.pendingFrames).toBe(0);
	});

	it('stopping cancels pending animation frames without waiting for global timers', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const engine = new TappingEngine({ audio, clock });
		engine.start();
		expect(clock.pendingFrames).toBe(1);
		engine.stop();
		expect(clock.pendingFrames).toBe(0);
		clock.advance(1000);
		expect(engine.phase).toBe(-4);
		expect(engine.playing).toBe(false);
	});
});
