import { describe, expect, it } from 'vitest';
import { createSpelledNote } from '#lib/domain/index.ts';
import { createFakeAudioPort, createFakeClock } from '#lib/testing/ports.ts';
import { PianoRollPlayback } from './piano-roll-playback.svelte.ts';
import type { PianoRollEvent } from './representations/piano-layout.ts';

const note = createSpelledNote('C', 0, 4);

function setup(events: PianoRollEvent[] = [{ id: 'a', note, start: 0, duration: 1 }]) {
	const audio = createFakeAudioPort();
	const clock = createFakeClock(0);
	const playback = new PianoRollPlayback(audio, clock, {
		getEvents: () => events,
		getTimeline: () => ({ total: 1, beatsPerUnit: 1, beatsPerBar: 4 }),
		tempoBpm: 80,
		metronome: true
	});
	return { audio, clock, playback };
}

describe('PianoRollPlayback', () => {
	it('plays timed note events and moves the playhead with the clock', () => {
		const { audio, clock, playback } = setup();

		playback.toggle();

		const call = audio.calls.find((entry) => entry.method === 'playTimedNotes');
		expect(call?.args[0]).toEqual([
			{
				pitch: { frequencyHz: note.frequencyHz, midi: note.midi },
				startBeats: 0,
				durationBeats: 1
			}
		]);
		expect(call?.args[1]).toMatchObject({
			tempoBpm: 80,
			beats: 1,
			beatsPerBar: 4,
			metronome: true
		});
		expect(playback.playing).toBe(true);
		expect(playback.playhead).toBe(0);

		clock.advance(400);
		expect(playback.playhead).toBeCloseTo(400 / 1000 / (60 / 80));
	});

	it('stops the active playback when toggled off', () => {
		const { audio, playback } = setup();

		playback.toggle();
		playback.toggle();

		expect(audio.calls.some((entry) => entry.method === 'stop')).toBe(true);
		expect(playback.playing).toBe(false);
		expect(playback.playhead).toBeNull();
	});

	it('clears playback state when the audio completes', async () => {
		const { audio, playback } = setup();

		playback.toggle();
		audio.completeLast();
		await Promise.resolve();

		expect(playback.playing).toBe(false);
		expect(playback.playhead).toBeNull();
	});
});
