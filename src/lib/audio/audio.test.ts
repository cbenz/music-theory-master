import { afterEach, describe, expect, it, vi } from 'vitest';
import { playChordNotes, playNoteInfo, startTimedPitchEvents } from './note-player.ts';
import {
	configureSampledPianoLoader,
	isSampledPianoReady,
	resetSampledPiano,
	tryPlaySampledPiano,
	tryStartSampledPiano
} from './sampled-piano.ts';
import { playRhythmPercussion, playRhythmTick } from './rhythm-player.ts';

afterEach(() => {
	resetSampledPiano();
});

describe('audio playback fallbacks', () => {
	it('fails gracefully in headless environments without Web Audio', () => {
		expect(playNoteInfo({ frequencyHz: 440, midi: 69 })).toBe(false);
		expect(playChordNotes([{ frequencyHz: 440, midi: 69 }])).toBe(false);
		expect(playRhythmPercussion('wood')).toBe(false);
		expect(playRhythmTick(true)).toBe(false);
	});
});

describe('timed note playback', () => {
	it('stops scheduled note voices and metronome ticks together', () => {
		const stoppedAt: Array<number | undefined> = [];
		const fakeContext = {
			currentTime: 1,
			destination: {},
			createOscillator: () => ({
				type: 'sine',
				frequency: { value: 0 },
				connect() {},
				disconnect() {},
				start() {},
				stop(when?: number) {
					stoppedAt.push(when);
				}
			}),
			createGain: () => ({
				gain: {
					value: 0.1,
					setValueAtTime() {},
					linearRampToValueAtTime() {},
					exponentialRampToValueAtTime() {},
					cancelScheduledValues() {}
				},
				connect() {},
				disconnect() {}
			})
		} as unknown as AudioContext;

		const playback = startTimedPitchEvents(
			fakeContext,
			[{ pitch: { frequencyHz: 440, midi: 69 }, startBeats: 0, durationBeats: 1 }],
			{ tempoBpm: 80, beats: 4, beatsPerBar: 4, metronome: true }
		);
		const scheduledStops = stoppedAt.length;
		playback.stop();
		// One note voice plus four metronome ticks, each stopped again on cut.
		expect(stoppedAt.length - scheduledStops).toBe(5);
	});
});

describe('sampled piano adapter boundary', () => {
	it('returns false without an AudioContext or when the sampler is still loading, then plays when ready', async () => {
		expect(tryPlaySampledPiano(null, 60)).toBe(false);

		let resolveReady: (() => void) | undefined;
		const started: number[] = [];
		configureSampledPianoLoader(() => ({
			ready: new Promise<void>((resolve) => {
				resolveReady = resolve;
			}),
			start: ({ note }) => {
				started.push(note);
			}
		}));

		const fakeContext = {} as AudioContext;
		// First call kicks off loading and falls back to the oscillator voice.
		expect(tryPlaySampledPiano(fakeContext, 60)).toBe(false);
		expect(isSampledPianoReady()).toBe(false);
		resolveReady?.();
		await Promise.resolve();
		await Promise.resolve();
		expect(isSampledPianoReady()).toBe(true);
		expect(tryPlaySampledPiano(fakeContext, 60, { duration: 0.5 })).toBe(true);
		expect(started).toEqual([60]);
	});

	it('starts a held sampled note and returns a stop handle that cuts it', async () => {
		let resolveReady: (() => void) | undefined;
		const stop = vi.fn();
		const started: number[] = [];
		configureSampledPianoLoader(() => ({
			ready: new Promise<void>((resolve) => {
				resolveReady = resolve;
			}),
			start: ({ note }) => {
				started.push(note);
				return { stop };
			}
		}));

		const fakeContext = {} as AudioContext;
		expect(tryStartSampledPiano(fakeContext, 60)).toBeNull();
		resolveReady?.();
		await Promise.resolve();
		await Promise.resolve();
		const held = tryStartSampledPiano(fakeContext, 60);
		expect(held).not.toBeNull();
		expect(started).toEqual([60]);
		held?.stop?.();
		expect(stop).toHaveBeenCalledTimes(1);
	});

	it('falls back safely when the sampler loader throws', () => {
		configureSampledPianoLoader(() => {
			throw new Error('samples unavailable offline');
		});
		const fakeContext = {} as AudioContext;
		expect(tryPlaySampledPiano(fakeContext, 60)).toBe(false);
		expect(isSampledPianoReady()).toBe(false);
		// Subsequent calls must not throw either.
		expect(tryPlaySampledPiano(fakeContext, 64)).toBe(false);
	});
});
