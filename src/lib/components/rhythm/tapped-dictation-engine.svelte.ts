import { getAudioPort, getClockPort, type AudioPort, type ClockPort } from '#lib/audio/ports.ts';
import {
	TAPPED_RHYTHM_DICTATION_COUNT_IN_BEATS,
	TAPPED_RHYTHM_DICTATION_TEMPO,
	TAPPED_RHYTHM_DICTATION_TOLERANCE_BEATS,
	type RhythmValueSpec
} from '#lib/domain/index.ts';
import { DEFAULT_DICTATION_TIMBRE } from './dictation-percussion.ts';

export type TappedDictationEngineOptions = {
	audio?: AudioPort;
	clock?: ClockPort;
	values?: readonly RhythmValueSpec[];
	beats?: number;
	tempoBpm?: number;
	toleranceBeats?: number;
	countInBeats?: number;
	/** Whether the prompt rhythm plays when the prompt is presented. */
	playPromptAudio?: boolean;
	/** Live tapping plays during the prompt; memory presents the prompt before the countdown. */
	timing?: 'live' | 'memory';
};

/**
 * Drives one tapped rhythm dictation window. Live timing runs a four-beat
 * countdown then taps while the prompt audio plays; memory timing presents
 * the prompt first, then runs the same countdown and a silent tapping window.
 * Taps are accepted inside the tolerance margin before the first onset and
 * after the rhythm ends.
 */
export class TappedDictationEngine {
	private readonly audio: AudioPort;
	private readonly clock: ClockPort;

	readonly tempoBpm: number;
	readonly toleranceBeats: number;
	readonly countInBeats: number;
	readonly playPromptAudio: boolean;
	readonly timing: 'live' | 'memory';
	readonly beats: number;
	readonly values: readonly RhythmValueSpec[];

	playing = $state(false);
	finished = $state(false);
	presenting = $state(false);
	phase = $state(0);
	taps = $state<number[]>([]);

	private raf: number | undefined;
	private lastFrame = 0;

	constructor(options: TappedDictationEngineOptions = {}) {
		this.audio = options.audio ?? getAudioPort();
		this.clock = options.clock ?? getClockPort();
		this.values = options.values ? [...options.values] : [];
		this.beats = options.beats ?? 4;
		this.tempoBpm = options.tempoBpm ?? TAPPED_RHYTHM_DICTATION_TEMPO;
		this.toleranceBeats = options.toleranceBeats ?? TAPPED_RHYTHM_DICTATION_TOLERANCE_BEATS;
		this.countInBeats = options.countInBeats ?? TAPPED_RHYTHM_DICTATION_COUNT_IN_BEATS;
		this.playPromptAudio = options.playPromptAudio ?? true;
		this.timing = options.timing ?? 'live';
	}

	get windowEndBeats(): number {
		return this.beats + this.toleranceBeats;
	}

	get countdown(): number {
		return !this.presenting && this.playing && this.phase < 0
			? Math.max(1, Math.ceil(-this.phase))
			: 0;
	}

	/** Duration in beats of the memory presentation phase before the countdown. */
	get presentationBeats(): number {
		return this.timing === 'memory' ? Math.max(0, this.beats) : 0;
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
		this.playing = true;
		this.lastFrame = this.clock.now();
		if (this.timing === 'memory') {
			this.presenting = true;
			this.phase = -(this.presentationBeats + this.countInBeats);
			if (this.playPromptAudio && this.values.length > 0) {
				this.audio.playRhythmPattern(this.values, this.tempoBpm, {
					timbre: DEFAULT_DICTATION_TIMBRE
				});
			}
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

		if (this.timing === 'memory' && this.presenting && nextPhase >= -this.countInBeats) {
			this.presenting = false;
			this.audio.playMetronomeClick(true);
		}

		if (previousPhase < 0) {
			for (let beat = -this.countInBeats + 1; beat < 0; beat += 1) {
				if (previousPhase < beat && nextPhase >= beat) {
					this.audio.playMetronomeClick(false);
				}
			}
		}

		if (previousPhase < 0 && nextPhase >= 0) {
			if (this.timing === 'live' && this.playPromptAudio && this.values.length > 0) {
				this.audio.playRhythmPattern(this.values, this.tempoBpm, {
					timbre: DEFAULT_DICTATION_TIMBRE
				});
			}
		}

		if (nextPhase >= this.windowEndBeats) {
			this.phase = this.windowEndBeats;
			this.playing = false;
			this.presenting = false;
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
