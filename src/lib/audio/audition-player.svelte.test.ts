import { describe, expect, it } from 'vitest';
import { createAuditionPlayer } from './audition-player.svelte.ts';
import { createFakeAudioPort, createFakeClock } from '#lib/testing/ports.ts';

const c4 = { id: 'C4', frequencyHz: 261.63, midi: 60 };
const e4 = { id: 'E4', frequencyHz: 329.63, midi: 64 };

describe('AuditionPlayer', () => {
	it('holds a tap for the minimum duration before releasing the note', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const player = createAuditionPlayer({ audio, clock });

		player.press(c4);
		expect(player.pressedIds).toEqual(['C4']);
		expect(audio.calls).toEqual([{ method: 'pressNote', args: [c4] }]);

		clock.advance(40);
		player.release('C4');
		expect(player.pressedIds).toEqual(['C4']);
		expect(clock.pendingTimeouts).toBe(1);
		expect(audio.calls.some((call) => call.method === 'releaseNote')).toBe(false);

		clock.advance(79);
		expect(player.pressedIds).toEqual(['C4']);
		clock.advance(1);
		expect(player.pressedIds).toEqual([]);
		expect(audio.calls).toContainEqual({ method: 'releaseNote', args: [c4] });
	});

	it('releases immediately when the key was held longer than the minimum', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const player = createAuditionPlayer({ audio, clock });

		player.press(c4);
		clock.advance(200);
		player.release('C4');
		expect(player.pressedIds).toEqual([]);
		expect(audio.calls).toContainEqual({ method: 'releaseNote', args: [c4] });
	});

	it('keeps held notes independent when several keys are pressed together', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const player = createAuditionPlayer({ audio, clock });

		player.press(c4);
		player.press(e4);
		expect(player.pressedIds).toEqual(['C4', 'E4']);

		player.release('C4');
		clock.advance(120);
		expect(player.pressedIds).toEqual(['E4']);
		expect(audio.calls.filter((call) => call.method === 'releaseNote')).toEqual([
			{ method: 'releaseNote', args: [c4] }
		]);

		player.release('E4');
		clock.advance(120);
		expect(player.pressedIds).toEqual([]);
		expect(audio.calls.filter((call) => call.method === 'releaseNote')).toHaveLength(2);
	});

	it('retriggers a note that is pressed again before its tap release fires', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const player = createAuditionPlayer({ audio, clock });

		player.press(c4);
		clock.advance(30);
		player.release('C4');
		clock.advance(10);
		player.press(c4);
		expect(clock.pendingTimeouts).toBe(0);
		expect(audio.calls.filter((call) => call.method === 'pressNote')).toHaveLength(2);
		expect(audio.calls.filter((call) => call.method === 'releaseNote')).toHaveLength(1);
		expect(player.pressedIds).toEqual(['C4']);

		clock.advance(200);
		expect(player.pressedIds).toEqual(['C4']);
		player.release('C4');
		expect(player.pressedIds).toEqual([]);
	});

	it('releases every held note and clears timers on releaseAll', () => {
		const audio = createFakeAudioPort();
		const clock = createFakeClock(0);
		const player = createAuditionPlayer({ audio, clock });

		player.press(c4);
		player.press(e4);
		player.release('C4');
		expect(clock.pendingTimeouts).toBe(1);

		player.releaseAll();
		expect(player.pressedIds).toEqual([]);
		expect(clock.pendingTimeouts).toBe(0);
		expect(audio.calls.filter((call) => call.method === 'releaseNote')).toHaveLength(2);
	});
});
