import { getAudioPort, getClockPort, type AudioPort, type ClockPort } from '#lib/audio/ports.ts';
import {
	LONG_RHYTHM_DICTATION_COUNT_IN_BEATS,
	LONG_RHYTHM_DICTATION_TEMPO,
	LONG_RHYTHM_DICTATION_TOLERANCE_BEATS,
	rhythmValueBeats,
	type RhythmValueSpec
} from '#lib/domain/index.ts';

export type LongRhythmDictationSegmentBoundary = {
	index: number;
	startBeat: number;
	beats: number;
	values?: readonly RhythmValueSpec[];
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
	/** Whether the prompt rhythm plays with the live tapping window or presentation. */
	playPromptAudio?: boolean;
	/** Live taps one continuous timeline; memory cycles presentation, countdown and taps per segment. */
	timing?: 'live' | 'memory';
};

/**
 * Drives long-rhythm tapping. Live timing runs a single four-beat countdown
 * then continuous playback across every segment without restarting the
 * countdown. Memory timing gives every segment its own presentation, countdown
 * and tapping cycle, recording taps in global timeline beats.
 */
export class LongRhythmDictationEngine {
	private readonly audio: AudioPort;
	private readonly clock: ClockPort;
	private readonly memoryBounds: readonly LongRhythmDictationSegmentBoundary[];

	readonly tempoBpm: number;
	readonly toleranceBeats: number;
	readonly countInBeats: number;
	readonly beats: number;
	readonly values: readonly RhythmValueSpec[];
	readonly segments: readonly LongRhythmDictationSegmentBoundary[];
	readonly playPromptAudio: boolean;
	readonly timing: 'live' | 'memory';

	playing = $state(false);
	finished = $state(false);
	presenting = $state(false);
	phase = $state(0);
	taps = $state<number[]>([]);
	segmentPosition = $state(0);

