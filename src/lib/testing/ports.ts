import { getRhythmPatternDurationSeconds } from '#lib/domain/index.ts';
import type { ClockPort } from '#lib/audio/clock.ts';
import type {
	AudioPort,
	ContinuousTone,
	Playback,
	RhythmPatternPlayback,
	TimedNotesPlayback
} from '#lib/audio/ports.ts';

type ScheduledTimeout = {
	id: number;
	at: number;
	order: number;
	callback: () => void;
};

type ScheduledFrame = {
	id: number;
	at: number;
	order: number;
	callback: (time: number) => void;
};

export type FakeClock = ClockPort & {
	readonly pendingFrames: number;
	readonly pendingTimeouts: number;
	advance(ms: number): void;
};

export function createFakeClock(start = 0, frameMs = 16): FakeClock {
	let current = start;
	let nextId = 1;
	let nextOrder = 1;
	let timeouts: ScheduledTimeout[] = [];
	let frames: ScheduledFrame[] = [];

	const clock: FakeClock = {
		now: () => current,
		requestAnimationFrame(callback) {
			const frame: ScheduledFrame = {
				id: nextId++,
				at: current + frameMs,
				order: nextOrder++,
				callback
			};
			frames = [...frames, frame];
			return frame.id;
		},
		cancelAnimationFrame(handle) {
			frames = frames.filter((frame) => frame.id !== handle);
		},
		setTimeout(callback, delayMs) {
			const timeout: ScheduledTimeout = {
				id: nextId++,
				at: current + Math.max(0, delayMs),
				order: nextOrder++,
				callback
			};
			timeouts = [...timeouts, timeout];
			return timeout.id;
		},
		clearTimeout(handle) {
			timeouts = timeouts.filter((timeout) => timeout.id !== handle);
		},
		get pendingFrames() {
			return frames.length;
		},
		get pendingTimeouts() {
			return timeouts.length;
		},
		advance(ms) {
			const target = current + Math.max(0, ms);
			for (;;) {
				const candidates = [
					...timeouts.map((timeout) => ({
						kind: 'timeout' as const,
						at: timeout.at,
						order: timeout.order,
						timeout
					})),
					...frames.map((frame) => ({
						kind: 'frame' as const,
						at: frame.at,
						order: frame.order,
						frame
					}))
				].filter((candidate) => candidate.at <= target);
				candidates.sort((left, right) => left.at - right.at || left.order - right.order);
				const next = candidates[0];
				if (!next) break;
				current = next.at;
				if (next.kind === 'timeout') {
					timeouts = timeouts.filter((timeout) => timeout.id !== next.timeout.id);
					next.timeout.callback();
				} else {
					frames = frames.filter((frame) => frame.id !== next.frame.id);
					next.frame.callback(current);
				}
			}
			current = target;
		}
	};
	return clock;
}

export type FakeAudioCall = {
	method: string;
	args: unknown[];
};

export type PendingPlayback = {
	method: string;
	resolve: () => void;
	completed: Promise<void>;
};

export type FakeAudioPort = AudioPort & {
	readonly calls: FakeAudioCall[];
	readonly pendingPlaybacks: PendingPlayback[];
	completeAll(): void;
	completeLast(): void;
};

export type FakeAudioPortOptions = {
	autoComplete?: boolean;
	context?: AudioContext | null;
};

export function createFakeAudioPort(options: FakeAudioPortOptions = {}): FakeAudioPort {
	const calls: FakeAudioCall[] = [];
	let pendingPlaybacks: PendingPlayback[] = [];

	function record(method: string, args: unknown[]): void {
		calls.push({ method, args });
	}

	function deferPlayback(method: string, args: unknown[]): Playback {
		record(method, args);
		let resolvePromise: () => void = () => {};
		const completed = new Promise<void>((resolve) => {
			resolvePromise = resolve;
		});
		let pending: PendingPlayback | null = null;
		const finish = () => {
			if (!pending) return;
			pendingPlaybacks = pendingPlaybacks.filter((item) => item !== pending);
			const resolve = resolvePromise;
			pending = null;
			resolve();
		};
		pending = { method, resolve: finish, completed };
		if (options.autoComplete) {
			finish();
		} else {
			pendingPlaybacks = [...pendingPlaybacks, pending];
		}
		return {
			played: true,
			completed,
			stop() {
				if (!pending) return;
				record('stop', [method]);
				finish();
			}
		};
	}

	function completePlayback(pending: PendingPlayback): void {
		pending.resolve();
	}

	function fakeTone(): ContinuousTone {
		return {
			stop() {},
			setFrequency() {},
			setVolume() {}
		};
	}

	const audio: AudioPort & {
		readonly calls: FakeAudioCall[];
		readonly pendingPlaybacks: PendingPlayback[];
		completeAll(): void;
		completeLast(): void;
	} = {
		calls,
		get pendingPlaybacks() {
			return pendingPlaybacks;
		},
		completeAll() {
			for (const pending of [...pendingPlaybacks]) completePlayback(pending);
		},
		completeLast() {
			const pending = pendingPlaybacks[pendingPlaybacks.length - 1];
			if (pending) completePlayback(pending);
		},
		playNote(note) {
			return deferPlayback('playNote', [note]);
		},
		pressNote(note) {
			record('pressNote', [note]);
		},
		releaseNote(note) {
			record('releaseNote', [note]);
		},
		playFrequencyHz(frequencyHz, playbackOptions) {
			return deferPlayback('playFrequencyHz', [
				frequencyHz,
				...(playbackOptions === undefined ? [] : [playbackOptions])
			]);
		},
		playFrequencySequence(frequencies) {
			return deferPlayback('playFrequencySequence', [frequencies]);
		},
		playPitchSequence(pitches) {
			return deferPlayback('playPitchSequence', [pitches]);
		},
		playTimedNotes(events, timedOptions): TimedNotesPlayback {
			const playback = deferPlayback('playTimedNotes', [events, timedOptions]);
			const durationSeconds = timedOptions.beats * (60 / Math.max(1, timedOptions.tempoBpm));
			return { ...playback, durationSeconds };
		},
		playChordNotes(notes) {
			return deferPlayback('playChordNotes', [notes]);
		},
		playComparePitch(payload) {
			return deferPlayback('playComparePitch', [payload]);
		},
		playSeparateClicks(plan) {
			return deferPlayback('playSeparateClicks', [plan]);
		},
		playRhythmPattern(values, tempoBpm, options): RhythmPatternPlayback {
			const playback = deferPlayback('playRhythmPattern', [values, tempoBpm, options]);
			const durationSeconds = getRhythmPatternDurationSeconds([...values], tempoBpm);
			return { ...playback, durationSeconds };
		},
		playMetronomeClick(accent = false, clickOptions = undefined) {
			return deferPlayback('playMetronomeClick', [
				accent,
				...(clickOptions === undefined ? [] : [clickOptions])
			]);
		},
		playRhythmPercussion(timbre, volume = 1) {
			return deferPlayback('playRhythmPercussion', [timbre, volume]);
		},
		playRhythmTick(accent = false) {
			return deferPlayback('playRhythmTick', [accent]);
		},
		getAudioContext() {
			record('getAudioContext', []);
			return options.context ?? null;
		},
		scheduleOscillatorTone(context, toneOptions) {
			record('scheduleOscillatorTone', [context, toneOptions]);
		},
		startContinuousTone(context, toneOptions) {
			record('startContinuousTone', [context, toneOptions]);
			return fakeTone();
		}
	};
	return audio;
}
