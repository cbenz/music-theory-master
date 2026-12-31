import type { RhythmTimbreId } from '#lib/domain/index.ts';
import { browserClock, getClockPort, type ClockPort } from './clock.ts';
import type {
	AudioPort,
	MetronomeClickOptions,
	NotePitch,
	Playback,
	TimedNoteEvent,
	TimedNotesOptions,
	TimedNotesPlayback
} from './ports.ts';
import { configurePorts } from './ports.ts';
import { getSharedAudioContext, prepareSharedAudioContext } from './audio-context.ts';
import {
	playChordNotes,
	playComparePitch,
	playFrequencyHz,
	playFrequencySequence,
	playNoteInfo,
	startPitchSequence,
	playSeparateClicks,
	scheduleOscillatorTone as scheduleBrowserOscillatorTone,
	startContinuousTone as startBrowserContinuousTone,
	startHeldNote,
	startTimedPitchEvents
} from './note-player.ts';
import { playMetronomeTick } from './metronome.ts';
import { playRhythmPattern, playRhythmPercussion, playRhythmTick } from './rhythm-player.ts';
import { whenSampledPianoReady } from './sampled-piano.ts';

function playbackAfter(
	clock: ClockPort,
	played: boolean,
	durationMs: number,
	stopAudio?: () => void
): Playback {
	let resolveCompleted: () => void = () => {};
	const completed = new Promise<void>((resolve) => {
		resolveCompleted = resolve;
	});
	let finished = false;
	let timeout: number | null = null;
	const finish = () => {
		if (finished) return;
		finished = true;
		if (timeout !== null) clock.clearTimeout(timeout);
		resolveCompleted();
	};
	if (!played || durationMs <= 0) {
		finish();
	} else {
		timeout = clock.setTimeout(finish, durationMs);
	}
	return {
		played,
		completed,
		stop() {
			if (finished) return;
			stopAudio?.();
			finish();
		}
	};
}

const SAMPLE_READY_TIMEOUT_MS = 3000;

async function preparePlaybackContext(waitForSamples = true): Promise<AudioContext | null> {
	const context = await prepareSharedAudioContext();
	if (!context) return null;
	if (waitForSamples) {
		let timeoutId: ReturnType<typeof setTimeout> | null = null;
		try {
			await Promise.race([
				whenSampledPianoReady(context),
				new Promise<boolean>((resolve) => {
					timeoutId = setTimeout(() => resolve(false), SAMPLE_READY_TIMEOUT_MS);
				})
			]);
		} finally {
			if (timeoutId !== null) clearTimeout(timeoutId);
		}
	}
	return context;
}

/**
 * Schedules browser playback after the shared AudioContext is resumed and the
 * sampled piano has finished loading, so the first play uses the same timbre
 * and clock without scheduling notes into a suspended context.
 */
function preparedPlayback(
	clock: ClockPort,
	schedule: (context: AudioContext) => { durationMs: number; stop?: () => void } | null,
	waitForSamples = true
): Playback {
	if (!getSharedAudioContext()) {
		return { played: false, completed: Promise.resolve(), stop() {} };
	}
	let stopped = false;
	let finished = false;
	let stopAudio: (() => void) | undefined;
	let timeout: number | null = null;
	let resolveCompleted: () => void = () => {};
	const completed = new Promise<void>((resolve) => {
		resolveCompleted = resolve;
	});
	const finish = () => {
		if (finished) return;
		finished = true;
		if (timeout !== null) clock.clearTimeout(timeout);
		resolveCompleted();
	};
	void preparePlaybackContext(waitForSamples).then((context) => {
		if (stopped) return;
		const scheduled = context ? schedule(context) : null;
		if (!scheduled) {
			finish();
			return;
		}
		stopAudio = scheduled.stop;
		if (scheduled.durationMs <= 0) {
			finish();
			return;
		}
		timeout = clock.setTimeout(finish, scheduled.durationMs);
	});
	return {
		played: true,
		completed,
		stop() {
			if (finished) return;
			stopped = true;
			if (timeout !== null) clock.clearTimeout(timeout);
			stopAudio?.();
			finish();
		}
	};
}

const PERCUSSION_DURATION_MS: Record<RhythmTimbreId, number> = {
	wood: 55,
	bell: 350,
	kick: 220,
	snare: 120,
	hat: 45
};

function noteKey(note: NotePitch): string {
	return note.midi !== undefined ? `midi:${note.midi}` : `hz:${note.frequencyHz}`;
}

