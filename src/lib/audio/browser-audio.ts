import type { RhythmTimbreId } from '#lib/domain/index.ts';
import { browserClock, getClockPort, type ClockPort } from './clock.ts';
import type { AudioPort, NotePitch, Playback } from './ports.ts';
import { configurePorts } from './ports.ts';
import {
	getSharedAudioContext,
	playChordNotes,
	playComparePitch,
	playFrequencyHz,
	playFrequencySequence,
	playNoteInfo,
	startPitchSequence,
	playSeparateClicks,
	scheduleOscillatorTone as scheduleBrowserOscillatorTone,
	startContinuousTone as startBrowserContinuousTone,
	startHeldNote
} from './note-player.ts';
import {
	playMetronomeClick,
	playRhythmPattern,
	playRhythmPercussion,
	playRhythmTick
} from './rhythm-player.ts';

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
			const played = playNoteInfo(note);
			return playbackAfter(clock, played, 590);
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
			const played = playFrequencyHz(frequencyHz, options);
			const duration = options.duration ?? 0.55;
			const startDelay = options.startDelay ?? 0.04;
			return playbackAfter(clock, played, (duration + startDelay) * 1000);
		},
		playFrequencySequence(frequencies) {
			const played = playFrequencySequence(frequencies);
			const durationMs = frequencies.length === 0 ? 0 : 50 + (frequencies.length - 1) * 700 + 550;
			return playbackAfter(clock, played, durationMs);
		},
		playPitchSequence(pitches) {
			const sequence = startPitchSequence(pitches);
			const durationMs = pitches.length === 0 ? 0 : 50 + (pitches.length - 1) * 700 + 550;
			return playbackAfter(clock, sequence.played, durationMs, sequence.stop);
		},
		playChordNotes(notes) {
			const played = playChordNotes(notes);
			return playbackAfter(clock, played, notes.length === 0 ? 0 : 940);
		},
		playComparePitch(payload) {
			const played = playComparePitch(payload);
			return playbackAfter(clock, played, 1300);
		},
		playSeparateClicks(plan) {
			const played = playSeparateClicks(plan);
			const durationMs = plan.reduce(
				(max, click) => Math.max(max, click.atMs + click.durationMs + 30),
				0
			);
			return playbackAfter(clock, played, durationMs);
		},
		playRhythmPattern(values, tempoBpm, options) {
			const result = playRhythmPattern(values, tempoBpm, options);
			if (!result) {
				return { played: false, durationSeconds: null, completed: Promise.resolve(), stop() {} };
			}
			const playback = playbackAfter(clock, true, result.durationSeconds * 1000);
			return { ...playback, durationSeconds: result.durationSeconds };
		},
		playMetronomeClick(accent = false) {
			const played = playMetronomeClick(accent);
			return playbackAfter(clock, played, 60);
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
