import { describe, expect, it, vi } from 'vitest';
import { createBrowserAudioPort } from './browser-audio.ts';
import { createFakeAudioPort, createFakeClock } from '#lib/testing/ports.ts';

describe('ClockPort fake', () => {
	it('runs timeouts and animation frames deterministically in time order', () => {
		const clock = createFakeClock(100);
		const events: string[] = [];

		clock.setTimeout(() => events.push(`timeout@${clock.now()}`), 50);
		const cancelled = clock.setTimeout(() => events.push('cancelled'), 20);
		clock.clearTimeout(cancelled);

		const frame = (time: number) => {
			events.push(`frame@${time}`);
			if (events.filter((event) => event.startsWith('frame@')).length < 2) {
				clock.requestAnimationFrame(frame);
			}
		};
		clock.requestAnimationFrame(frame);

		clock.advance(20);
		expect(events).toEqual(['frame@116']);
		expect(clock.now()).toBe(120);

		clock.advance(40);
		expect(events).toEqual(['frame@116', 'frame@132', 'timeout@150']);
		expect(clock.now()).toBe(160);
	});

	it('cancels animation frames and reports pending work', () => {
		const clock = createFakeClock(0);
		const callback = vi.fn();
		const handle = clock.requestAnimationFrame(callback);
		expect(clock.pendingFrames).toBe(1);
		clock.cancelAnimationFrame(handle);
		expect(clock.pendingFrames).toBe(0);
		clock.advance(100);
		expect(callback).not.toHaveBeenCalled();
		expect(clock.pendingTimeouts).toBe(0);
	});
});

describe('AudioPort fake', () => {
	it('records playback calls and exposes a completion promise controlled by the test', async () => {
		const audio = createFakeAudioPort();
		const playback = audio.playNote({ frequencyHz: 440, midi: 69 });

		expect(playback.played).toBe(true);
		expect(audio.calls).toEqual([{ method: 'playNote', args: [{ frequencyHz: 440, midi: 69 }] }]);

		let completed = false;
		void playback.completed.then(() => {
			completed = true;
		});
		await Promise.resolve();
		expect(completed).toBe(false);
		expect(audio.pendingPlaybacks).toHaveLength(1);

		audio.completeAll();
		await playback.completed;
		expect(completed).toBe(true);
		expect(audio.pendingPlaybacks).toHaveLength(0);
	});

	it('can resolve playback completion immediately when configured', async () => {
		const audio = createFakeAudioPort({ autoComplete: true });
		await audio.playFrequencyHz(440).completed;
		expect(audio.pendingPlaybacks).toHaveLength(0);
		expect(audio.calls[0]?.method).toBe('playFrequencyHz');
	});

	it('stops a pending playback, records the stop and settles its completion', async () => {
		const audio = createFakeAudioPort();
		const playback = audio.playPitchSequence([{ frequencyHz: 440, midi: 69 }]);
		let completed = false;
		void playback.completed.then(() => {
			completed = true;
		});
		expect(audio.pendingPlaybacks).toHaveLength(1);

		playback.stop();
		await Promise.resolve();
		expect(completed).toBe(true);
		expect(audio.pendingPlaybacks).toHaveLength(0);
		expect(audio.calls.at(-1)).toEqual({ method: 'stop', args: ['playPitchSequence'] });
	});
});

describe('browser AudioPort', () => {
	it('resolves completion immediately and reports an unplayed fallback when Web Audio is absent', async () => {
		const clock = createFakeClock(0);
		const audio = createBrowserAudioPort(clock);
		const playback = audio.playNote({ frequencyHz: 440, midi: 69 });
		expect(playback.played).toBe(false);
		await playback.completed;
		expect(clock.pendingTimeouts).toBe(0);
	});

	it('ignores held note presses and releases when Web Audio is absent', () => {
		const audio = createBrowserAudioPort(createFakeClock(0));
		expect(() => {
			audio.pressNote({ frequencyHz: 440, midi: 69 });
			audio.releaseNote({ frequencyHz: 440, midi: 69 });
		}).not.toThrow();
	});
});