	private memoryCyclePhase = 0;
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
		this.timing = options.timing ?? 'live';
		this.memoryBounds =
			this.segments.length > 0
				? this.segments
				: [{ index: 0, startBeat: 0, beats: Math.max(0, this.beats) }];
	}

	get windowEndBeats(): number {
		return this.beats + this.toleranceBeats;
	}

	get activeSegmentIndex(): number {
		if (this.timing === 'memory') {
			return this.memoryBounds[this.segmentPosition]?.index ?? 0;
		}
		if (this.segments.length === 0) return 0;
		const phase = Math.max(0, this.phase);
		const found = this.segments.find(
			(segment) => phase >= segment.startBeat && phase < segment.startBeat + segment.beats
		);
		return found?.index ?? this.segments.length - 1;
	}

	get tapping(): boolean {
		if (!this.playing || this.presenting) return false;
		if (this.timing === 'memory') {
			const bound = this.memoryBounds[this.segmentPosition];
			if (!bound) return false;
			return (
				this.memoryCyclePhase >= -this.toleranceBeats &&
				this.memoryCyclePhase <= bound.beats + this.toleranceBeats
			);
		}
		return this.phase >= -this.toleranceBeats && this.phase <= this.windowEndBeats;
	}

	setTaps(taps: readonly number[]): void {
		this.taps = [...taps];
	}

	reset(): void {
		this.stop();
		this.finished = false;
		this.phase = 0;
		this.taps = [];
		this.segmentPosition = 0;
		this.memoryCyclePhase = 0;
	}

	start(): void {
		this.stop();
		this.finished = false;
		this.taps = [];
		this.playing = true;
		this.lastFrame = this.clock.now();
		if (this.timing === 'memory') {
			this.beginMemorySegment(0, 0);
		} else {
			this.presenting = false;
			this.phase = -this.countInBeats;
			this.audio.playMetronomeClick(true);
		}
		this.raf = this.clock.requestAnimationFrame(this.loop);
	}

	stop(): void {
		this.playing = false;
		this.presenting = false;
		if (this.raf !== undefined) {
			this.clock.cancelAnimationFrame(this.raf);
			this.raf = undefined;
		}
	}

	dispose(): void {
		this.stop();
	}

	tap(): void {
		if (!this.playing || this.presenting) return;
		if (this.timing === 'memory') {
			const bound = this.memoryBounds[this.segmentPosition];
			if (!bound) return;
			const local = this.memoryCyclePhase;
			if (local < -this.toleranceBeats || local > bound.beats + this.toleranceBeats) return;
			this.taps = [...this.taps, bound.startBeat + local];
			this.audio.playRhythmTick(false);
			return;
		}
		const tap = this.phase;
		if (tap < -this.toleranceBeats || tap > this.windowEndBeats) return;
		this.taps = [...this.taps, tap];
		this.audio.playRhythmTick(false);
	}

	private beginMemorySegment(position: number, overflow: number): void {
		const bound = this.memoryBounds[position];
		if (!bound) return;
		this.segmentPosition = position;
		this.presenting = true;
		this.memoryCyclePhase = -(bound.beats + this.countInBeats) + overflow;
		this.phase = this.memoryCyclePhase;
		const segmentValues = this.segmentValuesFor(bound);
		if (this.playPromptAudio && segmentValues.length > 0) {
			this.audio.playRhythmPattern(segmentValues, this.tempoBpm);
		}
	}

	private segmentValuesFor(bound: LongRhythmDictationSegmentBoundary): RhythmValueSpec[] {
		if (bound.values) return [...bound.values];
		const result: RhythmValueSpec[] = [];
		let cursor = 0;
		for (const value of this.values) {
			const duration = rhythmValueBeats(value);
			if (cursor >= bound.startBeat - 1e-6 && cursor < bound.startBeat + bound.beats - 1e-6) {
				result.push(value);
			}
			cursor += duration;
		}
		return result;
	}

	private loop = (now: number): void => {
		if (!this.playing) return;
		const deltaSeconds = Math.min((now - this.lastFrame) / 1000, 0.12);
		this.lastFrame = now;
		const beatsPerSecond = this.tempoBpm / 60;
		const deltaBeats = deltaSeconds * beatsPerSecond;
		if (this.timing === 'memory') {
			this.memoryLoop(deltaBeats);
			return;
		}
		const previousPhase = this.phase;
		const nextPhase = previousPhase + deltaBeats;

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

	private memoryLoop(deltaBeats: number): void {
		const bound = this.memoryBounds[this.segmentPosition];
		if (!bound) return;
		const previous = this.memoryCyclePhase;
		const next = previous + deltaBeats;
		const downbeat = -this.countInBeats;

		if (this.presenting && next >= downbeat) {
			this.presenting = false;
			this.audio.playMetronomeClick(true);
		}
		if (!this.presenting) {
			for (let beat = downbeat + 1; beat < 0; beat += 1) {
				if (previous < beat && next >= beat) {
					this.audio.playMetronomeClick(false);
				}
			}
		}

		const windowEnd = bound.beats + this.toleranceBeats;
		if (next >= windowEnd) {
			const overflow = next - windowEnd;
			const isLast = this.segmentPosition >= this.memoryBounds.length - 1;
			if (isLast) {
				this.memoryCyclePhase = windowEnd;
				this.phase = bound.startBeat + windowEnd;
				this.playing = false;
				this.presenting = false;
				this.finished = true;
				if (this.raf !== undefined) {
					this.clock.cancelAnimationFrame(this.raf);
					this.raf = undefined;
				}
				return;
			}
			this.memoryCyclePhase = next;
			this.phase = bound.startBeat + next;
			this.beginMemorySegment(this.segmentPosition + 1, overflow);
			this.raf = this.clock.requestAnimationFrame(this.loop);
			return;
		}

		this.memoryCyclePhase = next;
		this.phase = this.presenting || next < 0 ? next : bound.startBeat + next;
		this.raf = this.clock.requestAnimationFrame(this.loop);
	}
}