export function createBrowserAudioPort(clock: ClockPort = browserClock): AudioPort {
	const heldNotes = new Map<string, () => void>();
	return {
		playNote(note) {
			return preparedPlayback(clock, () => {
				const played = playNoteInfo(note);
				return played ? { durationMs: 590 } : null;
			});
		},
		pressNote(note) {
			const key = noteKey(note);
			heldNotes.get(key)?.();
			heldNotes.delete(key);
			const held = startHeldNote(note);
			if (held) heldNotes.set(key, () => held.release());
		},
		releaseNote(note) {
			const key = noteKey(note);
			const release = heldNotes.get(key);
			if (!release) return;
			heldNotes.delete(key);
			release();
		},
		playFrequencyHz(frequencyHz, options = {}) {
			const duration = options.duration ?? 0.55;
			const startDelay = options.startDelay ?? 0.04;
			return preparedPlayback(clock, () => {
				const played = playFrequencyHz(frequencyHz, options);
				return played ? { durationMs: (duration + startDelay) * 1000 } : null;
			});
		},
		playFrequencySequence(frequencies) {
			const durationMs = frequencies.length === 0 ? 0 : 50 + (frequencies.length - 1) * 700 + 550;
			return preparedPlayback(clock, () => {
				const played = playFrequencySequence(frequencies);
				return played ? { durationMs } : null;
			});
		},
		playPitchSequence(pitches) {
			const durationMs = pitches.length === 0 ? 0 : 50 + (pitches.length - 1) * 700 + 550;
			return preparedPlayback(clock, () => {
				const sequence = startPitchSequence(pitches);
				return sequence.played ? { durationMs, stop: sequence.stop } : null;
			});
		},
		playTimedNotes(
			events: readonly TimedNoteEvent[],
			options: TimedNotesOptions
		): TimedNotesPlayback {
			const secondsPerBeat = 60 / Math.max(1, options.tempoBpm);
			const durationSeconds = Math.max(0, options.beats * secondsPerBeat);
			const playback = preparedPlayback(clock, (context) => {
				const sequence = startTimedPitchEvents(context, events, options);
				return sequence.played
					? {
							durationMs: (0.05 + sequence.durationSeconds) * 1000,
							stop: sequence.stop
						}
					: null;
			});
			return { ...playback, durationSeconds };
		},
		playChordNotes(notes) {
			return preparedPlayback(clock, () => {
				const played = playChordNotes(notes);
				return played ? { durationMs: notes.length === 0 ? 0 : 940 } : null;
			});
		},
		playComparePitch(payload) {
			return preparedPlayback(clock, () => {
				const played = playComparePitch(payload);
				return played ? { durationMs: 1300 } : null;
			});
		},
		playSeparateClicks(plan) {
			const durationMs = plan.reduce(
				(max, click) => Math.max(max, click.atMs + click.durationMs + 30),
				0
			);
			return preparedPlayback(
				clock,
				() => {
					const played = playSeparateClicks(plan);
					return played ? { durationMs } : null;
				},
				false
			);
		},
		playRhythmPattern(values, tempoBpm, options) {
			const result = playRhythmPattern(values, tempoBpm, options);
			if (!result) {
				return { played: false, durationSeconds: null, completed: Promise.resolve(), stop() {} };
			}
			const playback = playbackAfter(clock, true, result.durationSeconds * 1000);
			return { ...playback, durationSeconds: result.durationSeconds };
		},
		playMetronomeClick(accent = false, options?: MetronomeClickOptions) {
			return preparedPlayback(
				clock,
				() => {
					const played = playMetronomeTick({ accent, ...options });
					return played ? { durationMs: 60 } : null;
				},
				false
			);
		},
		playRhythmPercussion(timbre, volume = 1) {
			const played = playRhythmPercussion(timbre, volume);
			return playbackAfter(clock, played, PERCUSSION_DURATION_MS[timbre] ?? 100);
		},
		playRhythmTick(accent = false) {
			const played = playRhythmTick(accent);
			return playbackAfter(clock, played, 50);
		},
		getAudioContext() {
			return getSharedAudioContext();
		},
		scheduleOscillatorTone(context, options) {
			scheduleBrowserOscillatorTone(context, options);
		},
		startContinuousTone(context, options) {
			return startBrowserContinuousTone(context, options);
		}
	};
}

/** Installs the real Web Audio implementation used by the application shell. */
export function installBrowserAudioPort(): void {
	configurePorts({ audio: createBrowserAudioPort(getClockPort()) });
}
