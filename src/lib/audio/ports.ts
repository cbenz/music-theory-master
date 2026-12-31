import type { RhythmTimbreId, RhythmValueSpec } from '#lib/domain/index.ts';
import { configureClockPort, resetClockPort, type ClockPort } from './clock.ts';
import type { ContinuousTone, OscillatorWaveform } from './note-player.ts';
import type { MetronomeClickOptions } from './metronome.ts';

export { browserClock, getClockPort } from './clock.ts';
export type { ClockPort } from './clock.ts';
export type { ContinuousTone } from './note-player.ts';
export type { MetronomeClickOptions } from './metronome.ts';

export type Playback = {
	readonly played: boolean;
	readonly completed: Promise<void>;
	/** Cuts the sounds if they are still playing and settles completion. */
	stop(): void;
};

export type RhythmPatternPlayback = Playback & {
	readonly durationSeconds: number | null;
};

export type TimedNoteEvent = {
	pitch: NotePitch;
	/** Start position in beats from the beginning of the timeline. */
	startBeats: number;
	/** Duration in beats. */
	durationBeats: number;
};

export type TimedNotesOptions = {
	tempoBpm: number;
	/** Total timeline length in beats, including trailing rests. */
	beats: number;
	beatsPerBar?: number;
	metronome?: boolean;
};

export type TimedNotesPlayback = Playback & {
	readonly durationSeconds: number;
};

export type RhythmPatternOptions = {
	timbre?: RhythmTimbreId;
};

export type NotePitch = { frequencyHz: number; midi?: number };

export type FrequencyPlaybackOptions = {
	duration?: number;
	startDelay?: number;
	volume?: number;
	waveform?: OscillatorWaveform;
};

export type ContinuousToneOptions = {
	frequencyHz: number;
	volume?: number;
	waveform?: OscillatorWaveform;
};

export type OscillatorToneOptions = {
	frequencyHz: number;
	start: number;
	duration: number;
	volume?: number;
	waveform?: OscillatorWaveform;
};

export type ClickPlanEntry = { atMs: number; frequencyHz: number; durationMs: number };

export type AudioPort = {
	playNote(note: NotePitch): Playback;
	/** Starts a held note. The timbre decides how it sustains until releaseNote. */
	pressNote(note: NotePitch): void;
	/** Stops a held note started by pressNote; a sampled piano is cut here. */
	releaseNote(note: NotePitch): void;
	playFrequencyHz(frequencyHz: number, options?: FrequencyPlaybackOptions): Playback;
	playFrequencySequence(frequencies: number[]): Playback;
	playPitchSequence(pitches: NotePitch[]): Playback;
	playTimedNotes(events: readonly TimedNoteEvent[], options: TimedNotesOptions): TimedNotesPlayback;
	playChordNotes(notes: NotePitch[]): Playback;
	playComparePitch(payload: { firstFrequencyHz: number; secondFrequencyHz: number }): Playback;
	playSeparateClicks(plan: ReadonlyArray<ClickPlanEntry>): Playback;
	playRhythmPattern(
		values: readonly RhythmValueSpec[],
		tempoBpm: number,
		options?: RhythmPatternOptions
	): RhythmPatternPlayback;
	playMetronomeClick(accent?: boolean, options?: MetronomeClickOptions): Playback;
	playRhythmPercussion(timbre: RhythmTimbreId, volume?: number): Playback;
	playRhythmTick(accent?: boolean): Playback;
	getAudioContext(): AudioContext | null;
	scheduleOscillatorTone(context: AudioContext, options: OscillatorToneOptions): void;
	startContinuousTone(context: AudioContext, options: ContinuousToneOptions): ContinuousTone;
};

let activeAudioPort: AudioPort | null = null;

export function getAudioPort(): AudioPort {
	if (!activeAudioPort) {
		throw new Error('AudioPort is not configured; install the browser port or inject a fake');
	}
	return activeAudioPort;
}

/** Test seam: inject fake ports for component and screen-state tests. */
export function configurePorts(ports: { audio?: AudioPort; clock?: ClockPort }): void {
	configureClockPort(ports.clock);
	if (ports.audio) activeAudioPort = ports.audio;
}

export function resetPorts(): void {
	resetClockPort();
	activeAudioPort = null;
}
