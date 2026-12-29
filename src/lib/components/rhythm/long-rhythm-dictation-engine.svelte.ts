import { getAudioPort, getClockPort, type AudioPort, type ClockPort } from '#lib/audio/ports.ts';
import {
	LONG_RHYTHM_DICTATION_COUNT_IN_BEATS,
	LONG_RHYTHM_DICTATION_TEMPO,
	LONG_RHYTHM_DICTATION_TOLERANCE_BEATS,
	type RhythmValueSpec
} from '#lib/domain/index.ts';

export type LongRhythmDictationSegmentBoundary = {
	index: number;
	startBeat: number;
	beats: number;
};

export type LongRhythmDictationEngineOptions = {
	audio?: AudioPort;
	clock?: ClockPort;
	values?: readonly RhythmValueSpec[];
	beats?: number;
	segments?: readonly LongRhythmDictationSegmentBoundary[];
	tempoBpm?: number;
	toleranceBeats?: number;
	countInBeats?: number;
	/** Whether the prompt rhythm plays in sync with the live tapping window. */
	playPromptAudio?: boolean;
};

/**
 * Drives one continuous long-rhythm tapping window: a single four-beat
 * countdown, then continuous playback across every segment without restarting
 * the countdown. Taps are accepted across the whole timeline including the
 * tolerance margins before the first onset and after the last onset.
 */
export class LongRhythmDictationEngine {
	private readonly audio: AudioPort;
	private readonly clock: ClockPort;

	readonly tempoBpm: number;
	readonly toleranceBeats: number;
	readonly countInBeats: number;
	readonly beats: number;
	readonly values: readonly RhythmValueSpec[];
	readonly segments: readonly LongRhythmDictationSegmentBoundary[];
	readonly playPromptAudio: boolean;

	playing = $state(false);
	finished = $state(false);
	phase = $state(0);
	taps = $state<number[]>([]);

	private raf: number | undefined;
	private lastFrame = 0;

	constructor(options: LongRhythmDictationEngineOptions = {}) {
		this.audio = options.audio ?? getAudioPort();
		this.clock = options.clock ?? getClockPort();
		this.values = options.values ? [...options.values] : [];
		this.beats = options.beats ?? 0;
		this.segments = options.segments ? [...options.segments] : [];
		this.tempoBpm = options.tempoBpm ?? LONG_RHYTHM_DICTATION_TEMPO;
		this.toleranceBeats = options.toleranceBeats ?? LONG_RHYTHM_DICTATION_TOLERANCE_BEATS;
		this.countInBeats = options.countInBeats ?? LONG_RHYTHM_DICTATION_COUNT_IN_BEATS;
		this.playPromptAudio = options.playPromptAudio ?? true;
	}

	get windowEndBeats(): number {
		return this.beats + this.toleranceBeats;
	}

	get activeSegmentIndex(): number {
		if (this.segments.length === 0) return 0;
		const phase = Math.max(0, this.phase);
		const found = this.segments.find(
			(segment) => phase >= segment.startBeat && phase < segment.startBeat + segment.beats
		);
		return found?.index ?? this.segments.length - 1;
	}

	setTaps(taps: readonly number[]): void {
		this.taps = [...taps];
	}

	reset(): void {
		this.stop();
		this.finished = false;
		this.phase = 0;
		this.taps = [];
	}

	start(): void {
		this.stop();
		this.finished = false;
		this.taps = [];
		this.phase = -this.countInBeats;
		this.playing = true;
		this.lastFrame = this.clock.now();
		this.audio.playMetronomeClick(true);
		this.raf = this.clock.requestAnimationFrame(this.loop);
	}

	stop(): void {
		this.playing = false;
		if (this.raf !== undefined) {
			this.clock.cancelAnimationFrame(this.raf);
			this.raf = undefined;
		}
	}

	dispose(): void {
		this.stop();
	}

	tap(): void {
		if (!this.playing) return;
		const tap = this.phase;
		if (tap < -this.toleranceBeats || tap > this.windowEndBeats) return;
		this.taps = [...this.taps, tap];
		this.audio.playRhythmTick(false);
	}

	private loop = (now: number): void => {
		if (!this.playing) return;
		const deltaSeconds = Math.min((now - this.lastFrame) / 1000, 0.12);
		this.lastFrame = now;
		const previousPhase = this.phase;
		const beatsPerSecond = this.tempoBpm / 60;
		const nextPhase = previousPhase + deltaSeconds * beatsPerSecond;

		if (previousPhase < 0) {
			for (let beat = -this.countInBeats + 1; beat < 0; beat += 1) {
				if (previousPhase < beat && nextPhase >= beat) {
					this.audio.playMetronomeClick(false);
				}
			}
		}

		if (previousPhase < 0 && nextPhase >= 0) {
			if (this.playPromptAudio && this.values.length > 0) {
				this.audio.playRhythmPattern(this.values, this.tempoBpm);
			}
		}

		if (nextPhase >= this.windowEndBeats) {
			this.phase = this.windowEndBeats;
			this.playing = false;
			this.finished = true;
			if (this.raf !== undefined) {
				this.clock.cancelAnimationFrame(this.raf);
				this.raf = undefined;
			}
			return;
		}

		this.phase = nextPhase;
		this.raf = this.clock.requestAnimationFrame(this.loop);
	};
}
